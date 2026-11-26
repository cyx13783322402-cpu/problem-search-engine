/**
 * 内存公式假库，供检索/求值/界面/验收团队在存储模块完善前独立开发与测试。
 */
import type {
  Formula,
  FormulaPack,
  FormulaRevision,
  PhysicalConstant,
  QuantityAlias,
  QuantityKind,
  UnitDefinition,
} from './models.ts';
import { FORMULA_STATUS } from './models.ts';
import { loadOpticsSeedPack } from './fixtures/optics_samples.ts';

export class InMemoryFormulaRepository {
  private readonly formulas = new Map<string, Formula>();
  private readonly revisions = new Map<string, FormulaRevision>();
  private readonly quantityKinds = new Map<string, QuantityKind>();
  private readonly aliases: QuantityAlias[] = [];
  private readonly units = new Map<string, UnitDefinition>();
  private readonly constants = new Map<string, PhysicalConstant>();

  constructor(seedPack?: FormulaPack) {
    if (seedPack) {
      this.loadPack(seedPack);
    }
  }

  /** 创建预装 M0 光学种子包的内存库实例 */
  static createWithOpticsSeed(): InMemoryFormulaRepository {
    return new InMemoryFormulaRepository(loadOpticsSeedPack());
  }

  loadPack(pack: FormulaPack): void {
    for (const qk of pack.quantityKinds) {
      this.quantityKinds.set(qk.kindId, qk);
    }
    this.aliases.push(...pack.aliases);
    for (const unit of pack.units) {
      this.units.set(unit.unitId, unit);
    }
    for (const constant of pack.constants) {
      this.constants.set(constant.constantId, constant);
    }
    for (const rev of pack.revisions) {
      this.revisions.set(rev.revisionId, rev);
    }
    for (const f of pack.formulas) {
      this.formulas.set(f.formulaId, f);
    }
  }

  /** 获取当前全部已发布修订快照 */
  listPublishedRevisions(): FormulaRevision[] {
    const result: FormulaRevision[] = [];
    for (const formula of this.formulas.values()) {
      if (formula.status === FORMULA_STATUS.PUBLISHED && formula.publishedRevisionId) {
        const rev = this.revisions.get(formula.publishedRevisionId);
        if (rev) {
          result.push(rev);
        }
      }
    }
    return result;
  }

  getRevision(revisionId: string): FormulaRevision | undefined {
    return this.revisions.get(revisionId);
  }

  getPublishedRevisionByFormula(formulaId: string): FormulaRevision | undefined {
    const formula = this.formulas.get(formulaId);
    if (!formula || formula.status !== FORMULA_STATUS.PUBLISHED || !formula.publishedRevisionId) {
      return undefined;
    }
    return this.revisions.get(formula.publishedRevisionId);
  }

  getUnit(unitId: string): UnitDefinition | undefined {
    return this.units.get(unitId);
  }

  getConstantBySymbol(symbol: string): PhysicalConstant | undefined {
    for (const c of this.constants.values()) {
      if (c.symbol === symbol) {
        return c;
      }
    }
    return undefined;
  }

  listAliases(): readonly QuantityAlias[] {
    return this.aliases;
  }

  listQuantityKinds(): QuantityKind[] {
    return Array.from(this.quantityKinds.values());
  }

  /** 模拟草稿发布切换指针 */
  publishDraft(formulaId: string, draftRevision: FormulaRevision): void {
    const existing = this.formulas.get(formulaId);
    const now = new Date().toISOString();
    const publishedRev: FormulaRevision = {
      ...draftRevision,
      status: FORMULA_STATUS.PUBLISHED,
    };
    this.revisions.set(publishedRev.revisionId, publishedRev);
    this.formulas.set(formulaId, {
      formulaId,
      publishedRevisionId: publishedRev.revisionId,
      latestDraftRevisionId: null,
      status: FORMULA_STATUS.PUBLISHED,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
  }

  /** 归档公式，归档后立即从已发布快照消失 */
  archiveFormula(formulaId: string): boolean {
    const existing = this.formulas.get(formulaId);
    if (!existing) {
      return false;
    }
    this.formulas.set(formulaId, {
      ...existing,
      status: FORMULA_STATUS.ARCHIVED,
      updatedAt: new Date().toISOString(),
    });
    return true;
  }
}
