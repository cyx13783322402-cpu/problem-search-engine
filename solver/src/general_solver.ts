/**
 * 通用物理公式绑定、条件判定与可解释求值引擎（实现 FormulaSolver 契约）。
 * 同时提供编辑期/发布前的公式修订完整回归校验函数 validateFormulaRevision。
 */
import type {
  Candidate,
  ConversionStep,
  FormulaSolver,
  MissingPathOption,
  MissingRequirement,
  QueryFact,
  QueryFacts,
  SolveResult,
  UserOverrides,
  VariableBinding,
} from '../../contracts/src/interfaces.ts';
import { FACT_SOURCE, SOLVE_STATUS } from '../../contracts/src/interfaces.ts';
import type {
  Condition,
  ConditionTruthState,
  FormulaPack,
  FormulaRevision,
  PhysicalConstant,
  QuantityKind,
  Slot,
  SolveForm,
  ValueDomain,
} from '../../contracts/src/models.ts';
import { CONDITION_TRUTH_STATE, EXAMPLE_KIND } from '../../contracts/src/models.ts';
import {
  evaluateRestrictedExpression,
  formatSignificant,
  parseRestrictedAst,
  type BoundQuantityValue,
} from './evaluator.ts';
import { UnitRegistry, dimensionEquals } from './units.ts';

export interface RevisionValidationIssue {
  level: 'error' | 'warning';
  message: string;
}

export interface RevisionValidationResult {
  valid: boolean;
  issues: RevisionValidationIssue[];
  exampleResults: Array<{
    exampleId: string;
    passed: boolean;
    actualValue: number | null;
    expectedValue?: number;
    message: string;
  }>;
}

function checkValueDomain(val: number, domain: ValueDomain, label: string): string | null {
  if (domain.nonzero && val === 0) {
    return `${label} 不能为 0`;
  }
  if (domain.min !== undefined) {
    if (domain.minInclusive ? val < domain.min : val <= domain.min) {
      return `${label} 须${domain.minInclusive ? ' ≥ ' : ' > '}${domain.min}，当前值 ${val}`;
    }
  }
  if (domain.max !== undefined) {
    if (domain.maxInclusive ? val > domain.max : val >= domain.max) {
      return `${label} 须${domain.maxInclusive ? ' ≤ ' : ' < '}${domain.max}，当前值 ${val}`;
    }
  }
  return null;
}

export class GeneralFormulaSolver implements FormulaSolver {
  private readonly unitRegistry: UnitRegistry;
  private readonly kindsById: Map<string, QuantityKind>;
  private readonly constantsById: Map<string, PhysicalConstant>;

  constructor(pack: Pick<FormulaPack, 'units' | 'quantityKinds' | 'constants'>) {
    this.unitRegistry = new UnitRegistry(pack.units);
    this.kindsById = new Map(pack.quantityKinds.map((k) => [k.kindId, k]));
    this.constantsById = new Map(pack.constants.map((c) => [c.constantId, c]));
  }

  /** 将用户更正或题干事实匹配到指定 Slot，并检测角色歧义 */
  private bindSlotFacts(
    slot: Slot,
    facts: QueryFacts,
    overrides?: UserOverrides,
  ): {
    status: 'bound' | 'missing' | 'ambiguous' | 'unit_unknown' | 'domain_error';
    fact?: QueryFact;
    binding?: VariableBinding;
    conversion?: ConversionStep;
    errorMessage?: string;
    choices?: Array<{ value: string; label: string }>;
  } {
    // 1. 优先检查用户手工补充的槽位已知值
    const extraVal = overrides?.extraKnownValues?.[slot.slotId];
    if (extraVal !== undefined && Number.isFinite(extraVal.value)) {
      const conv = this.unitRegistry.convertToCanonical(extraVal.value, extraVal.unitId);
      if (!conv.ok) {
        return { status: 'unit_unknown', errorMessage: conv.reason };
      }
      const targetKind = this.kindsById.get(slot.kindId);
      if (targetKind && !dimensionEquals(conv.dimension, targetKind.dimension)) {
        return {
          status: 'domain_error',
          errorMessage: `${slot.displaySymbol} (${slot.definition}) 输入单位“${extraVal.unitId}”量纲不匹配`,
        };
      }
      const domErr = checkValueDomain(conv.canonicalValue, slot.domain, slot.displaySymbol);
      if (domErr) {
        return { status: 'domain_error', errorMessage: domErr };
      }
      return {
        status: 'bound',
        binding: {
          slotId: slot.slotId,
          localVarId: slot.localVarId,
          displaySymbol: slot.displaySymbol,
          kindId: slot.kindId,
          rawText: `${extraVal.value} ${conv.originalUnitSymbol}`,
          rawValue: extraVal.value,
          rawUnit: conv.originalUnitSymbol,
          canonicalValue: conv.canonicalValue,
          canonicalUnitId: conv.canonicalUnitId,
          source: FACT_SOURCE.USER_CONFIRMED,
        },
        conversion:
          conv.originalUnitSymbol === slot.canonicalUnitId
            ? undefined
            : {
                symbol: slot.displaySymbol,
                fromValue: extraVal.value,
                fromUnit: conv.originalUnitSymbol,
                toValue: conv.canonicalValue,
                toUnit: conv.canonicalUnitId,
                note: `将 ${conv.originalUnitSymbol} 换算为 ${conv.canonicalUnitId}`,
              },
      };
    }

    // 2. 检查显式槽位绑定覆写 slotBindings[slotId] = factId
    const explicitFactId = overrides?.slotBindings?.[slot.slotId];
    const numericFacts = facts.facts.filter(
      (f) =>
        !f.isTarget &&
        !f.negated &&
        f.numericValue !== undefined &&
        f.kindCandidates.includes(slot.kindId),
    );

    let matchedFact: QueryFact | undefined;
    if (explicitFactId) {
      matchedFact = numericFacts.find((f) => f.factId === explicitFactId);
    } else {
      // 按角色、对象标签、参考介质优先过滤
      let candidates = numericFacts;
      if (slot.objectRole === 'full_angle') {
        candidates = candidates.filter((f) => f.roleHint === 'full_angle');
      } else if (slot.objectRole === 'half_angle') {
        const strictHalf = candidates.filter((f) => f.roleHint === 'half_angle');
        if (strictHalf.length > 0) {
          candidates = strictHalf;
        } else {
          // 未注明半角/全角时允许默认按半角匹配，但严格拒绝明确标注为 full_angle 或 ideal 的量
          candidates = candidates.filter(
            (f) => f.roleHint !== 'full_angle' && f.roleHint !== 'ideal',
          );
        }
      } else if (slot.objectRole) {
        const byRole = candidates.filter(
          (f) => f.objectLabel === slot.objectRole || f.roleHint === slot.objectRole,
        );
        if (byRole.length > 0) {
          candidates = byRole;
        } else if (
          candidates.some(
            (f) =>
              (f.objectLabel !== undefined && f.objectLabel !== slot.objectRole) ||
              (f.roleHint !== undefined && f.roleHint !== slot.objectRole),
          )
        ) {
          // 存在明确的另一角色事实但当前角色缺失 -> 不得串绑！
          candidates = candidates.filter(
            (f) => f.objectLabel === undefined && f.roleHint === undefined,
          );
        }
      }
      if (candidates.length > 1) {
        const exactResolved = candidates.filter((f) => f.kindCandidates.length === 1 && f.state === 'resolved');
        if (exactResolved.length === 1) {
          candidates = exactResolved;
        }
      }
      if (candidates.length > 1) {
        return {
          status: 'ambiguous',
          errorMessage: `物理量 ${slot.displaySymbol} (${slot.definition}) 在题干中存在多个候选数值，请确认对应关系`,
          choices: candidates.map((f) => ({
            value: f.factId,
            label: `${f.objectLabel ? `[${f.objectLabel}] ` : ''}${f.span?.rawText ?? `${f.numericValue} ${f.rawUnit ?? ''}`}`,
          })),
        };
      }
      matchedFact = candidates[0];
    }

    if (!matchedFact) {
      return { status: 'missing' };
    }

    if (matchedFact.state === 'unit_unknown') {
      return {
        status: 'unit_unknown',
        errorMessage: `无法识别物理量“${matchedFact.span?.rawText ?? slot.displaySymbol}”的单位“${matchedFact.rawUnit ?? ''}”，禁止默猜 SI`,
      };
    }

    const unitToken = overrides?.unitOverrides?.[matchedFact.factId] ?? matchedFact.rawUnit ?? slot.canonicalUnitId;
    const conv = this.unitRegistry.convertToCanonical(matchedFact.numericValue!, unitToken);
    if (!conv.ok) {
      return { status: 'unit_unknown', errorMessage: conv.reason };
    }

    const targetKind = this.kindsById.get(slot.kindId);
    if (targetKind && !dimensionEquals(conv.dimension, targetKind.dimension)) {
      return {
        status: 'domain_error',
        errorMessage: `${slot.displaySymbol} 绑定值“${matchedFact.numericValue} ${unitToken}”量纲与 ${targetKind.zhName} 不符`,
      };
    }

    const domErr = checkValueDomain(conv.canonicalValue, slot.domain, slot.displaySymbol);
    if (domErr) {
      return { status: 'domain_error', errorMessage: domErr };
    }

    const effectiveMedium =
      overrides?.mediumOverrides?.[matchedFact.factId] ?? matchedFact.referenceMedium;

    const boundFact: QueryFact = {
      ...matchedFact,
      referenceMedium: effectiveMedium,
      canonicalValue: conv.canonicalValue,
      canonicalUnitId: conv.canonicalUnitId,
    };

    return {
      status: 'bound',
      fact: boundFact,
      binding: {
        slotId: slot.slotId,
        localVarId: slot.localVarId,
        displaySymbol: slot.displaySymbol,
        kindId: slot.kindId,
        sourceFactId: matchedFact.factId,
        rawText: matchedFact.span?.rawText ?? `${matchedFact.numericValue} ${conv.originalUnitSymbol}`,
        rawValue: matchedFact.numericValue!,
        rawUnit: conv.originalUnitSymbol,
        canonicalValue: conv.canonicalValue,
        canonicalUnitId: conv.canonicalUnitId,
        source: matchedFact.source,
      },
      conversion:
        conv.originalUnitSymbol === slot.canonicalUnitId
          ? undefined
          : {
              symbol: slot.displaySymbol,
              fromValue: matchedFact.numericValue!,
              fromUnit: conv.originalUnitSymbol,
              toValue: conv.canonicalValue,
              toUnit: conv.canonicalUnitId,
              note: `将 ${conv.originalUnitSymbol} 换算为 ${conv.canonicalUnitId}`,
            },
    };
  }

  /** 评估单条公式条件的三态（成立 / 未知 / 冲突） */
  private evaluateCondition(
    cond: Condition,
    boundFactsBySlot: ReadonlyMap<string, QueryFact>,
    boundValuesBySlot: ReadonlyMap<string, number>,
    overrides?: UserOverrides,
  ): ConditionTruthState {
    const manual = overrides?.conditionStates?.[cond.conditionId];
    if (manual) {
      return manual;
    }

    const pred = cond.predicate;
    if (pred.type === 'slot_medium_equals') {
      const mediumFromOverride = overrides?.mediumOverrides?.[pred.targetSlotId];
      const fact = boundFactsBySlot.get(pred.targetSlotId);
      const actualMedium = mediumFromOverride ?? fact?.referenceMedium;
      if (!actualMedium || actualMedium === 'unknown') {
        return CONDITION_TRUTH_STATE.UNKNOWN;
      }
      return actualMedium === pred.expectedMedium
        ? CONDITION_TRUTH_STATE.SATISFIED
        : CONDITION_TRUTH_STATE.CONFLICTED;
    }

    if (pred.type === 'slot_gt' || pred.type === 'slot_gte' || pred.type === 'slot_nonzero') {
      const val = boundValuesBySlot.get(pred.targetSlotId);
      if (val === undefined) {
        return CONDITION_TRUTH_STATE.UNKNOWN;
      }
      if (pred.type === 'slot_gt') {
        return val > pred.threshold ? CONDITION_TRUTH_STATE.SATISFIED : CONDITION_TRUTH_STATE.CONFLICTED;
      }
      if (pred.type === 'slot_gte') {
        return val >= pred.threshold ? CONDITION_TRUTH_STATE.SATISFIED : CONDITION_TRUTH_STATE.CONFLICTED;
      }
      return val !== 0 ? CONDITION_TRUTH_STATE.SATISFIED : CONDITION_TRUTH_STATE.CONFLICTED;
    }

    return CONDITION_TRUTH_STATE.UNKNOWN;
  }

  solve(
    candidate: Candidate,
    revision: FormulaRevision,
    facts: QueryFacts,
    overrides?: UserOverrides,
  ): SolveResult {
    const slotById = new Map(revision.slots.map((s) => [s.slotId, s]));

    // 1. 仅查阅条目绝对不出数值
    if (revision.readOnlyReference || revision.solveForms.length === 0) {
      return {
        status: SOLVE_STATUS.READ_ONLY,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: null,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: [],
        conversions: [],
        missingPaths: [],
        conflictReasons: [],
        domainErrors: [],
        steps: [],
        notes: revision.notes,
        numericResult: null,
      };
    }

    // 2. 确定优先级排序后的求解方向（只针对实际用到的 inputSlotIds 做歧义与定义域校验，避免未使用的冗余槽位阻断有效方向）
    const targetKindOverride = overrides?.targetKindId ?? facts.targetKindIds[0];
    const reviewedForms = revision.solveForms.filter((sf) => sf.reviewed);
    const orderedForms = [...reviewedForms].sort((a, b) => {
      const aTarget = slotById.get(a.targetSlotId)?.kindId === targetKindOverride ? 1 : 0;
      const bTarget = slotById.get(b.targetSlotId)?.kindId === targetKindOverride ? 1 : 0;
      if (aTarget !== bTarget) return bTarget - aTarget;
      const aBest = a.solveFormId === candidate.bestSolveFormId ? 1 : 0;
      const bBest = b.solveFormId === candidate.bestSolveFormId ? 1 : 0;
      return bBest - aBest;
    });

    const allBindings = new Map<string, VariableBinding>();
    const allConversions = new Map<string, ConversionStep>();
    const boundFactsBySlot = new Map<string, QueryFact>();
    const boundValuesBySlot = new Map<string, number>();
    const perSlotResult = new Map<string, ReturnType<GeneralFormulaSolver['bindSlotFacts']>>();

    const relevantSlotIds = new Set<string>();
    for (const sf of orderedForms) {
      for (const id of sf.inputSlotIds) relevantSlotIds.add(id);
    }
    for (const cond of revision.conditions) {
      if (cond.targetSlotId) relevantSlotIds.add(cond.targetSlotId);
    }

    for (const slotId of relevantSlotIds) {
      const slot = slotById.get(slotId);
      if (!slot) continue;
      const res = this.bindSlotFacts(slot, facts, overrides);
      perSlotResult.set(slotId, res);
      if (res.status === 'bound' && res.binding) {
        allBindings.set(slot.slotId, res.binding);
        if (res.conversion) allConversions.set(slot.slotId, res.conversion);
        if (res.fact) boundFactsBySlot.set(slot.slotId, res.fact);
        if (res.binding.canonicalValue !== null) {
          boundValuesBySlot.set(slot.slotId, res.binding.canonicalValue);
        }
      }
    }

    // 3. 检查适用条件三态
    const conflictReasons: string[] = [];
    const unknownConditions: Condition[] = [];

    for (const cond of revision.conditions) {
      const state = this.evaluateCondition(cond, boundFactsBySlot, boundValuesBySlot, overrides);
      if (state === CONDITION_TRUTH_STATE.CONFLICTED && cond.required) {
        conflictReasons.push(cond.conflictText);
      } else if (state === CONDITION_TRUTH_STATE.UNKNOWN && cond.required) {
        unknownConditions.push(cond);
      }
    }

    if (conflictReasons.length > 0) {
      return {
        status: SOLVE_STATUS.CONDITION_CONFLICT,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: candidate.bestSolveFormId,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: Array.from(allBindings.values()),
        conversions: Array.from(allConversions.values()),
        missingPaths: [],
        conflictReasons,
        domainErrors: [],
        steps: [],
        notes: conflictReasons.join('；'),
        numericResult: null,
      };
    }

    const missingConditionReqs: MissingRequirement[] = unknownConditions.map((cond) => ({
      type: 'condition',
      conditionId: cond.conditionId,
      label: '适用条件确认',
      promptText: cond.promptText,
      choices:
        cond.predicate.type === 'slot_medium_equals'
          ? [
              { value: 'vacuum', label: '真空波长' },
              { value: 'medium', label: '介质中测得的波长' },
            ]
          : [
              { value: 'satisfied', label: '确认满足' },
              { value: 'conflicted', label: '不满足' },
            ],
    }));

    const missingPaths: MissingPathOption[] = [];
    const formDomainErrors: string[] = [];
    const formAmbiguousReqs: MissingRequirement[] = [];

    for (const sf of orderedForms) {
      const targetSlot = slotById.get(sf.targetSlotId);
      if (!targetSlot) continue;

      let hasBlockingError = false;
      const missingInputs: MissingRequirement[] = [];
      const usedFactIds = new Set<string>();

      for (const inSlotId of sf.inputSlotIds) {
        const slot = slotById.get(inSlotId);
        let res = perSlotResult.get(inSlotId);
        // 禁止同一题干 factId 在同一求解方向内被多个不同输入槽位重复消费
        if (res?.status === 'bound' && res.fact) {
          if (usedFactIds.has(res.fact.factId)) {
            res = { status: 'missing' };
          } else {
            usedFactIds.add(res.fact.factId);
          }
        }
        if (!res || res.status === 'missing') {
          missingInputs.push({
            type: 'quantity',
            slotId: inSlotId,
            symbol: slot?.displaySymbol ?? inSlotId,
            label: slot?.definition ?? inSlotId,
            promptText: `补充 ${slot?.definition ?? inSlotId} (${slot?.displaySymbol ?? inSlotId}，单位如 ${slot?.canonicalUnitId ?? ''})`,
          });
        } else if (res.status === 'unit_unknown' || res.status === 'domain_error') {
          hasBlockingError = true;
          if (res.errorMessage) formDomainErrors.push(res.errorMessage);
        } else if (res.status === 'ambiguous') {
          hasBlockingError = true;
          formAmbiguousReqs.push({
            type: 'ambiguous_slot',
            slotId: inSlotId,
            symbol: slot?.displaySymbol ?? inSlotId,
            label: slot?.definition ?? inSlotId,
            promptText: res.errorMessage ?? `请确认 ${slot?.displaySymbol ?? inSlotId} 的取值`,
            choices: res.choices,
          });
        }
      }

      if (!hasBlockingError && missingInputs.length === 0 && missingConditionReqs.length === 0) {
        return this.executeSolveForm(
          revision,
          sf,
          targetSlot,
          slotById,
          allBindings,
          allConversions,
        );
      }

      if (!hasBlockingError) {
        missingPaths.push({
          solveFormId: sf.solveFormId,
          title: sf.title,
          displayTex: revision.displayTex,
          displayText: revision.displayText,
          requirements: [...missingConditionReqs, ...missingInputs],
        });
      }
    }

    if (formDomainErrors.length > 0 && missingPaths.length === 0) {
      return {
        status: SOLVE_STATUS.OUT_OF_DOMAIN,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: candidate.bestSolveFormId,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: Array.from(allBindings.values()),
        conversions: Array.from(allConversions.values()),
        missingPaths: [],
        conflictReasons: [],
        domainErrors: formDomainErrors,
        steps: [],
        notes: formDomainErrors.join('；'),
        numericResult: null,
      };
    }

    if (formAmbiguousReqs.length > 0 && missingPaths.length === 0) {
      return {
        status: SOLVE_STATUS.AMBIGUOUS_VARIABLE,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: candidate.bestSolveFormId,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: Array.from(allBindings.values()),
        conversions: Array.from(allConversions.values()),
        missingPaths: [
          {
            solveFormId: candidate.bestSolveFormId ?? revision.solveForms[0]!.solveFormId,
            title: '请消解多物体/同量种变量歧义',
            displayTex: revision.displayTex,
            displayText: revision.displayText,
            requirements: formAmbiguousReqs,
          },
        ],
        conflictReasons: [],
        domainErrors: [],
        steps: [],
        notes: '题干中存在多个同量种物理量数值，请先指明各物体对应槽位。',
        numericResult: null,
      };
    }

    const hasOnlyMissingConditions =
      missingConditionReqs.length > 0 &&
      missingPaths.some((p) => p.requirements.every((r) => r.type === 'condition'));

    return {
      status: hasOnlyMissingConditions
        ? SOLVE_STATUS.MISSING_CONDITION
        : SOLVE_STATUS.MISSING_QUANTITY,
      formulaId: revision.formulaId,
      revisionId: revision.revisionId,
      solveFormId: null,
      targetSymbol: slotById.get(orderedForms[0]?.targetSlotId ?? '')?.displaySymbol ?? null,
      targetUnitSymbol: slotById.get(orderedForms[0]?.targetSlotId ?? '')?.canonicalUnitId ?? null,
      bindings: Array.from(allBindings.values()),
      conversions: Array.from(allConversions.values()),
      missingPaths,
      conflictReasons: [],
      domainErrors: [],
      steps: [],
      notes: hasOnlyMissingConditions
        ? '请先确认适用条件后再进行数值求解。'
        : '存在未补全的输入物理量，请按以下任一路径补充后计算。',
      numericResult: null,
    };
  }

  private executeSolveForm(
    revision: FormulaRevision,
    sf: SolveForm,
    targetSlot: Slot,
    slotById: Map<string, Slot>,
    allBindings: Map<string, VariableBinding>,
    allConversions: Map<string, ConversionStep>,
  ): SolveResult {
    const env = new Map<string, BoundQuantityValue>();
    const usedBindings: VariableBinding[] = [];
    const usedConversions: ConversionStep[] = [];

    for (const inSlotId of sf.inputSlotIds) {
      const slot = slotById.get(inSlotId)!;
      const binding = allBindings.get(inSlotId)!;
      const kind = this.kindsById.get(slot.kindId);
      if (!kind || binding.canonicalValue === null) {
        return {
          status: SOLVE_STATUS.INVALID_EXPRESSION,
          formulaId: revision.formulaId,
          revisionId: revision.revisionId,
          solveFormId: sf.solveFormId,
          targetSymbol: targetSlot.displaySymbol,
          targetUnitSymbol: targetSlot.canonicalUnitId,
          bindings: usedBindings,
          conversions: usedConversions,
          missingPaths: [],
          conflictReasons: [],
          domainErrors: [`槽位 ${slot.displaySymbol} 缺少物理量种定义`],
          steps: [],
          notes: '量种配置异常',
          numericResult: null,
        };
      }
      env.set(slot.localVarId, {
        value: binding.canonicalValue,
        dimension: kind.dimension,
        semanticCategory: kind.semanticCategory,
      });
      usedBindings.push(binding);
      const conv = allConversions.get(inSlotId);
      if (conv) usedConversions.push(conv);
    }

    for (const constId of sf.constantIds) {
      const c = this.constantsById.get(constId);
      if (!c) continue;
      const cKind = this.kindsById.get(c.kindId);
      const cUnit = this.unitRegistry.resolve(c.unitId);
      const dim = cUnit?.dimension ?? cKind?.dimension ?? {
        length: 0,
        mass: 0,
        time: 0,
        current: 0,
        temperature: 0,
        amount: 0,
        luminousIntensity: 0,
      };
      const sem = cUnit?.semanticCategory ?? cKind?.semanticCategory ?? 'plain';
      env.set(c.symbol, {
        value: c.value,
        dimension: dim,
        semanticCategory: sem,
      });
      usedBindings.push({
        slotId: c.constantId,
        localVarId: c.symbol,
        displaySymbol: c.symbol,
        kindId: c.kindId,
        rawText: `库内常量 (${c.source})`,
        rawValue: c.value,
        rawUnit: c.unitId,
        canonicalValue: c.value,
        canonicalUnitId: c.unitId,
        source: FACT_SOURCE.LIBRARY_CONSTANT,
      });
    }

    const targetKind = this.kindsById.get(targetSlot.kindId);
    const evalOut = evaluateRestrictedExpression(sf.rhs, env, targetKind?.dimension);

    if (!evalOut.ok) {
      return {
        status:
          evalOut.code === 'DIVISION_BY_ZERO' || evalOut.code === 'OUT_OF_DOMAIN'
            ? SOLVE_STATUS.OUT_OF_DOMAIN
            : SOLVE_STATUS.INVALID_EXPRESSION,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: sf.solveFormId,
        targetSymbol: targetSlot.displaySymbol,
        targetUnitSymbol: targetSlot.canonicalUnitId,
        bindings: usedBindings,
        conversions: usedConversions,
        missingPaths: [],
        conflictReasons: [],
        domainErrors: [evalOut.message],
        steps: [],
        notes: evalOut.message,
        numericResult: null,
      };
    }

    const domErr = checkValueDomain(evalOut.value, targetSlot.domain, targetSlot.displaySymbol);
    if (domErr) {
      return {
        status: SOLVE_STATUS.OUT_OF_DOMAIN,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: sf.solveFormId,
        targetSymbol: targetSlot.displaySymbol,
        targetUnitSymbol: targetSlot.canonicalUnitId,
        bindings: usedBindings,
        conversions: usedConversions,
        missingPaths: [],
        conflictReasons: [],
        domainErrors: [domErr],
        steps: [],
        notes: domErr,
        numericResult: null,
      };
    }

    const formatted = formatSignificant(evalOut.value, 4);

    // 构造清晰、可直接抄写到试卷上的完整带数解题过程
    const substitutedRhs = sf.rhs.replace(/\b[a-zA-Z_][a-zA-Z0-9_]*\b/g, (token) => {
      const bound = env.get(token);
      if (!bound) return token;
      const valText = formatSignificant(bound.value, 4);
      return valText.includes('×') ? `(${valText})` : valText;
    });

    const inputLines = usedBindings
      .filter((b) => b.source !== FACT_SOURCE.LIBRARY_CONSTANT)
      .map((b) => {
        const siText =
          b.canonicalValue !== null
            ? `${formatSignificant(b.canonicalValue, 4)} ${b.canonicalUnitId}`
            : '-';
        return b.rawUnit && b.rawUnit !== b.canonicalUnitId
          ? `${b.displaySymbol} = ${b.rawValue} ${b.rawUnit} = ${siText}`
          : `${b.displaySymbol} = ${siText}`;
      });
    const constLines = usedBindings
      .filter((b) => b.source === FACT_SOURCE.LIBRARY_CONSTANT)
      .map((b) => `${b.displaySymbol} = ${b.canonicalValue} ${b.canonicalUnitId}`);

    const steps: string[] = [];
    steps.push(
      `① 已知条件与 SI 单位换算：${[...inputLines, ...constLines].join('，')}。`,
    );
    const tplSummary = sf.stepTemplates.join('；');
    steps.push(
      `② 选用公式（${sf.title}）：${revision.displayText}${tplSummary ? `（${tplSummary}）` : ''}。`,
    );
    steps.push(
      `③ 代入数值计算：${targetSlot.displaySymbol} = ${substitutedRhs} ≈ ${formatted} ${targetSlot.canonicalUnitId}。`,
    );

    const extraNotes: string[] = [];
    if (targetSlot.canonicalUnitId === 'rad') {
      extraNotes.push(`${formatSignificant(evalOut.value * 1000, 4)} mrad`);
    } else if (targetSlot.canonicalUnitId === 'J/m^2') {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e4, 4)} J/cm²`);
    } else if (targetSlot.canonicalUnitId === 'W/m^2') {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e4, 4)} W/cm²`);
    } else if (targetSlot.canonicalUnitId === 'W/(m^2·sr)') {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e4, 4)} W/(cm²·sr)`);
    } else if (targetSlot.canonicalUnitId === 'W' && evalOut.value >= 1e6) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e6, 4)} MW`);
    } else if (targetSlot.canonicalUnitId === 'W' && evalOut.value >= 1e3) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e3, 4)} kW`);
    }
    if (revision.formulaId === 'formula-laser-od-goggles') {
      extraNotes.push(`工程护目镜向上取整：建议选用 OD ≥ ${Math.ceil(evalOut.value)}`);
    }

    steps.push(
      `④ 最终结论：${targetSlot.displaySymbol} ≈ ${formatted} ${targetSlot.canonicalUnitId}` +
        (extraNotes.length > 0 ? `（折合 ${extraNotes.join('；')}）` : '') +
        `。`,
    );

    return {
      status: SOLVE_STATUS.COMPUTABLE,
      formulaId: revision.formulaId,
      revisionId: revision.revisionId,
      solveFormId: sf.solveFormId,
      targetSymbol: targetSlot.displaySymbol,
      targetUnitSymbol: targetSlot.canonicalUnitId,
      bindings: usedBindings,
      conversions: usedConversions,
      missingPaths: [],
      conflictReasons: [],
      domainErrors: [],
      steps,
      notes: revision.notes,
      numericResult: {
        rawValue: evalOut.value,
        formattedValue: formatted,
        significantDigits: 4,
        unitId: targetSlot.canonicalUnitId,
        unitSymbol: targetSlot.canonicalUnitId,
      },
    };
  }
}

/** 发布前校验公式修订：检查槽位、AST、输出量纲，并跑完所有完整示例回归 */
export function validateFormulaRevision(
  revision: FormulaRevision,
  pack: Pick<FormulaPack, 'units' | 'quantityKinds' | 'constants'>,
): RevisionValidationResult {
  const issues: RevisionValidationIssue[] = [];
  const exampleResults: RevisionValidationResult['exampleResults'] = [];

  if (!revision.title.trim()) issues.push({ level: 'error', message: '公式标题不能为空' });
  if (!revision.displayText.trim()) issues.push({ level: 'error', message: '纯文本展示式不能为空' });

  const slotMap = new Map(revision.slots.map((s) => [s.slotId, s]));
  const unitReg = new UnitRegistry(pack.units);
  const kindMap = new Map(pack.quantityKinds.map((k) => [k.kindId, k]));
  const constMap = new Map(pack.constants.map((c) => [c.constantId, c]));

  for (const s of revision.slots) {
    if (!kindMap.has(s.kindId)) {
      issues.push({ level: 'error', message: `槽位 ${s.displaySymbol} 引用了未知量种 ${s.kindId}` });
    }
    if (!unitReg.resolve(s.canonicalUnitId)) {
      issues.push({ level: 'error', message: `槽位 ${s.displaySymbol} 引用了未知规范单位 ${s.canonicalUnitId}` });
    }
  }

  for (const sf of revision.solveForms) {
    if (!slotMap.has(sf.targetSlotId)) {
      issues.push({ level: 'error', message: `求解方向 ${sf.title} 目标槽位 ${sf.targetSlotId} 不存在` });
    }
    for (const inId of sf.inputSlotIds) {
      if (!slotMap.has(inId)) {
        issues.push({ level: 'error', message: `求解方向 ${sf.title} 输入槽位 ${inId} 不存在` });
      }
    }
    try {
      parseRestrictedAst(sf.rhs);
    } catch (err) {
      issues.push({
        level: 'error',
        message: `求解方向 ${sf.title} 右端表达式语法错误：${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  // 对所有完整示例运行真实求值回归
  const solver = new GeneralFormulaSolver(pack);
  for (const ex of revision.examples) {
    if (ex.kind !== EXAMPLE_KIND.COMPLETE || !ex.solveFormId) continue;
    const sf = revision.solveForms.find((f) => f.solveFormId === ex.solveFormId);
    if (!sf) {
      exampleResults.push({
        exampleId: ex.exampleId,
        passed: false,
        actualValue: null,
        expectedValue: ex.expectedValue,
        message: `找不到示例引用的求解方向 ${ex.solveFormId}`,
      });
      continue;
    }

    const fakeCand: Candidate = {
      formulaId: revision.formulaId,
      revisionId: revision.revisionId,
      title: revision.title,
      subject: revision.subject,
      displayTex: revision.displayTex,
      displayText: revision.displayText,
      bestSolveFormId: sf.solveFormId,
      alternateSolveFormIds: [],
      score: 100,
      scoreBreakdown: { targetScore: 35, conceptScore: 25, inputScore: 25, contextScore: 15, totalScore: 100 },
      passedEvidenceGate: true,
      excludedByConflict: false,
      exclusionReasons: [],
      matchedEvidences: [],
      conditionEvaluations: [],
    };

    const dummyFacts: QueryFacts = {
      originalText: ex.promptText,
      normalizedText: ex.promptText,
      targetKindIds: ex.targetKindId ? [ex.targetKindId] : [],
      facts: [],
      conceptTerms: [],
      contextTags: [],
      negations: [],
    };

    // 将示例已知值与条件默认置为满足，进行纯粹的计算回归
    const condStates: Record<string, ConditionTruthState> = {};
    for (const c of revision.conditions) {
      condStates[c.conditionId] = CONDITION_TRUTH_STATE.SATISFIED;
    }
    // 针对 medium 条件自动覆写期望介质
    const mediumOverrides: Record<string, string> = {};
    for (const c of revision.conditions) {
      if (c.predicate.type === 'slot_medium_equals') {
        mediumOverrides[c.predicate.targetSlotId] = c.predicate.expectedMedium;
      }
    }

    const res = solver.solve(fakeCand, revision, dummyFacts, {
      extraKnownValues: ex.knownInputs,
      conditionStates: condStates,
      mediumOverrides,
    });

    const actual = res.numericResult?.rawValue ?? null;
    if (res.status !== 'computable' || actual === null) {
      exampleResults.push({
        exampleId: ex.exampleId,
        passed: false,
        actualValue: null,
        expectedValue: ex.expectedValue,
        message: `示例求值未达到 computable（实际状态: ${res.status}，${res.notes}）`,
      });
      continue;
    }

    const tol = ex.tolerance ?? 1e-6;
    const diff = ex.expectedValue !== undefined ? Math.abs(actual - ex.expectedValue) : 0;
    const ok = diff <= tol;
    exampleResults.push({
      exampleId: ex.exampleId,
      passed: ok,
      actualValue: actual,
      expectedValue: ex.expectedValue,
      message: ok ? '示例回归通过' : `误差 ${diff} 超出公差 ${tol}`,
    });
    if (!ok) {
      issues.push({ level: 'error', message: `示例 ${ex.exampleId} 回归不通过：实际 ${actual} vs 期望 ${ex.expectedValue}` });
    }
  }

  // 检查所有声明的常量是否都在 pack 中存在
  for (const sf of revision.solveForms) {
    for (const cid of sf.constantIds) {
      if (!constMap.has(cid)) {
        issues.push({ level: 'error', message: `求解方向 ${sf.title} 引用了未登记常量 ${cid}` });
      }
    }
  }

  return {
    valid: issues.every((i) => i.level !== 'error'),
    issues,
    exampleResults,
  };
}
