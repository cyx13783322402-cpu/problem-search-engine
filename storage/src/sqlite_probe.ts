/**
 * SQLite + FTS5 本地持久化与双索引检索探针（M0 存储模块）。
 * 使用 Node 26 内置 node:sqlite (DatabaseSync)，支持文件持久化、精确别名表与 FTS5 BM25 排序。
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { FormulaPack, FormulaRevision } from '../../contracts/src/models.ts';
import { FORMULA_STATUS } from '../../contracts/src/models.ts';

export interface StorageHit {
  formulaId: string;
  revisionId: string;
  title: string;
  subject: string;
  displayTex: string;
  displayText: string;
  matchSource: 'exact_alias' | 'fts5_bm25' | 'both';
  bm25Rank: number | null;
}

export interface StorageProbeReport {
  sqliteVersion: string;
  fts5Available: boolean;
  dbPath: string;
  publishedFormulaCount: number;
  exactHitCountForLambda: number;
  ftsHitCountForVacuumWavelength: number;
}

/** 将中文/英文混合文本做轻量预切词，并用空格连接供 FTS5 unicode61 检索 */
export function segmentTermsForFts(text: string): string {
  const cleaned = text
    .replace(/[^\p{L}\p{N}_]+/gu, ' ')
    .trim();
  if (!cleaned) {
    return '';
  }
  const tokens = new Set<string>();
  for (const part of cleaned.split(/\s+/)) {
    if (!part) continue;
    tokens.add(part);
    // 对连续汉字按 2-gram 与单字切分，提高子串召回能力
    if (/^[\u4e00-\u9fff]+$/.test(part) && part.length > 1) {
      for (let i = 0; i < part.length; i += 1) {
        tokens.add(part[i]!);
        if (i + 1 < part.length) {
          tokens.add(part.slice(i, i + 2));
        }
      }
    }
  }
  return Array.from(tokens).join(' ');
}

/** 构造用于 FTS5 查询的 MATCH 子句 */
function buildFtsMatchQuery(rawQuery: string): string {
  const segmented = segmentTermsForFts(rawQuery);
  if (!segmented) {
    return '';
  }
  const terms = segmented
    .split(/\s+/)
    .map((t) => t.replace(/"/g, ''))
    .filter((t) => t.length > 0);
  if (terms.length === 0) {
    return '';
  }
  return terms.map((t) => `"${t}"`).join(' OR ');
}

export class SqliteFormulaStore {
  private readonly db: DatabaseSync;
  readonly dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      PRAGMA foreign_keys = ON;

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
  }

  /** 在单个事务内写入或更新 FormulaPack（含派生精确索引与 FTS5 索引重建） */
  upsertFormulaPack(pack: FormulaPack): void {
    const revMap = new Map<string, FormulaRevision>();
    for (const r of pack.revisions) {
      revMap.set(r.revisionId, r);
    }

    const insertFormula = this.db.prepare(`
      INSERT INTO formulas (formula_id, published_revision_id, latest_draft_revision_id, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(formula_id) DO UPDATE SET
        published_revision_id = excluded.published_revision_id,
        latest_draft_revision_id = excluded.latest_draft_revision_id,
        status = excluded.status,
        updated_at = excluded.updated_at
    `);

    const insertRev = this.db.prepare(`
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

    const deleteExactByFormula = this.db.prepare('DELETE FROM exact_aliases WHERE formula_id = ?');
    const deleteFtsByFormula = this.db.prepare('DELETE FROM formula_fts WHERE formula_id = ?');
    const insertExact = this.db.prepare(`
      INSERT OR IGNORE INTO exact_aliases (term, kind_id, formula_id, revision_id)
      VALUES (?, ?, ?, ?)
    `);
    const insertFts = this.db.prepare(`
      INSERT INTO formula_fts (formula_id, revision_id, title, subject, keywords_segmented, notes_segmented)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const f of pack.formulas) {
        insertFormula.run(
          f.formulaId,
          f.publishedRevisionId,
          f.latestDraftRevisionId,
          f.status,
          f.createdAt,
          f.updatedAt,
        );
      }

      for (const rev of pack.revisions) {
        insertRev.run(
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

      // 为所有已发布公式重建精确别名索引与 FTS5 索引
      for (const f of pack.formulas) {
        deleteExactByFormula.run(f.formulaId);
        deleteFtsByFormula.run(f.formulaId);

        if (f.status !== FORMULA_STATUS.PUBLISHED || !f.publishedRevisionId) {
          continue;
        }
        const rev = revMap.get(f.publishedRevisionId);
        if (!rev) {
          continue;
        }

        const slotKindIds = new Set(rev.slots.map((s) => s.kindId));
        for (const kw of rev.keywords) {
          insertExact.run(kw, null, f.formulaId, rev.revisionId);
        }
        for (const slot of rev.slots) {
          insertExact.run(slot.displaySymbol, slot.kindId, f.formulaId, rev.revisionId);
        }
        for (const alias of pack.aliases) {
          if (slotKindIds.has(alias.kindId)) {
            insertExact.run(alias.term, alias.kindId, f.formulaId, rev.revisionId);
          }
        }

        const kwSegmented = segmentTermsForFts(
          [rev.title, ...rev.keywords, ...rev.slots.map((s) => s.definition)].join(' '),
        );
        const notesSegmented = segmentTermsForFts(rev.notes);
        insertFts.run(
          f.formulaId,
          rev.revisionId,
          segmentTermsForFts(rev.title),
          segmentTermsForFts(rev.subject),
          kwSegmented,
          notesSegmented,
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  /** 读取当前已发布公式修订列表 */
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
    return rows.map((row) => JSON.parse(row.payload_json) as FormulaRevision);
  }

  /** 精确别名与符号检索（覆盖短词与单符号如“力”“焦距”“λ”） */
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
      .all(cleaned) as Array<{
      formulaId: string;
      revisionId: string;
      title: string;
      subject: string;
      displayTex: string;
      displayText: string;
    }>;

    return rows.map((row) => ({
      ...row,
      matchSource: 'exact_alias',
      bm25Rank: null,
    }));
  }

  /** FTS5 全文检索（BM25 值越小相关性越高，按升序排列） */
  searchFts(query: string, limit = 10): StorageHit[] {
    const matchExpr = buildFtsMatchQuery(query);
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
      .all(matchExpr, limit) as Array<{
      formulaId: string;
      revisionId: string;
      title: string;
      subject: string;
      displayTex: string;
      displayText: string;
      bm25Rank: number;
    }>;

    return rows.map((row) => ({
      ...row,
      matchSource: 'fts5_bm25',
    }));
  }

  /** 并行融合精确召回与 FTS5 召回（空输入时返回全部已发布条目） */
  searchCombined(query: string, limit = 5): StorageHit[] {
    const trimmed = query.trim();
    if (!trimmed) {
      return this.listPublishedRevisions()
        .slice(0, limit)
        .map((r) => ({
          formulaId: r.formulaId,
          revisionId: r.revisionId,
          title: r.title,
          subject: r.subject,
          displayTex: r.displayTex,
          displayText: r.displayText,
          matchSource: 'fts5_bm25',
          bm25Rank: null,
        }));
    }

    const exactHits = this.searchExact(trimmed);
    const ftsHits = this.searchFts(trimmed, limit * 2);

    const merged = new Map<string, StorageHit>();
    for (const hit of exactHits) {
      merged.set(hit.formulaId, hit);
    }
    for (const hit of ftsHits) {
      const prev = merged.get(hit.formulaId);
      if (prev) {
        merged.set(hit.formulaId, {
          ...prev,
          matchSource: 'both',
          bm25Rank: hit.bm25Rank,
        });
      } else {
        merged.set(hit.formulaId, hit);
      }
    }

    return Array.from(merged.values()).slice(0, limit);
  }

  getSqliteVersion(): string {
    const row = this.db.prepare('SELECT sqlite_version() AS v').get() as { v: string };
    return row.v;
  }

  close(): void {
    this.db.close();
  }
}

/** 运行 M0 SQLite + FTS5 离线探针并返回诊断结果 */
export function runStorageProbe(dbPath: string, seedPack: FormulaPack): StorageProbeReport {
  const store = new SqliteFormulaStore(dbPath);
  try {
    store.upsertFormulaPack(seedPack);
    const published = store.listPublishedRevisions();
    const lambdaHits = store.searchExact('λ');
    const ftsHits = store.searchFts('真空波长 频率');
    return {
      sqliteVersion: store.getSqliteVersion(),
      fts5Available: true,
      dbPath,
      publishedFormulaCount: published.length,
      exactHitCountForLambda: lambdaHits.length,
      ftsHitCountForVacuumWavelength: ftsHits.length,
    };
  } finally {
    store.close();
  }
}
