/**
 * M1 完整 SQLite 持久化存储、版本迁移、事务化草稿/发布/归档与 JSON 公式包导入导出模块。
 * 实现 contracts/src/interfaces.ts 中的 PackImporter 契约。
 */
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type {
  Formula,
  FormulaPack,
  FormulaRevision,
  PhysicalConstant,
  QuantityAlias,
  QuantityKind,
  UnitDefinition,
} from '../../contracts/src/models.ts';
import { FORMULA_STATUS } from '../../contracts/src/models.ts';
import type {
  ImportConflict,
  ImportDecision,
  ImportReport,
  PackImporter,
} from '../../contracts/src/interfaces.ts';
import { IMPORT_RESOLUTION } from '../../contracts/src/interfaces.ts';
import { segmentTermsForFts, type StorageHit } from './sqlite_probe.ts';

export const CURRENT_SCHEMA_VERSION = '1';

export interface FormulaSummary {
  formula: Formula;
  publishedRevision: FormulaRevision | null;
  draftRevision: FormulaRevision | null;
}

/** 计算 FormulaPack 规范化内容的 SHA-256 校验摘要（不含 checksum 字段本身） */
export function computeFormulaPackChecksum(pack: Omit<FormulaPack, 'checksum'> | FormulaPack): string {
  const { checksum: _ignored, ...rest } = pack as FormulaPack;
  const canonical = JSON.stringify(rest);
  const digest = createHash('sha256').update(canonical, 'utf8').digest('hex');
  return `sha256:${digest}`;
}

function buildFtsQuery(rawQuery: string): string {
  const segmented = segmentTermsForFts(rawQuery);
  if (!segmented) return '';
  const terms = segmented
    .split(/\s+/)
    .map((t) => t.replace(/"/g, ''))
    .filter((t) => t.length > 0);
  if (terms.length === 0) return '';
  return terms.map((t) => `"${t}"`).join(' OR ');
}

/** 深拷贝修订并替换为新的 formulaId 与 revisionId */
function cloneRevisionWithNewIds(
  rev: FormulaRevision,
  newFormulaId: string,
  newRevisionId: string,
): FormulaRevision {
  return {
    ...rev,
    revisionId: newRevisionId,
    formulaId: newFormulaId,
    slots: rev.slots.map((s) => ({ ...s, revisionId: newRevisionId })),
    solveForms: rev.solveForms.map((sf) => ({ ...sf, revisionId: newRevisionId })),
    conditions: rev.conditions.map((c) => ({ ...c, revisionId: newRevisionId })),
    examples: rev.examples.map((ex) => ({ ...ex, revisionId: newRevisionId })),
  };
}

function stableRevisionFingerprint(rev: FormulaRevision | undefined): string {
  if (!rev) return 'null';
  return JSON.stringify({
    title: rev.title,
    subject: rev.subject,
    displayTex: rev.displayTex,
    displayText: rev.displayText,
    readOnlyReference: rev.readOnlyReference,
    examFocusWeight: rev.examFocusWeight ?? 0,
    examFocusTag: rev.examFocusTag ?? '',
    keywords: rev.keywords,
    notes: rev.notes,
    source: rev.source,
    slots: rev.slots,
    solveForms: rev.solveForms,
    conditions: rev.conditions,
    examples: rev.examples,
  });
}

export class FormulaStorage implements PackImporter {
  private readonly db: DatabaseSync;
  readonly dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initAndMigrate();
  }

  /** 初始化表结构并自动迁移旧版数据库 */
  private initAndMigrate(): void {
    this.db.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS schema_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS quantity_kinds (
        kind_id TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS quantity_aliases (
        alias_id TEXT PRIMARY KEY,
        kind_id TEXT NOT NULL,
        term TEXT NOT NULL,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS units (
        unit_id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS constants (
        constant_id TEXT PRIMARY KEY,
        symbol TEXT NOT NULL,
        payload_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS formulas (
        formula_id TEXT PRIMARY KEY,
        published_revision_id TEXT,
        latest_draft_revision_id TEXT,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS formula_revisions (
        revision_id TEXT PRIMARY KEY,
        formula_id TEXT NOT NULL,
        version_number INTEGER NOT NULL,
        status TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        display_tex TEXT NOT NULL,
        display_text TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        FOREIGN KEY (formula_id) REFERENCES formulas(formula_id)
      );

      CREATE TABLE IF NOT EXISTS exact_aliases (
        term TEXT NOT NULL,
        kind_id TEXT,
        formula_id TEXT NOT NULL,
        revision_id TEXT NOT NULL,
        PRIMARY KEY (term, formula_id, revision_id)
      );
      CREATE INDEX IF NOT EXISTS idx_exact_aliases_term ON exact_aliases(term);

      CREATE VIRTUAL TABLE IF NOT EXISTS formula_fts USING fts5(
        formula_id UNINDEXED,
        revision_id UNINDEXED,
        title,
        subject,
        keywords_segmented,
        notes_segmented,
        tokenize = 'unicode61'
      );
    `);

    const verRow = this.db
      .prepare('SELECT value FROM schema_meta WHERE key = ?')
      .get('schema_version') as { value: string } | undefined;

    if (!verRow) {
      this.db
        .prepare('INSERT INTO schema_meta (key, value) VALUES (?, ?)')
        .run('schema_version', CURRENT_SCHEMA_VERSION);
    }
  }

  getSchemaVersion(): string {
    const row = this.db
      .prepare('SELECT value FROM schema_meta WHERE key = ?')
      .get('schema_version') as { value: string } | undefined;
    return row?.value ?? CURRENT_SCHEMA_VERSION;
  }

  getSqliteVersion(): string {
    const row = this.db.prepare('SELECT sqlite_version() AS v').get() as { v: string };
    return row.v;
  }

  /** 为单条公式重建派生精确索引与 FTS5 索引（仅针对已发布修订） */
  private rebuildFormulaIndexesInTx(
    formula: Formula,
    publishedRev: FormulaRevision | null,
    aliases: readonly QuantityAlias[],
  ): void {
    this.db.prepare('DELETE FROM exact_aliases WHERE formula_id = ?').run(formula.formulaId);
    this.db.prepare('DELETE FROM formula_fts WHERE formula_id = ?').run(formula.formulaId);

    if (formula.status !== FORMULA_STATUS.PUBLISHED || !publishedRev) {
      return;
    }

    const insertExact = this.db.prepare(`
      INSERT OR IGNORE INTO exact_aliases (term, kind_id, formula_id, revision_id)
      VALUES (?, ?, ?, ?)
    `);
    const insertFts = this.db.prepare(`
      INSERT INTO formula_fts (formula_id, revision_id, title, subject, keywords_segmented, notes_segmented)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertExact.run(publishedRev.title, null, formula.formulaId, publishedRev.revisionId);
    const slotKindIds = new Set(publishedRev.slots.map((s) => s.kindId));

    for (const kw of publishedRev.keywords) {
      if (kw.trim()) {
        insertExact.run(kw.trim(), null, formula.formulaId, publishedRev.revisionId);
      }
    }
    for (const slot of publishedRev.slots) {
      if (slot.displaySymbol.trim()) {
        insertExact.run(slot.displaySymbol.trim(), slot.kindId, formula.formulaId, publishedRev.revisionId);
      }
    }
    for (const alias of aliases) {
      if (alias.exactMatch && slotKindIds.has(alias.kindId)) {
        insertExact.run(alias.term, alias.kindId, formula.formulaId, publishedRev.revisionId);
      }
    }

    const kwText = [
      publishedRev.title,
      ...publishedRev.keywords,
      ...publishedRev.slots.map((s) => `${s.displaySymbol} ${s.definition}`),
    ].join(' ');
    insertFts.run(
      formula.formulaId,
      publishedRev.revisionId,
      segmentTermsForFts(publishedRev.title),
      segmentTermsForFts(publishedRev.subject),
      segmentTermsForFts(kwText),
      segmentTermsForFts(publishedRev.notes),
    );
  }

  listQuantityKinds(): QuantityKind[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM quantity_kinds ORDER BY kind_id ASC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as QuantityKind);
  }

  listAliases(): QuantityAlias[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM quantity_aliases ORDER BY alias_id ASC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as QuantityAlias);
  }

  listUnits(): UnitDefinition[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM units ORDER BY unit_id ASC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as UnitDefinition);
  }

  listConstants(): PhysicalConstant[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM constants ORDER BY constant_id ASC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as PhysicalConstant);
  }

  getFormula(formulaId: string): Formula | null {
    const row = this.db
      .prepare(`
        SELECT formula_id, published_revision_id, latest_draft_revision_id, status, created_at, updated_at
        FROM formulas WHERE formula_id = ?
      `)
      .get(formulaId) as
      | {
          formula_id: string;
          published_revision_id: string | null;
          latest_draft_revision_id: string | null;
          status: Formula['status'];
          created_at: string;
          updated_at: string;
        }
      | undefined;
    if (!row) return null;
    return {
      formulaId: row.formula_id,
      publishedRevisionId: row.published_revision_id,
      latestDraftRevisionId: row.latest_draft_revision_id,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  getRevision(revisionId: string): FormulaRevision | null {
    const row = this.db
      .prepare('SELECT payload_json FROM formula_revisions WHERE revision_id = ?')
      .get(revisionId) as { payload_json: string } | undefined;
    return row ? (JSON.parse(row.payload_json) as FormulaRevision) : null;
  }

  listAllRevisions(): FormulaRevision[] {
    const rows = this.db
      .prepare('SELECT payload_json FROM formula_revisions ORDER BY formula_id ASC, version_number ASC')
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as FormulaRevision);
  }

  listAllFormulas(): Formula[] {
    const rows = this.db
      .prepare(`
        SELECT formula_id, published_revision_id, latest_draft_revision_id, status, created_at, updated_at
        FROM formulas ORDER BY formula_id ASC
      `)
      .all() as Array<{
      formula_id: string;
      published_revision_id: string | null;
      latest_draft_revision_id: string | null;
      status: Formula['status'];
      created_at: string;
      updated_at: string;
    }>;
    return rows.map((row) => ({
      formulaId: row.formula_id,
      publishedRevisionId: row.published_revision_id,
      latestDraftRevisionId: row.latest_draft_revision_id,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  listFormulaSummaries(): FormulaSummary[] {
    return this.listAllFormulas().map((formula) => ({
      formula,
      publishedRevision: formula.publishedRevisionId
        ? this.getRevision(formula.publishedRevisionId)
        : null,
      draftRevision: formula.latestDraftRevisionId
        ? this.getRevision(formula.latestDraftRevisionId)
        : null,
    }));
  }

  /** 获取当前全部已发布公式快照（考试页只读来源） */
  listPublishedRevisions(): FormulaRevision[] {
    const rows = this.db
      .prepare(`
        SELECT r.payload_json AS payload_json
        FROM formulas f
        JOIN formula_revisions r ON f.published_revision_id = r.revision_id
        WHERE f.status = 'published'
        ORDER BY f.formula_id ASC
      `)
      .all() as Array<{ payload_json: string }>;
    return rows.map((r) => JSON.parse(r.payload_json) as FormulaRevision);
  }

  /** 保存草稿修订：不修改已发布快照与考试检索索引 */
  saveDraft(draft: FormulaRevision): Formula {
    const now = new Date().toISOString();
    const draftRev: FormulaRevision = {
      ...draft,
      status: FORMULA_STATUS.DRAFT,
    };

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const existing = this.getFormula(draft.formulaId);
      const nextFormula: Formula = existing
        ? {
            ...existing,
            latestDraftRevisionId: draftRev.revisionId,
            updatedAt: now,
          }
        : {
            formulaId: draft.formulaId,
            publishedRevisionId: null,
            latestDraftRevisionId: draftRev.revisionId,
            status: FORMULA_STATUS.DRAFT,
            createdAt: now,
            updatedAt: now,
          };

      this.db
        .prepare(`
          INSERT INTO formulas (formula_id, published_revision_id, latest_draft_revision_id, status, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(formula_id) DO UPDATE SET
            latest_draft_revision_id = excluded.latest_draft_revision_id,
            updated_at = excluded.updated_at
        `)
        .run(
          nextFormula.formulaId,
          nextFormula.publishedRevisionId,
          nextFormula.latestDraftRevisionId,
          nextFormula.status,
          nextFormula.createdAt,
          nextFormula.updatedAt,
        );

      this.db
        .prepare(`
          INSERT INTO formula_revisions (
            revision_id, formula_id, version_number, status, title, subject, display_tex, display_text, payload_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(revision_id) DO UPDATE SET
            status = excluded.status,
            title = excluded.title,
            subject = excluded.subject,
            display_tex = excluded.display_tex,
            display_text = excluded.display_text,
            payload_json = excluded.payload_json
        `)
        .run(
          draftRev.revisionId,
          draftRev.formulaId,
          draftRev.versionNumber,
          draftRev.status,
          draftRev.title,
          draftRev.subject,
          draftRev.displayTex,
          draftRev.displayText,
          JSON.stringify(draftRev),
        );

      this.db.exec('COMMIT');
      return nextFormula;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  /** 从当前已发布版本复制创建草稿（不污染线上考试快照） */
  createDraftFromPublished(formulaId: string): FormulaRevision | null {
    const formula = this.getFormula(formulaId);
    if (!formula || !formula.publishedRevisionId) return null;
    const pubRev = this.getRevision(formula.publishedRevisionId);
    if (!pubRev) return null;

    const nextVersion = pubRev.versionNumber + 1;
    const draftRevId = `${formulaId}-rev-${nextVersion}-draft`;
    const draft = cloneRevisionWithNewIds(pubRev, formulaId, draftRevId);
    draft.versionNumber = nextVersion;
    draft.status = FORMULA_STATUS.DRAFT;
    this.saveDraft(draft);
    return draft;
  }

  /** 单事务发布指定修订：原子切换 published_revision_id 并重建索引 */
  publishRevision(formulaId: string, revisionId: string): Formula {
    const now = new Date().toISOString();
    const aliases = this.listAliases();

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const formula = this.getFormula(formulaId);
      const rev = this.getRevision(revisionId);
      if (!formula || !rev || rev.formulaId !== formulaId) {
        throw new Error(`无法发布：公式 ${formulaId} 或修订 ${revisionId} 不存在或不匹配`);
      }

      const publishedRev: FormulaRevision = {
        ...rev,
        status: FORMULA_STATUS.PUBLISHED,
      };
      const updatedFormula: Formula = {
        ...formula,
        publishedRevisionId: publishedRev.revisionId,
        latestDraftRevisionId:
          formula.latestDraftRevisionId === revisionId ? null : formula.latestDraftRevisionId,
        status: FORMULA_STATUS.PUBLISHED,
        updatedAt: now,
      };

      this.db
        .prepare('UPDATE formula_revisions SET status = ?, payload_json = ? WHERE revision_id = ?')
        .run(FORMULA_STATUS.PUBLISHED, JSON.stringify(publishedRev), publishedRev.revisionId);

      this.db
        .prepare(`
          UPDATE formulas
          SET published_revision_id = ?, latest_draft_revision_id = ?, status = ?, updated_at = ?
          WHERE formula_id = ?
        `)
        .run(
          updatedFormula.publishedRevisionId,
          updatedFormula.latestDraftRevisionId,
          updatedFormula.status,
          updatedFormula.updatedAt,
          formulaId,
        );

      this.rebuildFormulaIndexesInTx(updatedFormula, publishedRev, aliases);
      this.db.exec('COMMIT');
      return updatedFormula;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  /** 归档公式：立即从考试结果及检索索引中消失 */
  archiveFormula(formulaId: string): Formula {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const formula = this.getFormula(formulaId);
      if (!formula) {
        throw new Error(`公式不存在：${formulaId}`);
      }
      const archived: Formula = {
        ...formula,
        status: FORMULA_STATUS.ARCHIVED,
        updatedAt: now,
      };
      this.db
        .prepare('UPDATE formulas SET status = ?, updated_at = ? WHERE formula_id = ?')
        .run(FORMULA_STATUS.ARCHIVED, now, formulaId);
      this.rebuildFormulaIndexesInTx(archived, null, []);
      this.db.exec('COMMIT');
      return archived;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  /** 从归档恢复公式（重新发布并重建索引） */
  restoreFormula(formulaId: string): Formula {
    const formula = this.getFormula(formulaId);
    if (!formula) {
      throw new Error(`公式不存在：${formulaId}`);
    }
    const targetRevId = formula.publishedRevisionId ?? formula.latestDraftRevisionId;
    if (!targetRevId) {
      throw new Error(`公式 ${formulaId} 无可恢复的修订版本`);
    }
    return this.publishRevision(formulaId, targetRevId);
  }

  /** 精确别名与符号检索 */
  searchExact(term: string): StorageHit[] {
    const cleaned = term.trim();
    if (!cleaned) return [];
    const rows = this.db
      .prepare(`
        SELECT DISTINCT
          r.formula_id AS formulaId,
          r.revision_id AS revisionId,
          r.title AS title,
          r.subject AS subject,
          r.display_tex AS displayTex,
          r.display_text AS displayText
        FROM exact_aliases ea
        JOIN formulas f ON ea.formula_id = f.formula_id AND ea.revision_id = f.published_revision_id
        JOIN formula_revisions r ON r.revision_id = ea.revision_id
        WHERE ea.term = ? AND f.status = 'published'
        ORDER BY r.formula_id ASC
      `)
      .all(cleaned) as Array<Omit<StorageHit, 'matchSource' | 'bm25Rank'>>;

    return rows.map((row) => ({
      ...row,
      matchSource: 'exact_alias',
      bm25Rank: null,
    }));
  }

  /** FTS5 全文检索（BM25 升序） */
  searchFts(query: string, limit = 20): StorageHit[] {
    const matchExpr = buildFtsQuery(query);
    if (!matchExpr) return [];

    const rows = this.db
      .prepare(`
        SELECT
          r.formula_id AS formulaId,
          r.revision_id AS revisionId,
          r.title AS title,
          r.subject AS subject,
          r.display_tex AS displayTex,
          r.display_text AS displayText,
          bm25(formula_fts) AS bm25Rank
        FROM formula_fts
        JOIN formulas f ON formula_fts.formula_id = f.formula_id AND formula_fts.revision_id = f.published_revision_id
        JOIN formula_revisions r ON r.revision_id = formula_fts.revision_id
        WHERE formula_fts MATCH ? AND f.status = 'published'
        ORDER BY bm25Rank ASC, r.formula_id ASC
        LIMIT ?
      `)
      .all(matchExpr, limit) as Array<Omit<StorageHit, 'matchSource'>>;

    return rows.map((row) => ({
      ...row,
      matchSource: 'fts5_bm25',
    }));
  }

  /** 导出完整版本化 JSON 公式包（含真实 SHA-256 校验摘要） */
  exportFormulaPack(packId = 'local-export-pack', packVersion = '1.0.0'): FormulaPack {
    const basePack: Omit<FormulaPack, 'checksum'> = {
      packFormatVersion: '1.0',
      packId,
      packVersion,
      dictionaryVersion: '1.0.0',
      constantsVersion: '2026.11-bipm',
      createdAt: new Date().toISOString(),
      quantityKinds: this.listQuantityKinds(),
      aliases: this.listAliases(),
      units: this.listUnits(),
      constants: this.listConstants(),
      formulas: this.listAllFormulas(),
      revisions: this.listAllRevisions(),
    };
    const checksum = computeFormulaPackChecksum(basePack);
    return { ...basePack, checksum };
  }

  /**
   * 两步式校验与导入（对齐规划第 3.2 节 validateAndImport）。
   * 任何校验失败或未解决冲突都不会写入原库。
   */
  validateAndImport(
    pack: FormulaPack,
    decisions: ImportDecision[] = [],
    dryRun = false,
  ): ImportReport {
    const errors: string[] = [];

    if (!pack || typeof pack !== 'object') {
      return {
        committed: false,
        skippedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        copiedCount: 0,
        conflicts: [],
        errors: ['公式包不是合法对象'],
      };
    }
    if (pack.packFormatVersion !== '1.0') {
      errors.push(`不支持的公式包格式版本：${String((pack as { packFormatVersion?: unknown }).packFormatVersion)}`);
    }
    if (
      !Array.isArray(pack.quantityKinds) ||
      !Array.isArray(pack.aliases) ||
      !Array.isArray(pack.units) ||
      !Array.isArray(pack.constants) ||
      !Array.isArray(pack.formulas) ||
      !Array.isArray(pack.revisions)
    ) {
      errors.push('公式包缺少必要的实体数组字段');
    }

    if (typeof pack.checksum === 'string' && pack.checksum.startsWith('sha256:')) {
      const expected = computeFormulaPackChecksum(pack);
      if (expected !== pack.checksum) {
        errors.push(`校验摘要不匹配：期望 ${expected}，实际 ${pack.checksum}`);
      }
    }

    if (errors.length > 0) {
      return {
        committed: false,
        skippedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        copiedCount: 0,
        conflicts: [],
        errors,
      };
    }

    const incomingRevMap = new Map<string, FormulaRevision>();
    for (const rev of pack.revisions) {
      if (!rev.revisionId || !rev.formulaId) {
        errors.push('存在缺少 revisionId 或 formulaId 的修订记录');
        continue;
      }
      if (incomingRevMap.has(rev.revisionId)) {
        errors.push(`存在重复的 revisionId：${rev.revisionId}`);
        continue;
      }
      incomingRevMap.set(rev.revisionId, rev);
    }

    for (const f of pack.formulas) {
      if (!f.formulaId) {
        errors.push('存在缺少 formulaId 的公式记录');
        continue;
      }
      if (f.publishedRevisionId && !incomingRevMap.has(f.publishedRevisionId)) {
        errors.push(`公式 ${f.formulaId} 引用了不存在的发布修订 ${f.publishedRevisionId}`);
      }
      if (f.latestDraftRevisionId && !incomingRevMap.has(f.latestDraftRevisionId)) {
        errors.push(`公式 ${f.formulaId} 引用了不存在的草稿修订 ${f.latestDraftRevisionId}`);
      }
    }

    if (errors.length > 0) {
      return {
        committed: false,
        skippedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        copiedCount: 0,
        conflicts: [],
        errors,
      };
    }

    const decisionMap = new Map<string, ImportDecision['resolution']>();
    for (const d of decisions) {
      decisionMap.set(d.formulaId, d.resolution);
    }

    const conflicts: ImportConflict[] = [];
    let skippedCount = 0;
    let insertedCount = 0;
    let updatedCount = 0;
    let copiedCount = 0;

    const existingFormulas = new Map(this.listAllFormulas().map((f) => [f.formulaId, f]));
    const existingAliasById = new Map(this.listAliases().map((a) => [a.aliasId, a]));

    const formulasToWrite: Array<{ formula: Formula; revisions: FormulaRevision[] }> = [];

    for (const incomingFormula of pack.formulas) {
      const incomingRevs = pack.revisions.filter(
        (r) => r.formulaId === incomingFormula.formulaId,
      );
      const existing = existingFormulas.get(incomingFormula.formulaId);

      if (!existing) {
        insertedCount += 1;
        formulasToWrite.push({ formula: incomingFormula, revisions: incomingRevs });
        continue;
      }

      const existingPub = existing.publishedRevisionId
        ? this.getRevision(existing.publishedRevisionId) ?? undefined
        : undefined;
      const incomingPub = incomingFormula.publishedRevisionId
        ? incomingRevMap.get(incomingFormula.publishedRevisionId)
        : undefined;

      const sameStatus = existing.status === incomingFormula.status;
      const sameContent =
        sameStatus &&
        stableRevisionFingerprint(existingPub) === stableRevisionFingerprint(incomingPub);

      if (sameContent) {
        skippedCount += 1;
        continue;
      }

      const resolution = decisionMap.get(incomingFormula.formulaId);
      if (!resolution) {
        conflicts.push({
          formulaId: incomingFormula.formulaId,
          existingTitle: existingPub?.title ?? incomingFormula.formulaId,
          incomingTitle: incomingPub?.title ?? incomingFormula.formulaId,
          reason: '公式 ID 相同但内容或状态不同',
        });
        continue;
      }

      if (resolution === IMPORT_RESOLUTION.KEEP_EXISTING) {
        skippedCount += 1;
      } else if (resolution === IMPORT_RESOLUTION.REPLACE_EXISTING) {
        updatedCount += 1;
        formulasToWrite.push({ formula: incomingFormula, revisions: incomingRevs });
      } else if (resolution === IMPORT_RESOLUTION.COPY_AS_NEW) {
        let copyIndex = 1;
        let newFormulaId = `${incomingFormula.formulaId}-copy-${copyIndex}`;
        while (existingFormulas.has(newFormulaId)) {
          copyIndex += 1;
          newFormulaId = `${incomingFormula.formulaId}-copy-${copyIndex}`;
        }

        const revIdMap = new Map<string, string>();
        const clonedRevs: FormulaRevision[] = incomingRevs.map((r, idx) => {
          const newRevId = `${newFormulaId}-rev-${idx + 1}`;
          revIdMap.set(r.revisionId, newRevId);
          return cloneRevisionWithNewIds(r, newFormulaId, newRevId);
        });

        const clonedFormula: Formula = {
          ...incomingFormula,
          formulaId: newFormulaId,
          publishedRevisionId: incomingFormula.publishedRevisionId
            ? (revIdMap.get(incomingFormula.publishedRevisionId) ?? null)
            : null,
          latestDraftRevisionId: incomingFormula.latestDraftRevisionId
            ? (revIdMap.get(incomingFormula.latestDraftRevisionId) ?? null)
            : null,
        };
        copiedCount += 1;
        formulasToWrite.push({ formula: clonedFormula, revisions: clonedRevs });
      }
    }

    if (dryRun || conflicts.length > 0) {
      return {
        committed: false,
        skippedCount,
        insertedCount,
        updatedCount,
        copiedCount,
        conflicts,
        errors,
      };
    }

    const mergedAliasesMap = new Map(existingAliasById);
    for (const a of pack.aliases) {
      mergedAliasesMap.set(a.aliasId, a);
    }
    const allAliases = Array.from(mergedAliasesMap.values());

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const upsertKind = this.db.prepare(`
        INSERT INTO quantity_kinds (kind_id, payload_json) VALUES (?, ?)
        ON CONFLICT(kind_id) DO UPDATE SET payload_json = excluded.payload_json
      `);
      for (const qk of pack.quantityKinds) {
        upsertKind.run(qk.kindId, JSON.stringify(qk));
      }

      const upsertAlias = this.db.prepare(`
        INSERT INTO quantity_aliases (alias_id, kind_id, term, payload_json) VALUES (?, ?, ?, ?)
        ON CONFLICT(alias_id) DO UPDATE SET
          kind_id = excluded.kind_id,
          term = excluded.term,
          payload_json = excluded.payload_json
      `);
      for (const al of pack.aliases) {
        upsertAlias.run(al.aliasId, al.kindId, al.term, JSON.stringify(al));
      }

      const upsertUnit = this.db.prepare(`
        INSERT INTO units (unit_id, symbol, payload_json) VALUES (?, ?, ?)
        ON CONFLICT(unit_id) DO UPDATE SET symbol = excluded.symbol, payload_json = excluded.payload_json
      `);
      for (const u of pack.units) {
        upsertUnit.run(u.unitId, u.symbol, JSON.stringify(u));
      }

      const upsertConst = this.db.prepare(`
        INSERT INTO constants (constant_id, symbol, payload_json) VALUES (?, ?, ?)
        ON CONFLICT(constant_id) DO UPDATE SET symbol = excluded.symbol, payload_json = excluded.payload_json
      `);
      for (const c of pack.constants) {
        upsertConst.run(c.constantId, c.symbol, JSON.stringify(c));
      }

      const upsertFormula = this.db.prepare(`
        INSERT INTO formulas (formula_id, published_revision_id, latest_draft_revision_id, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(formula_id) DO UPDATE SET
          published_revision_id = excluded.published_revision_id,
          latest_draft_revision_id = excluded.latest_draft_revision_id,
          status = excluded.status,
          updated_at = excluded.updated_at
      `);
      const upsertRev = this.db.prepare(`
        INSERT INTO formula_revisions (
          revision_id, formula_id, version_number, status, title, subject, display_tex, display_text, payload_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(revision_id) DO UPDATE SET
          status = excluded.status,
          title = excluded.title,
          subject = excluded.subject,
          display_tex = excluded.display_tex,
          display_text = excluded.display_text,
          payload_json = excluded.payload_json
      `);

      for (const item of formulasToWrite) {
        upsertFormula.run(
          item.formula.formulaId,
          item.formula.publishedRevisionId,
          item.formula.latestDraftRevisionId,
          item.formula.status,
          item.formula.createdAt,
          item.formula.updatedAt,
        );
        for (const rev of item.revisions) {
          upsertRev.run(
            rev.revisionId,
            rev.formulaId,
            rev.versionNumber,
            rev.status,
            rev.title,
            rev.subject,
            rev.displayTex,
            rev.displayText,
            JSON.stringify(rev),
          );
        }

        const pubRev = item.formula.publishedRevisionId
          ? (item.revisions.find((r) => r.revisionId === item.formula.publishedRevisionId) ?? null)
          : null;
        this.rebuildFormulaIndexesInTx(item.formula, pubRev, allAliases);
      }

      this.db.exec('COMMIT');
      return {
        committed: true,
        skippedCount,
        insertedCount,
        updatedCount,
        copiedCount,
        conflicts: [],
        errors: [],
      };
    } catch (err) {
      this.db.exec('ROLLBACK');
      return {
        committed: false,
        skippedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        copiedCount: 0,
        conflicts: [],
        errors: [`导入事务失败并已回滚：${err instanceof Error ? err.message : String(err)}`],
      };
    }
  }

  close(): void {
    this.db.close();
  }
}
