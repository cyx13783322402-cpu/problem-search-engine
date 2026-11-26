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
  'irradiance',
  'speed',
  'frequency',
  'wavelength',
  'energy',
  'distance',
  'force',
  'voltage',
  'current',
  'resistance',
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

  /** 对题干尚未通过单步解决的目标量，运行受限深度的自动链式推导 */
  solveChains(
    facts: QueryFacts,
    alreadySolvedTargets: ReadonlySet<string>,
    overrides?: UserOverrides,
  ): MultiStepChainResult[] {
    const pendingTargets = facts.targetKindIds.filter((t) => !alreadySolvedTargets.has(t));
    if (pendingTargets.length === 0) {
      return [];
    }

    const pendingTargetSet = new Set(pendingTargets);
    const workingFacts: QueryFacts = {
      ...facts,
      facts: [...facts.facts],
    };

    const existingSignatures = new Set<string>();
    for (const f of workingFacts.facts) {
      if (!f.isTarget && !f.negated && f.numericValue !== undefined) {
        for (const k of f.kindCandidates) {
          existingSignatures.add(factSignature(k, f.roleHint, f.objectLabel));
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

          const targetSlot = rev.slots.find((s) => s.slotId === sf.targetSlotId);
          if (!targetSlot) continue;

          const isFinalTarget = pendingTargetSet.has(targetSlot.kindId);
          const isAllowedIntermediate = ALLOWED_INTERMEDIATE_KINDS.has(targetSlot.kindId);
          if (!isFinalTarget && !isAllowedIntermediate) continue;

          // 决定衍生角色标签；衍射极限圆孔估算不作为通用中间量抢占理想高斯发散角
          if (rev.formulaId === 'formula-laser-diffraction-limit' && !isFinalTarget) {
            continue;
          }

          let derivedRoleHint = targetSlot.objectRole;
          let derivedObjLabel = targetSlot.objectRole;
          if (rev.formulaId === 'formula-laser-far-field-div') {
            derivedRoleHint = 'half_angle';
            derivedObjLabel = 'real';
          } else if (rev.formulaId === 'equiv-gaussian-ideal-div') {
            derivedRoleHint = 'ideal';
            derivedObjLabel = 'ideal';
          }

          const sig = factSignature(targetSlot.kindId, derivedRoleHint, derivedObjLabel);
          // 若非终点目标且该特征事实已存在，跳过以避免无效派生
          if (!isFinalTarget && existingSignatures.has(sig)) {
            continue;
          }

          // 仅调用只包含当前 sf 的精简候选视图，确保不误走其他方向
          const singleFormRev: FormulaRevision = { ...rev, solveForms: [sf] };
          const cand = makeSyntheticCandidate(singleFormRev, sf.solveFormId);
          const sr = this.solver.solve(cand, singleFormRev, workingFacts, overrides);

          if (sr.status !== SOLVE_STATUS.COMPUTABLE || !sr.numericResult) {
            continue;
          }

          executedForms.add(formKey);
          const inputFactIds = sr.bindings
            .map((b) => b.sourceFactId)
            .filter((id): id is string => typeof id === 'string');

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
            displayTex: rev.displayTex,
            displayText: rev.displayText,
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

          if (isFinalTarget && stepDepth >= 2) {
            const list = targetCandidates.get(targetSlot.kindId) ?? [];
            list.push(stepRecord);
            targetCandidates.set(targetSlot.kindId, list);
          }

          if (isAllowedIntermediate && !existingSignatures.has(sig) && round < MAX_CHAIN_DEPTH) {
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

      const ranked = finals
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
          return { finalStep, chain, conceptHits };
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
