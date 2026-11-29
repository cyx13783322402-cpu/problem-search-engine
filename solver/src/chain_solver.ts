/**
 * 离线多步自动链式推导引擎（受限前向推导 + 最小依赖回溯剪枝）。
 * 约束：
 * - 最大推导深度 MAX_CHAIN_DEPTH = 3，严格限制在白名单安全中间物理量内，杜绝循环与盲目组合。
 * - 全部求值均经由 GeneralFormulaSolver 与受限 AST/量纲校验器执行，确保单位与角色严谨。
 */
import type {
  Candidate,
  NumericAnswer,
  QueryFact,
  QueryFacts,
  UserOverrides,
} from '../../contracts/src/interfaces.ts';
import { FACT_SOURCE, SOLVE_STATUS } from '../../contracts/src/interfaces.ts';
import type { FormulaPack, FormulaRevision } from '../../contracts/src/models.ts';
import { FORMULA_STATUS } from '../../contracts/src/models.ts';
import { GeneralFormulaSolver } from './general_solver.ts';
import { formatSignificant } from './evaluator.ts';

export const MAX_CHAIN_DEPTH = 3;

/** 允许作为中间推导结果向下传递的物理量种白名单 */
const ALLOWED_INTERMEDIATE_KINDS = new Set<string>([
  'power',
  'angle',
  'diameter',
  'radius',
  'area',
  'solid_angle',
  'm2_factor',
  'bpp',
  'irradiance',
  'fluence',
  'speed',
  'frequency',
  'wavelength',
  'energy',
  'distance',
  'time',
  'optical_path_diff',
  'force',
  'voltage',
  'current',
  'resistance',
  'dimensionless',
  'refractive_index',
  'focal_length',
]);

export interface ChainStepRecord {
  stepIndex: number;
  formulaId: string;
  revisionId: string;
  solveFormId: string;
  title: string;
  displayTex: string;
  displayText: string;
  producedKindId: string;
  producedSymbol: string;
  producedValue: number;
  producedFormatted: string;
  producedUnit: string;
  inputFactIds: string[];
  producedFactId: string;
  steps: string[];
}

export interface MultiStepChainResult {
  targetKindId: string;
  targetSymbol: string;
  targetUnitSymbol: string;
  totalSteps: number;
  stepChain: ChainStepRecord[];
  finalAnswer: NumericAnswer;
  combinedSteps: string[];
  flowSummary: string;
}

/** 构造 3 条受限几何与理想高斯光束辅助换算公式（与主库共享同一量纲求解器） */
function buildAuxiliaryRevisions(): FormulaRevision[] {
  return [
    {
      revisionId: 'aux-rev-r2d',
      formulaId: 'equiv-radius-to-diam',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '束腰半径换算束腰直径',
      subject: '基础光学',
      displayTex: 'd_0 = 2\\omega_0',
      displayText: 'd₀ = 2·ω₀',
      readOnlyReference: false,
      keywords: ['束腰直径', '束腰半径'],
      notes: '由光束半径换算为直径 d₀ = 2ω₀。',
      source: '几何关系',
      slots: [
        {
          slotId: 'aux-slot-d0',
          revisionId: 'aux-rev-r2d',
          localVarId: 'd0',
          displaySymbol: 'd₀',
          kindId: 'diameter',
          definition: '束腰直径',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-w0',
          revisionId: 'aux-rev-r2d',
          localVarId: 'w0',
          displaySymbol: 'ω₀',
          kindId: 'radius',
          definition: '束腰半径',
          objectRole: 'waist',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-r2d',
          revisionId: 'aux-rev-r2d',
          title: '由半径 ω₀ 计算直径 d₀ = 2·ω₀',
          targetSlotId: 'aux-slot-d0',
          inputSlotIds: ['aux-slot-w0'],
          constantIds: [],
          rhs: '2 * w0',
          guards: ['w0 > 0'],
          stepTemplates: ['直径等于半径的两倍 d₀ = 2·ω₀'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
    {
      revisionId: 'aux-rev-d2r',
      formulaId: 'equiv-diam-to-radius',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '束腰直径换算束腰半径',
      subject: '基础光学',
      displayTex: '\\omega_0 = \\frac{d_0}{2}',
      displayText: 'ω₀ = d₀ / 2',
      readOnlyReference: false,
      keywords: ['束腰半径', '束腰直径'],
      notes: '由光束直径换算为半径 ω₀ = d₀ / 2。',
      source: '几何关系',
      slots: [
        {
          slotId: 'aux-slot-w0-out',
          revisionId: 'aux-rev-d2r',
          localVarId: 'w0',
          displaySymbol: 'ω₀',
          kindId: 'radius',
          definition: '束腰半径',
          objectRole: 'waist',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-d0-in',
          revisionId: 'aux-rev-d2r',
          localVarId: 'd0',
          displaySymbol: 'd₀',
          kindId: 'diameter',
          definition: '束腰直径',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-d2r',
          revisionId: 'aux-rev-d2r',
          title: '由直径 d₀ 计算半径 ω₀ = d₀ / 2',
          targetSlotId: 'aux-slot-w0-out',
          inputSlotIds: ['aux-slot-d0-in'],
          constantIds: [],
          rhs: 'd0 / 2',
          guards: ['d0 > 0'],
          stepTemplates: ['半径等于直径的一半 ω₀ = d₀ / 2'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
    {
      revisionId: 'aux-rev-gaussian-ideal-div',
      formulaId: 'equiv-gaussian-ideal-div',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '理想基模高斯光束衍射极限半角发散角',
      subject: '激光器件及测试技术',
      displayTex: '\\theta_{\\text{ideal}} = \\frac{\\lambda}{\\pi \\omega_0}',
      displayText: 'θ_ideal = λ / (π·ω₀)',
      readOnlyReference: false,
      keywords: ['理想发散角', '基模高斯光束', '衍射极限', 'β因子'],
      notes: '由波长 λ 与束腰半径 ω₀ 计算理想基模高斯光束半角发散角。',
      source: '《激光器件及测试技术》9.3',
      slots: [
        {
          slotId: 'aux-slot-th-ideal',
          revisionId: 'aux-rev-gaussian-ideal-div',
          localVarId: 'theta_id',
          displaySymbol: 'θ_ideal',
          kindId: 'angle',
          definition: '理想衍射极限半角发散角',
          objectRole: 'ideal',
          canonicalUnitId: 'rad',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-id-lam',
          revisionId: 'aux-rev-gaussian-ideal-div',
          localVarId: 'w',
          displaySymbol: 'λ',
          kindId: 'wavelength',
          definition: '激光波长',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-id-w0',
          revisionId: 'aux-rev-gaussian-ideal-div',
          localVarId: 'w0',
          displaySymbol: 'ω₀',
          kindId: 'radius',
          definition: '束腰半径',
          objectRole: 'waist',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false, nonzero: true },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-gaussian-ideal',
          revisionId: 'aux-rev-gaussian-ideal-div',
          title: '由波长 λ 与束腰半径 ω₀ 求理想发散角 θ_ideal = λ / (π·ω₀)',
          targetSlotId: 'aux-slot-th-ideal',
          inputSlotIds: ['aux-slot-id-lam', 'aux-slot-id-w0'],
          constantIds: ['const-pi'],
          rhs: 'w / (pi * w0)',
          guards: ['w > 0', 'w0 > 0'],
          stepTemplates: ['基模高斯光束理想半角发散角公式 θ_ideal = λ / (π·ω₀)'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
    {
      revisionId: 'aux-rev-full2half',
      formulaId: 'equiv-full-to-half-angle',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '全角发散角换算半角发散角',
      subject: '基础光学',
      displayTex: '\\theta = \\frac{\\Theta}{2}',
      displayText: 'θ = Θ / 2',
      readOnlyReference: false,
      keywords: ['半角发散角', '全角发散角'],
      notes: '远场半角发散角等于全角发散角的一半。',
      source: '几何关系',
      slots: [
        {
          slotId: 'aux-slot-half-out',
          revisionId: 'aux-rev-full2half',
          localVarId: 'theta',
          displaySymbol: 'θ',
          kindId: 'angle',
          definition: '远场半角发散角',
          objectRole: 'half_angle',
          canonicalUnitId: 'rad',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-full-in',
          revisionId: 'aux-rev-full2half',
          localVarId: 'theta_full',
          displaySymbol: 'Θ',
          kindId: 'angle',
          definition: '远场全角发散角',
          objectRole: 'full_angle',
          canonicalUnitId: 'rad',
          domain: { min: 0, minInclusive: false },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-full2half',
          revisionId: 'aux-rev-full2half',
          title: '由全角 Θ 计算半角 θ = Θ / 2',
          targetSlotId: 'aux-slot-half-out',
          inputSlotIds: ['aux-slot-full-in'],
          constantIds: [],
          rhs: 'theta_full / 2',
          guards: ['theta_full > 0'],
          stepTemplates: ['半角发散角等于全角发散角的一半 θ = Θ / 2'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
    {
      revisionId: 'aux-rev-half2full',
      formulaId: 'equiv-half-to-full-angle',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '半角发散角换算全角发散角',
      subject: '基础光学',
      displayTex: '\\Theta = 2\\theta',
      displayText: 'Θ = 2·θ',
      readOnlyReference: false,
      keywords: ['全角发散角', '半角发散角'],
      notes: '远场全角发散角等于半角发散角的两倍。',
      source: '几何关系',
      slots: [
        {
          slotId: 'aux-slot-full-out',
          revisionId: 'aux-rev-half2full',
          localVarId: 'theta_full',
          displaySymbol: 'Θ',
          kindId: 'angle',
          definition: '远场全角发散角',
          objectRole: 'full_angle',
          canonicalUnitId: 'rad',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-half-in',
          revisionId: 'aux-rev-half2full',
          localVarId: 'theta',
          displaySymbol: 'θ',
          kindId: 'angle',
          definition: '远场半角发散角',
          objectRole: 'half_angle',
          canonicalUnitId: 'rad',
          domain: { min: 0, minInclusive: false },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-half2full',
          revisionId: 'aux-rev-half2full',
          title: '由半角 θ 计算全角 Θ = 2·θ',
          targetSlotId: 'aux-slot-full-out',
          inputSlotIds: ['aux-slot-half-in'],
          constantIds: [],
          rhs: '2 * theta',
          guards: ['theta > 0'],
          stepTemplates: ['全角发散角等于半角发散角的两倍 Θ = 2·θ'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
    {
      revisionId: 'aux-rev-focal-d2r',
      formulaId: 'equiv-focal-diam-to-radius',
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: '焦面光斑直径换算焦面光斑半径',
      subject: '基础光学',
      displayTex: '\\omega_f = \\frac{d_f}{2}',
      displayText: 'ω_f = d_f / 2',
      readOnlyReference: false,
      keywords: ['焦面光斑半径', '焦面光斑直径'],
      notes: '由焦面光斑直径换算为半径 ω_f = d_f / 2。',
      source: '几何关系',
      slots: [
        {
          slotId: 'aux-slot-wf-out',
          revisionId: 'aux-rev-focal-d2r',
          localVarId: 'wf',
          displaySymbol: 'ω_f',
          kindId: 'radius',
          definition: '焦面光斑半径',
          objectRole: 'focal',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
        {
          slotId: 'aux-slot-df-in',
          revisionId: 'aux-rev-focal-d2r',
          localVarId: 'df',
          displaySymbol: 'd_f',
          kindId: 'diameter',
          definition: '焦面光斑直径',
          objectRole: 'focal',
          canonicalUnitId: 'm',
          domain: { min: 0, minInclusive: false },
        },
      ],
      solveForms: [
        {
          solveFormId: 'aux-sf-focal-d2r',
          revisionId: 'aux-rev-focal-d2r',
          title: '由焦面光斑直径 d_f 计算焦面光斑半径 ω_f = d_f / 2',
          targetSlotId: 'aux-slot-wf-out',
          inputSlotIds: ['aux-slot-df-in'],
          constantIds: [],
          rhs: 'df / 2',
          guards: ['df > 0'],
          stepTemplates: ['焦面光斑半径 ω_f = d_f / 2'],
          reviewed: true,
        },
      ],
      conditions: [],
      examples: [],
    },
  ];
}

function makeSyntheticCandidate(rev: FormulaRevision, solveFormId: string): Candidate {
  return {
    formulaId: rev.formulaId,
    revisionId: rev.revisionId,
    title: rev.title,
    subject: rev.subject,
    displayTex: rev.displayTex,
    displayText: rev.displayText,
    bestSolveFormId: solveFormId,
    alternateSolveFormIds: [],
    score: 0,
    scoreBreakdown: {
      targetScore: 0,
      conceptScore: 0,
      inputScore: 0,
      contextScore: 0,
      totalScore: 0,
    },
    passedEvidenceGate: true,
    excludedByConflict: false,
    exclusionReasons: [],
    matchedEvidences: [],
    conditionEvaluations: [],
  };
}

function factSignature(kindId: string, roleHint?: string, objectLabel?: string): string {
  return `${kindId}::${roleHint ?? ''}::${objectLabel ?? ''}`;
}

export class MultiStepChainSolver {
  private readonly solver: GeneralFormulaSolver;
  private readonly allRevisions: FormulaRevision[];
  private readonly auxRevisions: FormulaRevision[];

  constructor(
    pack: Pick<FormulaPack, 'units' | 'quantityKinds' | 'constants'>,
    publishedRevisions: readonly FormulaRevision[],
  ) {
    this.solver = new GeneralFormulaSolver(pack);
    this.auxRevisions = buildAuxiliaryRevisions();
    this.allRevisions = [
      ...publishedRevisions.filter((r) => !r.readOnlyReference && r.solveForms.length > 0),
      ...this.auxRevisions,
    ];
  }

  /** 对题干尚未通过单步解决或需经多步修正/并列求取的目标量，运行受限深度的自动链式推导 */
  solveChains(
    facts: QueryFacts,
    alreadySolvedTargets: ReadonlySet<string>,
    overrides?: UserOverrides,
    alreadySolvedFormIds?: ReadonlySet<string>,
  ): MultiStepChainResult[] {
    const hasDeconvContext = facts.facts.some((f) => f.roleHint === 'meas' || f.roleHint === 'sys');
    const hasFocalOrM2Cue = facts.facts.some(
      (f) => !f.isTarget && (f.kindCandidates.includes('angle') || f.kindCandidates.includes('m2_factor') || f.kindCandidates.includes('bpp') || f.roleHint === 'focal'),
    );
    const hasCircularDlPrompt = /2\.44|圆孔/.test(facts.normalizedText);

    // 统计各 targetKindId 在题干中被提问的次数（同一 kindId 多个子问如 P_avg + P_peak、FSR + FWHM 需继续派生）
    const targetAskCounts = new Map<string, number>();
    for (const f of facts.facts) {
      if (f.isTarget) {
        for (const k of f.kindCandidates) {
          targetAskCounts.set(k, (targetAskCounts.get(k) ?? 0) + 1);
        }
      }
    }

    const pendingTargets = facts.targetKindIds.filter((t) => {
      if (!alreadySolvedTargets.has(t)) return true;
      if ((targetAskCounts.get(t) ?? 0) > 1) return true;
      if (t === 'distance' && (hasFocalOrM2Cue || /瑞利|演化|d\(z\)|NOHD|危害距离|安全距离/i.test(facts.normalizedText))) return true;
      if (t === 'diameter' && /演化|d\(z\)/.test(facts.normalizedText)) return true;
      if (
        t === 'irradiance' &&
        /缩比|缩放|等效辐照度/.test(facts.normalizedText) &&
        !(alreadySolvedFormIds?.has('sf-gs-glass') || alreadySolvedFormIds?.has('sf-gs-plastic'))
      ) return true;
      if (t === 'fluence' && /刀口|84%|16%|d86\.5|高斯|脉宽|定标/.test(facts.normalizedText)) return true;
      if (t === 'power' && /效率|电光|光光|热|温升/.test(facts.normalizedText)) return true;
      if (t === 'temperature_diff' && /流水|量热|功率计/.test(facts.normalizedText)) return true;
      if (hasDeconvContext && (t === 'power' || t === 'dimensionless' || t === 'frequency')) return true;
      if (facts.facts.some((f) => f.roleHint === 'autocorr') && (t === 'frequency' || t === 'power' || t === 'dimensionless')) return true;
      if (t === 'dimensionless' && /精细度|损耗|β|传输因子|时间对比度|不确定度|护目镜|\bOD\b/i.test(facts.normalizedText)) return true;
      return false;
    });
    if (pendingTargets.length === 0) {
      return [];
    }

    const pendingTargetSet = new Set(pendingTargets);
    const workingFacts: QueryFacts = {
      ...facts,
      facts: [...facts.facts],
    };

    const existingSignatures = new Set<string>();
    const existingPromptSignatures = new Set<string>();
    for (const f of workingFacts.facts) {
      if (!f.isTarget && !f.negated && f.numericValue !== undefined) {
        for (const k of f.kindCandidates) {
          existingSignatures.add(factSignature(k, f.roleHint, f.objectLabel));
          if (f.source !== FACT_SOURCE.RULE_INFERRED) {
            existingPromptSignatures.add(factSignature(k, f.roleHint, f.objectLabel));
          }
        }
      }
    }

    const executedForms = new Set<string>();
    const stepByProducedFactId = new Map<string, ChainStepRecord>();
    const depthByFactId = new Map<string, number>();
    const targetCandidates = new Map<string, ChainStepRecord[]>();

    for (let round = 1; round <= MAX_CHAIN_DEPTH; round += 1) {
      const newlyAddedFacts: QueryFact[] = [];

      for (const rev of this.allRevisions) {
        for (const sf of rev.solveForms) {
          if (!sf.reviewed) continue;
          const formKey = `${rev.revisionId}::${sf.solveFormId}`;
          if (executedForms.has(formKey)) continue;

          // 未出现 2.44/圆孔 时禁用圆孔 β 公式，保持与高斯理想 β 公式的既有测试兼容
          if (sf.solveFormId === 'sf-beta-circular-dl' && !hasCircularDlPrompt) {
            continue;
          }

          const targetSlot = rev.slots.find((s) => s.slotId === sf.targetSlotId);
          if (!targetSlot) continue;

          const isFinalTarget = pendingTargetSet.has(targetSlot.kindId);
          const isAllowedIntermediate = ALLOWED_INTERMEDIATE_KINDS.has(targetSlot.kindId);
          if (!isFinalTarget && !isAllowedIntermediate) continue;

          // 决定衍生角色标签；已有实测焦面光斑或非最终角目标时，禁用圆孔衍射角估算以防覆盖实测发散角
          const hasMeasuredFocal = workingFacts.facts.some((f) => f.roleHint === 'focal');
          if (rev.formulaId === 'formula-laser-diffraction-limit' && (!isFinalTarget || hasMeasuredFocal)) {
            continue;
          }
          // 题干明确出现 d86.5 / 高斯特征时，禁止用平顶圆形公式 πd²/4 作为中间或直算步骤污染高斯有效面积 πd²/8
          const hasD865 = workingFacts.facts.some((f) => f.roleHint === 'd865');
          if (
            hasD865 &&
            (rev.formulaId === 'formula-optics-spot-area' ||
              sf.solveFormId === 'sf-fl-ed' ||
              sf.solveFormId === 'sf-fl-ep-hd' ||
              sf.solveFormId === 'sf-irr-pd')
          ) {
            continue;
          }
          // 若题干已测出实测焦斑 (roleHint === 'focal')，不要用衍射极限艾里斑公式将其覆盖或绕路
          if (rev.formulaId === 'formula-laser-airy-radius' && hasMeasuredFocal && !isFinalTarget) {
            continue;
          }
          // 透镜聚焦公式不作为求焦面光斑或 M² 的反向中间发射器，避免扰乱焦面光斑测发散角 2 步直推
          if (rev.formulaId === 'formula-optics-focused-spot' && !isFinalTarget) {
            continue;
          }
          // 透镜聚焦焦深 DOF 公式仅在题干明确涉及焦深/DOF 时进入多步链，防止干扰瑞利长度 z_R 计算
          // 题干明确出现脉冲线型或护目镜材料时过滤冲突的分支表单，防止中间步骤选错波形/材料
          if (/sech2|sech²|双曲正割/i.test(workingFacts.normalizedText) && sf.solveFormId.includes('gauss')) continue;
          if (!/sech2|sech²|双曲正割/i.test(workingFacts.normalizedText) && /高斯/.test(workingFacts.normalizedText) && sf.solveFormId.includes('sech2')) continue;
          if (/塑料|聚碳酸酯/.test(workingFacts.normalizedText) && sf.solveFormId.includes('glass')) continue;
          if (rev.formulaId === 'formula-laser-cavity-loss' && !/旋转窗台|单界面损耗|腔损耗|菲涅尔损耗/.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-optics-double-reflection' && !/双反射|二次反射|I_?[012]|衰减因子|保留因子/i.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-laser-pointing-stability' && !/指向稳定性|指向漂移|质心漂移|质心偏移|漂移角|光轴漂移|θ_?drift/i.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-laser-lidar-range' && !/激光雷达|LiDAR|飞行时间|往返飞行时间|往返时间|回波|测距|三维成像/i.test(workingFacts.normalizedText)) continue;
          if (sf.solveFormId === 'sf-rm2-to-m2' && !/瑞利长度|z_?R/i.test(workingFacts.normalizedText)) continue;

          // 允许仅含 CRDS/双反射/效率/F-P 产生的特定无量纲或折射率量进入中间推导，防止其余普通比值/OD/DOP无意义串联爆炸
          const allowDimInter =
            sf.solveFormId === 'sf-crds-r' ||
            sf.solveFormId.startsWith('sf-dr-i0-f-i2') ||
            sf.solveFormId === 'sf-fp-f-from-r' ||
            sf.solveFormId === 'sf-fp-f' ||
            sf.solveFormId === 'sf-unc-ua' ||
            sf.solveFormId === 'sf-unc-uc';
          if (targetSlot.kindId === 'dimensionless') {
            if (!isFinalTarget && !allowDimInter) continue;
          }
          if (targetSlot.kindId === 'refractive_index' && !isFinalTarget && rev.formulaId !== 'formula-optics-fresnel-normal') {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-gaussian-effective-area' &&
            !/高斯|d_?86\.5|1\/e\^?2/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-safety-goggle-od-trans' &&
            !/OD|护目镜|防护镜|光密度|透过率|透射率/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-fp-finesse' &&
            !/精细度|F-P|标准具|谐振腔|纵模/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-optics-fresnel-normal' &&
            !/菲涅尔|正入射|界面反射|折射率/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            /平行差|分辨力|分辨率/.test(workingFacts.normalizedText) &&
            !/发散角|束散角|焦面光斑|BPP|M\^?2|M²|瑞利|艾里斑|衍射极限/i.test(workingFacts.normalizedText) &&
            (rev.formulaId === 'formula-laser-far-field-div' ||
              rev.formulaId === 'formula-laser-bpp' ||
              rev.formulaId === 'formula-laser-bpp-from-m2' ||
              rev.formulaId === 'formula-laser-m2-factor' ||
              rev.formulaId === 'formula-laser-airy-radius' ||
              rev.formulaId === 'formula-laser-diffraction-limit' ||
              rev.formulaId === 'formula-laser-rayleigh' ||
              rev.formulaId === 'formula-laser-solid-angle' ||
              rev.formulaId === 'equiv-gaussian-ideal-div' ||
              rev.formulaId === 'equiv-half-to-full-angle' ||
              rev.formulaId === 'equiv-full-to-half-angle')
          ) {
            continue;
          }
          if (rev.formulaId === 'formula-gjb-parallelism' && !/平行差|楔角|自准直|干涉条纹/.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-gjb-resolution' && !/分辨力|分辨率|分辨率板|平行光管/.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-gjb-waveplate-opd' && !/波片|相位延迟/.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-gjb-scattering-loss' && !/散射损耗|积分球|标准样品|标样|硫酸钡|BaSO/i.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-laser-capacitor-energy' && !/电容|储能|充电电压|μF|uF|mF|nF|pF/i.test(workingFacts.normalizedText)) continue;
          if (rev.formulaId === 'formula-laser-linear-power-density' && !/线功率密度|W\/cm(?![²2^])|线性外推/i.test(workingFacts.normalizedText)) continue;
          if (
            rev.formulaId === 'formula-laser-rayleigh' &&
            workingFacts.facts.some(
              (f) => !f.isTarget && !f.negated && f.kindCandidates.includes('m2_factor') && f.canonicalValue !== undefined && Math.abs(f.canonicalValue - 1) > 1e-6,
            )
          ) {
            continue;
          }
          // 若存在 M² 或 BPP 推导链路，禁用基于 M²=1 假设的理想 DOF，保证通过真实 M² 算出景深
          if (sf.solveFormId === 'sf-dof-ideal' && (hasFocalOrM2Cue && /BPP|M\^?2|M²/i.test(facts.normalizedText))) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-dof-focal-waist' &&
            !/焦深|\bDOF\b/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          // 刀口法公式仅在题干明确出现刀口/84%/16%特征时允许进入多步链，防止任意两直径被误算为刀口差
          if (
            rev.formulaId === 'formula-laser-knife-edge' &&
            !/刀口|84%|16%|x84|x16/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          // NOHD 与护目镜 OD 公式仅在题干出现相关安全语境时进入多步链
          if (
            rev.formulaId === 'formula-safety-nohd' &&
            !/NOHD|眼危害|危害距离|安全距离|MPE/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-od-goggles' &&
            !/OD|护目镜|防护镜|MPE/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          // 新增专项公式均施以严格语境门控，防止在无关题目中抢先吞吃厚度、波长、脉宽或功率制造污染事实
          if (
            rev.formulaId === 'formula-optics-wavefront-surface' &&
            !/波前|面形|表面误差|ΔW|Δh/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-safety-goggle-diameter-scale' &&
            !/缩比|缩放|吸收玻璃|塑料/.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-optics-grating-littrow' &&
            !/Littrow|利特罗|闪耀|光栅|刻线/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-optics-raman-shift' &&
            !/拉曼|斯托克斯/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            (rev.formulaId === 'formula-laser-threshold-gain' ||
              rev.formulaId === 'formula-laser-photon-lifetime') &&
            !/阈值增益|光子寿命|损耗系数|谐振腔|F-P|CRDS/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-lidt-pulse-scaling' &&
            !/脉宽定标|脉宽缩放|平方根.*定标|H_?2/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-autocorr-deconv' &&
            !/自相关|τ_?ac/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-tbp-bandwidth' &&
            !/时间带宽积|变换极限|TBP|光谱频率带宽|光谱带宽/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-laser-fluence' &&
            !isFinalTarget &&
            !/刀口|84%|16%|d86\.5|能量密度|损伤阈值|高反膜/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-optics-fp-fsr' &&
            !/自由光谱|F-P|标准具|谐振腔|\bFSR\b|\bFWHM\b|纵模/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            rev.formulaId === 'formula-optics-photon-energy' &&
            !/光子|eV|单光子/i.test(workingFacts.normalizedText)
          ) {
            continue;
          }
          if (
            /麻点|划痕|表面疵病/.test(workingFacts.normalizedText) &&
            !/光斑|束腰|高斯|平顶/.test(workingFacts.normalizedText) &&
            (rev.formulaId === 'formula-optics-spot-area' ||
              rev.formulaId === 'equiv-diam-to-radius' ||
              rev.formulaId === 'equiv-radius-to-diam')
          ) {
            continue;
          }

          let derivedRoleHint = targetSlot.objectRole;
          let derivedObjLabel = targetSlot.objectRole;
          if (rev.formulaId === 'formula-laser-far-field-div') {
            derivedRoleHint = targetSlot.objectRole ?? 'half_angle';
            derivedObjLabel = 'real';
          } else if (rev.formulaId === 'equiv-gaussian-ideal-div') {
            derivedRoleHint = 'ideal';
            derivedObjLabel = 'ideal';
          } else if (rev.formulaId === 'formula-laser-knife-edge' && /高斯/.test(workingFacts.normalizedText)) {
            derivedRoleHint = 'd865';
            derivedObjLabel = 'd865';
          } else if (rev.formulaId === 'formula-laser-autocorr-deconv') {
            derivedRoleHint = undefined;
            derivedObjLabel = undefined;
          } else if (
            targetSlot.displaySymbol === 'R' &&
            (rev.formulaId === 'formula-laser-crds-reflectivity' || rev.formulaId === 'formula-optics-double-reflection')
          ) {
            derivedRoleHint = 'reflect';
            derivedObjLabel = 'reflect';
          } else if (rev.formulaId === 'formula-optics-wavefront-surface' && targetSlot.kindId === 'distance') {
            if (/Maréchal|斯特列尔|S_R|RMS/i.test(workingFacts.normalizedText)) {
              derivedRoleHint = 'wavefront_rms';
              derivedObjLabel = 'wavefront_rms';
            }
          } else if (rev.formulaId === 'formula-laser-fluence' && targetSlot.kindId === 'fluence') {
            if (/脉宽定标|脉宽缩放|目标损伤阈值|H_?1|H_?2/i.test(workingFacts.normalizedText)) {
              derivedRoleHint = 'fluence_1';
              derivedObjLabel = 'fluence_1';
            }
          } else if (rev.formulaId === 'formula-circuit-power') {
            derivedRoleHint = /效率|转换|电光|光光/.test(workingFacts.normalizedText) ? 'in' : undefined;
            derivedObjLabel = derivedRoleHint;
          }

          const sig = factSignature(targetSlot.kindId, derivedRoleHint, derivedObjLabel);
          // 防止通过逆公式反算题干中已明确给出的原始已知参数（如已知 d₀ 和 z_R 后反推已知的 d₀ 盖掉目标 d(z)）
          if (existingPromptSignatures.has(sig) && targetSlot.objectRole) {
            continue;
          }
          // 若非终点目标且该特征事实已存在，跳过以避免无效派生
          if (!isFinalTarget && existingSignatures.has(sig)) {
            continue;
          }

          // 仅调用只包含当前 sf 的精简候选视图，确保不误走其他方向
          const singleFormRev: FormulaRevision = { ...rev, solveForms: [sf] };
          const cand = makeSyntheticCandidate(singleFormRev, sf.solveFormId);
          const sr = this.solver.solve(cand, singleFormRev, workingFacts, {
            ...overrides,
            targetKindId: targetSlot.kindId,
          });

          if (sr.status !== SOLVE_STATUS.COMPUTABLE || !sr.numericResult) {
            continue;
          }

          const inputFactIds = sr.bindings
            .map((b) => b.sourceFactId)
            .filter((id): id is string => typeof id === 'string');

          // 阻止同量种+同角色往返回环（例如 E_p -> P_avg -> E_p、P_avg -> E -> P、θ -> Ω -> θ）
          const hasRoundTripCycle = (() => {
            const seenIds = new Set<string>();
            const queue = [...inputFactIds];
            const factById = new Map(workingFacts.facts.map((f) => [f.factId, f]));
            while (queue.length > 0) {
              const fid = queue.shift()!;
              if (seenIds.has(fid)) continue;
              seenIds.add(fid);
              const ancStep = stepByProducedFactId.get(fid);
              if (ancStep) {
                const ancFact = factById.get(fid);
                const isExplicitFluenceScaling =
                  rev.formulaId === 'formula-safety-pulse-goggles' ||
                  rev.formulaId === 'formula-laser-lidt-pulse-scaling';
                if (
                  ancStep.producedKindId === targetSlot.kindId &&
                  (ancFact?.roleHint ?? '') === (derivedRoleHint ?? '') &&
                  !isExplicitFluenceScaling
                ) {
                  return true;
                }
                for (const pId of ancStep.inputFactIds) queue.push(pId);
              } else {
                const pf = factById.get(fid);
                if (
                  pf &&
                  !pf.isTarget &&
                  pf.kindCandidates.includes(targetSlot.kindId) &&
                  (pf.roleHint ?? '') === (derivedRoleHint ?? '')
                ) {
                  return true;
                }
              }
            }
            return false;
          })();
          if (hasRoundTripCycle) {
            continue;
          }

          executedForms.add(formKey);

          // 计算步骤深度（1 + 所有输入事实的最大祖先深度）
          const maxParentDepth = inputFactIds.reduce(
            (maxD, fid) => Math.max(maxD, depthByFactId.get(fid) ?? 0),
            0,
          );
          const stepDepth = maxParentDepth + 1;

          const producedFactId = `chain-fact-r${round}-${stepByProducedFactId.size + 1}`;
          const stepRecord: ChainStepRecord = {
            stepIndex: stepDepth,
            formulaId: rev.formulaId,
            revisionId: rev.revisionId,
            solveFormId: sf.solveFormId,
            title: rev.title,
            displayTex: sr.selectedExpression ? '' : rev.displayTex,
            displayText: sr.selectedExpression ?? rev.displayText,
            producedKindId: targetSlot.kindId,
            producedSymbol: targetSlot.displaySymbol,
            producedValue: sr.numericResult.rawValue,
            producedFormatted: sr.numericResult.formattedValue,
            producedUnit: sr.numericResult.unitSymbol,
            inputFactIds,
            producedFactId,
            steps: sr.steps,
          };

          stepByProducedFactId.set(producedFactId, stepRecord);
          depthByFactId.set(producedFactId, stepDepth);

          const allowCompanionSingleStep =
            stepDepth === 1 &&
            alreadySolvedFormIds !== undefined &&
            !alreadySolvedFormIds.has(sf.solveFormId) &&
            (!alreadySolvedTargets.has(targetSlot.kindId) ||
              ((targetAskCounts.get(targetSlot.kindId) ?? 0) > 1 &&
                ((sf.solveFormId === 'sf-pp-peak' && /峰值功率|P_?peak|P_?p\b/i.test(facts.normalizedText)) ||
                  (sf.solveFormId === 'sf-pp-avg' && /平均功率|P_?avg/i.test(facts.normalizedText)))));

          if (isFinalTarget && (stepDepth >= 2 || allowCompanionSingleStep)) {
            const list = targetCandidates.get(targetSlot.kindId) ?? [];
            list.push(stepRecord);
            targetCandidates.set(targetSlot.kindId, list);
          }

          const canFeedForward =
            isAllowedIntermediate && (targetSlot.kindId !== 'dimensionless' || allowDimInter);
          if (canFeedForward && !existingSignatures.has(sig) && round < MAX_CHAIN_DEPTH) {
            existingSignatures.add(sig);
            newlyAddedFacts.push({
              factId: producedFactId,
              span: {
                start: 0,
                end: 0,
                rawText: `${rev.title}推导得 ${targetSlot.displaySymbol} = ${sr.numericResult.formattedValue} ${sr.numericResult.unitSymbol}`,
              },
              kindCandidates: [targetSlot.kindId],
              roleHint: derivedRoleHint,
              objectLabel: derivedObjLabel,
              numericValue: sr.numericResult.rawValue,
              rawUnit: sr.numericResult.unitSymbol,
              canonicalValue: sr.numericResult.rawValue,
              canonicalUnitId: sr.numericResult.unitId,
              state: 'resolved',
              source: FACT_SOURCE.RULE_INFERRED,
            });
          }
        }
      }

      if (newlyAddedFacts.length === 0) {
        break;
      }
      workingFacts.facts.push(...newlyAddedFacts);
    }

    // 为每个待解目标回溯最小依赖链并评分选优
    const results: MultiStepChainResult[] = [];
    const revById = new Map(this.allRevisions.map((r) => [r.revisionId, r]));

    for (const targetKindId of pendingTargets) {
      const finals = targetCandidates.get(targetKindId);
      if (!finals || finals.length === 0) continue;

      // 按 (formulaId + producedSymbol) 分组，支持同 kindId 多个不同物理子目标并存（如 FSR 与 FWHM、P_avg 与 P_peak）
      const groups = new Map<string, ChainStepRecord[]>();
      for (const st of finals) {
        const gKey =
          (targetAskCounts.get(targetKindId) ?? 0) > 1
            ? `${st.formulaId}::${st.producedSymbol}`
            : targetKindId;
        const arr = groups.get(gKey) ?? [];
        arr.push(st);
        groups.set(gKey, arr);
      }

      for (const groupFinals of groups.values()) {
        const ranked = groupFinals
          .map((finalStep) => {
            const chain = this.collectTopologicalChain(finalStep, stepByProducedFactId);
            const finalRev = revById.get(finalStep.revisionId);
            const conceptHits = finalRev
              ? finalRev.keywords.filter(
                  (kw) =>
                    !/^[a-zA-Z]$/.test(kw) &&
                    (facts.normalizedText.includes(kw) || facts.conceptTerms.includes(kw)),
                ).length
              : 0;
            const m2Boost =
              (finalStep.formulaId === 'formula-laser-rayleigh-m2' && finalStep.solveFormId !== 'sf-rm2-to-m2') ||
              finalStep.solveFormId === 'sf-dof-m2'
                ? 12
                : 0;
            const nohdBoost =
              finalStep.formulaId === 'formula-safety-nohd' && /NOHD|眼危害|危害距离|安全距离/i.test(facts.normalizedText)
                ? 30
                : 0;
            const gaussPropBoost =
              finalStep.formulaId === 'formula-laser-gaussian-prop' && /d\(z\)|演化/.test(facts.normalizedText)
                ? 30
                : 0;
            const odBoost =
              finalStep.formulaId === 'formula-laser-od-goggles' && /OD|护目镜/i.test(facts.normalizedText)
                ? 35
                : 0;
            const fpBoost =
              finalStep.formulaId === 'formula-laser-fp-finesse' && /精细度/.test(facts.normalizedText)
                ? 20
                : 0;
            const sech2Boost =
              finalStep.solveFormId.includes('sech2') && /sech2|sech²|双曲正割/i.test(facts.normalizedText)
                ? 25
                : 0;
            const plasticBoost =
              finalStep.solveFormId.includes('plastic') && /塑料|聚碳酸酯/i.test(facts.normalizedText)
                ? 25
                : 0;
            const betaBoost =
              finalStep.formulaId === 'formula-laser-beta-factor' && /β|倍率因子/.test(facts.normalizedText)
                ? 20
                : 0;
            const peakBoost =
              finalStep.solveFormId === 'sf-pp-peak' && /峰值功率|P_?peak|P_?pk/i.test(facts.normalizedText)
                ? 35
                : finalStep.solveFormId === 'sf-pp-avg' &&
                    facts.facts.some((f) => !f.isTarget && f.kindCandidates.includes('power') && f.roleHint !== 'peak' && f.roleHint !== 'in') &&
                    !/平均功率\s*(?:P_?avg)?\s*(?:及|和|、)?[^，。]{0,4}$|求.*平均功率|计算.*平均功率/.test(facts.normalizedText)
                  ? -30
                  : 0;
            const kFactorBoost =
              (finalStep.formulaId === 'formula-laser-bpp-from-m2' || finalStep.solveFormId.includes('-k')) &&
              /传输因子/.test(facts.normalizedText)
                ? 20
                : 0;
            return {
              finalStep,
              chain,
              conceptHits:
                conceptHits + m2Boost + nohdBoost + gaussPropBoost + odBoost + fpBoost + sech2Boost + plasticBoost + betaBoost + peakBoost + kFactorBoost,
            };
          })
          .sort((a, b) => {
            if (a.conceptHits !== b.conceptHits) return b.conceptHits - a.conceptHits;
            if (a.chain.length !== b.chain.length) return a.chain.length - b.chain.length;
            return a.finalStep.formulaId.localeCompare(b.finalStep.formulaId);
          });

        const best = ranked[0]!;
        const orderedChain = best.chain.map((st, idx) => ({
          ...st,
          stepIndex: idx + 1,
        }));
        const last = orderedChain[orderedChain.length - 1]!;

        const combinedSteps: string[] = [];
        orderedChain.forEach((st, idx) => {
          const isLast = idx === orderedChain.length - 1;
          const roleTag = isLast ? '【求解最终目标】' : '【推导中间物理量】';
          combinedSteps.push(`▶ 第 ${idx + 1} 步 ${roleTag} ${st.title}（${st.displayText}）`);
          for (const sub of st.steps) {
            combinedSteps.push(`   ${sub}`);
          }
        });

        results.push({
          targetKindId,
          targetSymbol: last.producedSymbol,
          targetUnitSymbol: last.producedUnit,
          totalSteps: orderedChain.length,
          stepChain: orderedChain,
          finalAnswer: {
            rawValue: last.producedValue,
            formattedValue: last.producedFormatted,
            significantDigits: 4,
            unitId: last.producedUnit,
            unitSymbol: last.producedUnit,
          },
          combinedSteps,
          flowSummary: orderedChain.map((s) => `${s.title} (${s.producedSymbol})`).join(' → '),
        });
      }
    }

    return results;
  }

  private collectTopologicalChain(
    finalStep: ChainStepRecord,
    stepMap: ReadonlyMap<string, ChainStepRecord>,
  ): ChainStepRecord[] {
    const visited = new Set<string>();
    const ordered: ChainStepRecord[] = [];

    const dfs = (step: ChainStepRecord): void => {
      if (visited.has(step.producedFactId)) return;
      visited.add(step.producedFactId);
      for (const inId of step.inputFactIds) {
        const parent = stepMap.get(inId);
        if (parent) {
          dfs(parent);
        }
      }
      ordered.push(step);
    };

    dfs(finalStep);
    return ordered;
  }
}
