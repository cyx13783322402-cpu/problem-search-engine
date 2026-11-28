/**
 * 核心持久化与领域数据模型（契约 v1，对应规划第 3.1 节）。
 * 注意：仅使用 Node 26 原生 Type Stripping 兼容语法（不使用 enum）。
 */

/** 公式修订状态 */
export const FORMULA_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
} as const;
export type FormulaStatus = (typeof FORMULA_STATUS)[keyof typeof FORMULA_STATUS];

/** 物理量语义类别，用于隔离量纲相同但物理含义不同的量（如角度与纯数、功与力矩） */
export const SEMANTIC_CATEGORY = {
  PLAIN: 'plain',
  ANGLE: 'angle',
  WORK_ENERGY: 'work_energy',
  TORQUE: 'torque',
} as const;
export type SemanticCategory =
  (typeof SEMANTIC_CATEGORY)[keyof typeof SEMANTIC_CATEGORY];

/** SI 七维基本量纲指数向量 */
export interface DimensionVector {
  /** 长度 L（米） */
  length: number;
  /** 质量 M（千克） */
  mass: number;
  /** 时间 T（秒） */
  time: number;
  /** 电流 I（安培） */
  current: number;
  /** 热力学温度 Θ（开尔文） */
  temperature: number;
  /** 物质的量 N（摩尔） */
  amount: number;
  /** 发光强度 J（坎德拉） */
  luminousIntensity: number;
}

/** 物理量种定义 */
export interface QuantityKind {
  kindId: string;
  zhName: string;
  defaultSymbol: string;
  dimension: DimensionVector;
  semanticCategory: SemanticCategory;
  canonicalUnitId: string;
  description?: string;
}

/** 物理量别名与短语映射（支持上下文词与中文描述） */
export interface QuantityAlias {
  aliasId: string;
  kindId: string;
  term: string;
  /** 上下文提示，例如“光学”“电磁” */
  contextTag?: string;
  /** 是否允许在精确符号/短词索引中直接匹配 */
  exactMatch: boolean;
}

/** 单位换算规则：canonicalValue = value * scaleToCanonical + offsetToCanonical */
export interface UnitDefinition {
  unitId: string;
  /** 大小写敏感的标准符号，例如 mW 与 MW */
  symbol: string;
  zhAliases: string[];
  dimension: DimensionVector;
  semanticCategory: SemanticCategory;
  scaleToCanonical: number;
  offsetToCanonical: number;
  canonicalUnitId: string;
}

/** 库内随包交付的物理常量 */
export interface PhysicalConstant {
  constantId: string;
  symbol: string;
  zhName: string;
  value: number;
  unitId: string;
  kindId: string;
  source: string;
  version: string;
}

/** 槽位数值定义域约束 */
export interface ValueDomain {
  min?: number;
  max?: number;
  minInclusive?: boolean;
  maxInclusive?: boolean;
  nonzero?: boolean;
}

/** 公式变量槽位（同一量纲下区分具体角色，例如真空波长与狭缝宽度） */
export interface Slot {
  slotId: string;
  revisionId: string;
  localVarId: string;
  displaySymbol: string;
  kindId: string;
  definition: string;
  objectRole?: string;
  timeRole?: string;
  referenceMedium?: string;
  canonicalUnitId: string;
  domain: ValueDomain;
}

/** 条件谓词三态 */
export const CONDITION_TRUTH_STATE = {
  SATISFIED: 'satisfied',
  UNKNOWN: 'unknown',
  CONFLICTED: 'conflicted',
} as const;
export type ConditionTruthState =
  (typeof CONDITION_TRUTH_STATE)[keyof typeof CONDITION_TRUTH_STATE];

/** 受限可计算谓词与人工确认项 */
export type ConditionPredicate =
  | { type: 'slot_medium_equals'; targetSlotId: string; expectedMedium: 'vacuum' | 'medium' | string }
  | { type: 'slot_gt'; targetSlotId: string; threshold: number }
  | { type: 'slot_gte'; targetSlotId: string; threshold: number }
  | { type: 'slot_nonzero'; targetSlotId: string }
  | { type: 'manual_confirm'; question: string };

/** 适用条件定义 */
export interface Condition {
  conditionId: string;
  revisionId: string;
  targetSlotId?: string;
  predicate: ConditionPredicate;
  required: boolean;
  promptText: string;
  conflictText: string;
}

/** 可求解方向（保存已审核的右端计算式与步骤模板） */
export interface SolveForm {
  solveFormId: string;
  revisionId: string;
  title: string;
  targetSlotId: string;
  inputSlotIds: string[];
  constantIds: string[];
  /** 右端受限计算式，变量使用 Slot.localVarId 或 PhysicalConstant.symbol */
  rhs: string;
  /** 附加守卫表达式或说明 */
  guards: string[];
  stepTemplates: string[];
  reviewed: boolean;
}

/** 示例类别 */
export const EXAMPLE_KIND = {
  COMPLETE: 'complete',
  MISSING_QUANTITY: 'missing_quantity',
  MISSING_CONDITION: 'missing_condition',
  COUNTER_EXAMPLE: 'counter_example',
  REFERENCE_ONLY: 'reference_only',
} as const;
export type ExampleKind = (typeof EXAMPLE_KIND)[keyof typeof EXAMPLE_KIND];

/** 随公式附带的示例（用于预览试算与发布回归） */
export interface Example {
  exampleId: string;
  revisionId: string;
  solveFormId: string | null;
  kind: ExampleKind;
  promptText: string;
  knownInputs: Record<string, { value: number; unitId: string }>;
  targetKindId?: string;
  expectedValue?: number;
  expectedUnitId?: string;
  tolerance?: number;
  expectedStatus: string;
  notes: string;
}

/** 公式主记录 */
export interface Formula {
  formulaId: string;
  publishedRevisionId: string | null;
  latestDraftRevisionId: string | null;
  status: FormulaStatus;
  createdAt: string;
  updatedAt: string;
}

/** 公式不可变修订快照内容 */
export interface FormulaRevision {
  revisionId: string;
  formulaId: string;
  versionNumber: number;
  status: FormulaStatus;
  title: string;
  subject: string;
  /** 用于 KaTeX 渲染的 TeX 表达式 */
  displayTex: string;
  /** 当 TeX 超出支持语法或纯文本回退时展示的纯文本公式 */
  displayText: string;
  readOnlyReference: boolean;
  /** 考前串讲/板书重点加权（0~12），检索时在已有正向证据门控下提升排序优先级 */
  examFocusWeight?: number;
  /** 考前重点分类标签（如“板书重点11·功率计选型与响应时间”） */
  examFocusTag?: string;
  keywords: string[];
  notes: string;
  source: string;
  slots: Slot[];
  solveForms: SolveForm[];
  conditions: Condition[];
  examples: Example[];
}

/** 派生检索索引行 */
export interface SearchIndexRow {
  term: string;
  kindId: string | null;
  formulaId: string;
  revisionId: string;
  exact: boolean;
}

/** 版本化 JSON 公式包格式 v1 */
export interface FormulaPack {
  packFormatVersion: '1.0';
  packId: string;
  packVersion: string;
  dictionaryVersion: string;
  constantsVersion: string;
  createdAt: string;
  checksum: string;
  quantityKinds: QuantityKind[];
  aliases: QuantityAlias[];
  units: UnitDefinition[];
  constants: PhysicalConstant[];
  formulas: Formula[];
  revisions: FormulaRevision[];
}
