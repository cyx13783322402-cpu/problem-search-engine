/**
 * SI 七维量纲校验与单位换算引擎（M0 核心）。
 * 约束：
 * - 单位符号严格区分大小写（例如 mW 与 MW）。
 * - 未知或不可靠单位显式报错，禁止默猜 SI。
 * - 角度（angle）与普通无量纲数（plain）保持语义隔离。
 */
import type { DimensionVector, SemanticCategory, UnitDefinition } from '../../contracts/src/models.ts';
import { SEMANTIC_CATEGORY } from '../../contracts/src/models.ts';
import { loadLaserCourseSeedPack } from '../../contracts/src/fixtures/optics_samples.ts';

export const ZERO_DIMENSION: DimensionVector = {
  length: 0,
  mass: 0,
  time: 0,
  current: 0,
  temperature: 0,
  amount: 0,
  luminousIntensity: 0,
};

export interface UnitConversionResult {
  ok: true;
  originalValue: number;
  originalUnitSymbol: string;
  canonicalValue: number;
  canonicalUnitId: string;
  dimension: DimensionVector;
  semanticCategory: SemanticCategory;
}

export interface UnitConversionError {
  ok: false;
  reason: string;
}

/** 单位注册表：支持从标准符号（大小写敏感）与中文别名查找 */
export class UnitRegistry {
  private readonly byExactSymbol = new Map<string, UnitDefinition>();
  private readonly byZhAlias = new Map<string, UnitDefinition>();

  constructor(units: readonly UnitDefinition[]) {
    for (const u of units) {
      this.byExactSymbol.set(u.unitId, u);
      this.byExactSymbol.set(u.symbol, u);
      for (const alias of u.zhAliases) {
        this.byZhAlias.set(alias, u);
      }
    }
  }

  static createDefault(): UnitRegistry {
    const pack = loadLaserCourseSeedPack();
    return new UnitRegistry(pack.units);
  }

  /** 解析单位符号（严格区分大小写；对中文别名做精确匹配） */
  resolve(unitToken: string): UnitDefinition | undefined {
    const trimmed = unitToken.trim();
    if (!trimmed) {
      return undefined;
    }
    return this.byExactSymbol.get(trimmed) ?? this.byZhAlias.get(trimmed);
  }

  /** 将输入数值与单位换算到所属规范 SI 单位 */
  convertToCanonical(
    value: number,
    unitToken: string,
  ): UnitConversionResult | UnitConversionError {
    if (!Number.isFinite(value)) {
      return { ok: false, reason: `输入数值非法（非有限实数）：${String(value)}` };
    }
    const def = this.resolve(unitToken);
    if (!def) {
      return {
        ok: false,
        reason: `未知或未登记的单位“${unitToken}”，无法自动换算（禁止默猜 SI）。`,
      };
    }
    const canonicalValue = value * def.scaleToCanonical + def.offsetToCanonical;
    if (!Number.isFinite(canonicalValue)) {
      return { ok: false, reason: `单位“${unitToken}”换算结果溢出。` };
    }
    return {
      ok: true,
      originalValue: value,
      originalUnitSymbol: def.symbol,
      canonicalValue,
      canonicalUnitId: def.canonicalUnitId,
      dimension: { ...def.dimension },
      semanticCategory: def.semanticCategory,
    };
  }
}

export function dimensionEquals(a: DimensionVector, b: DimensionVector): boolean {
  return (
    a.length === b.length &&
    a.mass === b.mass &&
    a.time === b.time &&
    a.current === b.current &&
    a.temperature === b.temperature &&
    a.amount === b.amount &&
    a.luminousIntensity === b.luminousIntensity
  );
}

export function isDimensionless(d: DimensionVector): boolean {
  return dimensionEquals(d, ZERO_DIMENSION);
}

export function multiplyDimensions(a: DimensionVector, b: DimensionVector): DimensionVector {
  return {
    length: a.length + b.length,
    mass: a.mass + b.mass,
    time: a.time + b.time,
    current: a.current + b.current,
    temperature: a.temperature + b.temperature,
    amount: a.amount + b.amount,
    luminousIntensity: a.luminousIntensity + b.luminousIntensity,
  };
}

export function divideDimensions(a: DimensionVector, b: DimensionVector): DimensionVector {
  return {
    length: a.length - b.length,
    mass: a.mass - b.mass,
    time: a.time - b.time,
    current: a.current - b.current,
    temperature: a.temperature - b.temperature,
    amount: a.amount - b.amount,
    luminousIntensity: a.luminousIntensity - b.luminousIntensity,
  };
}

export function powerDimension(d: DimensionVector, exponent: number): DimensionVector {
  return {
    length: d.length * exponent,
    mass: d.mass * exponent,
    time: d.time * exponent,
    current: d.current * exponent,
    temperature: d.temperature * exponent,
    amount: d.amount * exponent,
    luminousIntensity: d.luminousIntensity * exponent,
  };
}

export function formatDimension(d: DimensionVector): string {
  const entries: Array<[string, number]> = [
    ['L', d.length],
    ['M', d.mass],
    ['T', d.time],
    ['I', d.current],
    ['Θ', d.temperature],
    ['N', d.amount],
    ['J', d.luminousIntensity],
  ];
  const parts = entries
    .filter(([, exp]) => exp !== 0)
    .map(([sym, exp]) => (exp === 1 ? sym : `${sym}^${exp}`));
  return parts.length > 0 ? parts.join('·') : '1';
}

export function canAddOrSubtract(
  aDim: DimensionVector,
  aSem: SemanticCategory,
  bDim: DimensionVector,
  bSem: SemanticCategory,
): boolean {
  return dimensionEquals(aDim, bDim) && aSem === bSem;
}

export function inferProductSemantic(
  aSem: SemanticCategory,
  bSem: SemanticCategory,
): SemanticCategory {
  if (aSem === SEMANTIC_CATEGORY.PLAIN && bSem === SEMANTIC_CATEGORY.PLAIN) {
    return SEMANTIC_CATEGORY.PLAIN;
  }
  if (aSem === bSem) {
    return aSem;
  }
  return aSem === SEMANTIC_CATEGORY.PLAIN ? bSem : aSem;
}
