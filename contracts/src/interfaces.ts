/**
 * 模块间四大核心接口契约（对应规划第 3.2 与 4.2 节）。
 */
import type {
  ConditionTruthState,
  FormulaPack,
  FormulaRevision,
  FormulaStatus,
} from './models.ts';

/** 事实来源 */
export const FACT_SOURCE = {
  PROMPT: 'prompt',
  USER_CONFIRMED: 'user_confirmed',
  LIBRARY_CONSTANT: 'library_constant',
  RULE_INFERRED: 'rule_inferred',
} as const;
export type FactSource = (typeof FACT_SOURCE)[keyof typeof FACT_SOURCE];

/** 原文区间（左闭右开字符索引） */
export interface TextSpan {
  start: number;
  end: number;
  rawText: string;
}

/** 从题干或用户更正提取的单条事实 */
export interface QueryFact {
  factId: string;
  span: TextSpan | null;
  kindCandidates: string[];
  roleHint?: string;
  symbolHint?: string;
  objectLabel?: string;
  referenceMedium?: 'vacuum' | 'medium' | string;
  numericValue?: number;
  rawUnit?: string;
  canonicalValue?: number;
  canonicalUnitId?: string;
  isTarget?: boolean;
  negated?: boolean;
  state: 'resolved' | 'ambiguous' | 'unit_unknown';
  source: FactSource;
}

/** 考试视图中用户的临时更正（不污染库内容） */
export interface UserOverrides {
  targetKindId?: string;
  slotBindings?: Record<string, string>;
  conditionStates?: Record<string, ConditionTruthState>;
  unitOverrides?: Record<string, string>;
  mediumOverrides?: Record<string, 'vacuum' | 'medium' | string>;
  extraKnownValues?: Record<string, { value: number; unitId: string }>;
}

export interface DataSeriesFact {
  label?: string;
  unit?: string;
  values: number[];
  rawText: string;
}

/** 题干解析输出 */
export interface QueryFacts {
  originalText: string;
  normalizedText: string;
  targetKindIds: string[];
  facts: QueryFact[];
  dataSeries?: DataSeriesFact[];
  conceptTerms: string[];
  contextTags: string[];
  negations: Array<{ term: string; span: TextSpan }>;
}

/** 检索评分权重（总分 100） */
export interface ScoreWeights {
  targetMatch: number;
  conceptMatch: number;
  inputCoverage: number;
  contextPositive: number;
}

export const DEFAULT_SCORE_WEIGHTS: ScoreWeights = {
  targetMatch: 35,
  conceptMatch: 25,
  inputCoverage: 25,
  contextPositive: 15,
};

/** 评分拆解明细 */
export interface ScoreBreakdown {
  targetScore: number;
  conceptScore: number;
  inputScore: number;
  contextScore: number;
  totalScore: number;
}

/** 命中的可追溯证据 */
export interface EvidenceItem {
  category: 'target' | 'input' | 'concept' | 'condition' | 'formula_name';
  description: string;
  span: TextSpan | null;
}

/** 候选方向评估状态 */
export interface ConditionEvaluation {
  conditionId: string;
  promptText: string;
  conflictText: string;
  required: boolean;
  state: ConditionTruthState;
  evidenceText?: string;
}

/** 检索返回的有序候选条目 */
export interface Candidate {
  formulaId: string;
  revisionId: string;
  title: string;
  subject: string;
  displayTex: string;
  displayText: string;
  bestSolveFormId: string | null;
  alternateSolveFormIds: string[];
  score: number;
  scoreBreakdown: ScoreBreakdown;
  passedEvidenceGate: boolean;
  excludedByConflict: boolean;
  exclusionReasons: string[];
  matchedEvidences: EvidenceItem[];
  conditionEvaluations: ConditionEvaluation[];
}

/** 检索范围 */
export interface SearchScope {
  subject?: string;
  includeReadOnly?: boolean;
  statuses?: FormulaStatus[];
}

/** 求解结果状态（对应规划 4.2 节） */
export const SOLVE_STATUS = {
  COMPUTABLE: 'computable',
  MISSING_QUANTITY: 'missing_quantity',
  MISSING_CONDITION: 'missing_condition',
  AMBIGUOUS_VARIABLE: 'ambiguous_variable',
  CONDITION_CONFLICT: 'condition_conflict',
  OUT_OF_DOMAIN: 'out_of_domain',
  READ_ONLY: 'read_only',
  INVALID_EXPRESSION: 'invalid_expression',
} as const;
export type SolveStatus = (typeof SOLVE_STATUS)[keyof typeof SOLVE_STATUS];

/** 变量绑定与换算轨迹 */
export interface VariableBinding {
  slotId: string;
  localVarId: string;
  displaySymbol: string;
  kindId: string;
  sourceFactId?: string;
  rawText: string | null;
  rawValue: number | null;
  rawUnit: string | null;
  canonicalValue: number | null;
  canonicalUnitId: string;
  source: FactSource | 'missing';
}

export interface ConversionStep {
  symbol: string;
  fromValue: number;
  fromUnit: string;
  toValue: number;
  toUnit: string;
  note: string;
}

/** 缺项提示（一条路径内为“且”关系） */
export interface MissingRequirement {
  type: 'quantity' | 'condition' | 'ambiguous_slot';
  slotId?: string;
  conditionId?: string;
  symbol?: string;
  label: string;
  promptText: string;
  choices?: Array<{ value: string; label: string }>;
}

/** 不同求解路径之间的“或”分组 */
export interface MissingPathOption {
  solveFormId: string;
  title: string;
  displayTex: string;
  displayText: string;
  requirements: MissingRequirement[];
}

/** 仅在 status === 'computable' 时非空的数值答案 */
export interface NumericAnswer {
  rawValue: number;
  formattedValue: string;
  significantDigits: number;
  unitId: string;
  unitSymbol: string;
}

/** 结果置信度与风险提示 */
export interface ConfidenceAssessment {
  level: 'high' | 'medium' | 'low';
  score: number;
  warnings: string[];
}

/** 当存在变量歧义但仍可试算时给出的低置信度最可能估算 */
export interface BestEffortEstimate {
  numericResult: NumericAnswer;
  confidence: ConfidenceAssessment;
  assumptionSummary: string;
}

/** 绑定与求值输出契约 */
export interface SolveResult {
  status: SolveStatus;
  formulaId: string;
  revisionId: string;
  solveFormId: string | null;
  targetSymbol: string | null;
  targetUnitSymbol: string | null;
  bindings: VariableBinding[];
  conversions: ConversionStep[];
  missingPaths: MissingPathOption[];
  conflictReasons: string[];
  domainErrors: string[];
  /** 本次实际求解方向的等式，用于展示和复制计算过程。 */
  selectedExpression?: string;
  steps: string[];
  notes: string;
  /** 强约束：仅当 status === 'computable' 时允许非空，其他所有状态必须为 null */
  numericResult: NumericAnswer | null;
  /** 可选置信度评估与警示 */
  confidence?: ConfidenceAssessment;
  /** 当 status 为 ambiguous_variable 等不确定状态时的低置信度最可能估算 */
  bestEffortEstimate?: BestEffortEstimate | null;
  /** 同一公式下同时命中的其余多目标子方向求解结果 */
  additionalResults?: SolveResult[];
}

/** 公式包导入冲突决策 */
export const IMPORT_RESOLUTION = {
  KEEP_EXISTING: 'keep_existing',
  REPLACE_EXISTING: 'replace_existing',
  COPY_AS_NEW: 'copy_as_new',
} as const;
export type ImportResolution =
  (typeof IMPORT_RESOLUTION)[keyof typeof IMPORT_RESOLUTION];

export interface ImportConflict {
  formulaId: string;
  existingTitle: string;
  incomingTitle: string;
  reason: string;
}

export interface ImportDecision {
  formulaId: string;
  resolution: ImportResolution;
}

export interface ImportReport {
  committed: boolean;
  skippedCount: number;
  insertedCount: number;
  updatedCount: number;
  copiedCount: number;
  conflicts: ImportConflict[];
  errors: string[];
}

/** 四大模块标准契约接口 */
export interface FormulaParser {
  parse(text: string, overrides?: UserOverrides): QueryFacts;
}

export interface CandidateSearcher {
  search(facts: QueryFacts, scope?: SearchScope, limit?: number): Candidate[];
}

export interface FormulaSolver {
  solve(
    candidate: Candidate,
    revision: FormulaRevision,
    facts: QueryFacts,
    overrides?: UserOverrides,
  ): SolveResult;
}

export interface PackImporter {
  validateAndImport(
    pack: FormulaPack,
    decisions?: ImportDecision[],
    dryRun?: boolean,
  ): ImportReport;
}
