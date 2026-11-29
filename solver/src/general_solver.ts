/**
 * 通用物理公式绑定、条件判定与可解释求值引擎（实现 FormulaSolver 契约）。
 * 同时提供编辑期/发布前的公式修订完整回归校验函数 validateFormulaRevision。
 */
import type {
  BestEffortEstimate,
  Candidate,
  ConfidenceAssessment,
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

const REFLECTION_CONTEXT_RULES: Partial<Record<string, RegExp>> = {
  'formula-safety-goggle-od-trans': /护目镜|防护镜|\bOD\b|光密度/i,
  'formula-laser-efficiency': /效率|电光|光光|η/,
  'formula-optics-fresnel-normal': /菲涅尔|正入射|折射率|界面/,
  'formula-laser-fp-finesse': /精细度|线宽|F-P|法布里|FSR|FWHM/i,
  'formula-laser-duty-cycle': /占空比|重频|重复频率|脉冲周期|f_?rep/i,
  'formula-laser-photon-lifetime': /光子寿命|阈值增益/,
};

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

/** 根据 Slot 定义与 Fact 符号提示进行精确符号匹配 */
function matchSlotBySymbolHint(slot: Slot, fact: QueryFact): boolean {
  if (slot.objectRole === 'half_angle' && fact.roleHint === 'full_angle') return false;
  if (slot.objectRole === 'full_angle' && fact.roleHint === 'half_angle') return false;
  if (slot.localVarId === 'theta' && fact.symbolHint === 'Theta') return false;
  const sym = fact.symbolHint?.toLowerCase();
  const obj = fact.objectLabel?.toLowerCase();
  const lvar = slot.localVarId.toLowerCase();
  const role = slot.objectRole?.toLowerCase();
  if (sym) {
    if (lvar === sym) return true;
    if (lvar === 'd_aper' && sym === 'd') return true;
    if (lvar === 'refl' && sym === 'r') return true;
    if (lvar === 'gamma_rad' && sym === 'gamma') return true;
    if (lvar === 'b_const' && sym === 'b') return true;
    if (lvar === 'pmax' && sym === 'p_max') return true;
    if (lvar === 'pmin' && sym === 'p_min') return true;
    if (lvar === 'p_std' && sym === 'p_ref') return true;
    if (lvar === 'theta_full' && sym === 'theta' && fact.roleHint === 'full_angle') return true;
    if (role && role === sym) return true;
  }
  if (obj && (lvar === obj || role === obj)) return true;
  return false;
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
    const requiresAveragePower = slot.slotId === 'slot-od-p' || slot.slotId === 'slot-pp-pavg';
    const numericFacts = facts.facts.filter(
      (f) =>
        !f.isTarget &&
        !f.negated &&
        f.numericValue !== undefined &&
        f.kindCandidates.includes(slot.kindId) &&
        (!requiresAveragePower || f.roleHint !== 'peak') &&
        ((f.roleHint !== 'pit_diameter' && f.roleHint !== 'scratch_length') || slot.objectRole === f.roleHint),
    );

    let matchedFact: QueryFact | undefined;
    if (explicitFactId) {
      matchedFact = numericFacts.find((f) => f.factId === explicitFactId);
    } else {
      // 按角色、符号提示、对象标签、参考介质优先过滤
      let candidates = numericFacts;

      const symbolMatched = candidates.filter((f) => matchSlotBySymbolHint(slot, f));
      if (symbolMatched.length === 1) {
        candidates = symbolMatched;
      } else {
        if (symbolMatched.length > 1) {
          candidates = symbolMatched;
        }
        if (slot.kindId === 'radius' && (slot.localVarId === 'w0' || slot.objectRole === 'waist')) {
          candidates = candidates.filter(
            (f) => f.roleHint !== 'aperture' && f.roleHint !== 'focal' && f.symbolHint !== 'D' && f.symbolHint !== 'df',
          );
        }
        if (slot.kindId === 'diameter' && (slot.localVarId === 'd0' || slot.objectRole === 'waist')) {
          candidates = candidates.filter(
            (f) => f.roleHint !== 'focal' && f.roleHint !== 'propagated' && f.symbolHint !== 'df' && f.symbolHint !== 'wf' && f.symbolHint !== 'dz',
          );
        }

        if (slot.objectRole === 'full_angle') {
          candidates = candidates.filter((f) => f.roleHint === 'full_angle');
        } else if (slot.objectRole === 'half_angle') {
          const strictHalf = candidates.filter((f) => f.roleHint === 'half_angle');
          if (strictHalf.length > 0) {
            candidates = strictHalf;
          } else {
            candidates = candidates.filter(
              (f) => f.roleHint !== 'full_angle' && f.objectLabel !== 'ideal' && f.roleHint !== 'ideal',
            );
          }
        } else if (
          slot.objectRole === 'peak' ||
          slot.objectRole === 'bg' ||
          slot.objectRole === 'autocorr' ||
          slot.objectRole === 'fit' ||
          slot.objectRole === 'wavefront' ||
          slot.objectRole === 'surface_err' ||
          slot.objectRole === 'loss' ||
          slot.objectRole === 'transmit' ||
          slot.objectRole === 'sample_n' ||
          slot.objectRole === 'std_dev' ||
          slot.objectRole === 'ua' ||
          slot.objectRole === 'ub' ||
          slot.objectRole === 'k_cov' ||
          slot.objectRole === 'combined_u' ||
          slot.objectRole === 'expanded_u' ||
          slot.objectRole === 'propagated' ||
          slot.objectRole === 'object' ||
          slot.objectRole === 'image' ||
          slot.objectRole === 'fluence_2' ||
          slot.objectRole === 'pointing' ||
          slot.objectRole === 'centroid_shift' ||
          slot.objectRole === 'tof' ||
          slot.objectRole === 'lidar_range' ||
          slot.objectRole === 'fringe_count' ||
          slot.objectRole === 'image_sep' ||
          slot.objectRole === 'line_width' ||
          slot.objectRole === 'wp_par' ||
          slot.objectRole === 'wp_perp' ||
          slot.objectRole === 'scat_bg' ||
          slot.objectRole === 'scat_sample' ||
          slot.objectRole === 'scat_std' ||
          slot.objectRole === 'scat_std_loss' ||
          slot.objectRole === 'ringdown_empty' ||
          slot.objectRole === 'ringdown_sample'
        ) {
          candidates = candidates.filter(
            (f) => f.objectLabel === slot.objectRole || f.roleHint === slot.objectRole,
          );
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
            candidates = candidates.filter(
              (f) => f.objectLabel === undefined && f.roleHint === undefined,
            );
          }
        } else if (!slot.objectRole) {
          if (slot.slotId === 'slot-spg-t') {
            const expOnly = candidates.filter((f) => f.roleHint === 'exposure_time');
            if (expOnly.length > 0) {
              candidates = expOnly;
            } else {
              candidates = candidates.filter((f) => f.roleHint !== 'pulse_width' && f.roleHint !== 'meas' && f.roleHint !== 'sys' && f.roleHint !== 'det' && f.roleHint !== 'osc' && f.roleHint !== 'autocorr');
            }
          } else if (slot.kindId === 'time' && (slot.localVarId === 'tau' || /脉宽|脉冲宽度/.test(slot.definition))) {
            candidates = candidates.filter(
              (f) => f.roleHint !== 'exposure_time' && f.roleHint !== 'meas' && f.roleHint !== 'sys' && f.roleHint !== 'det' && f.roleHint !== 'osc' && f.roleHint !== 'autocorr',
            );
          } else if (slot.kindId === 'time' && candidates.some((f) => f.roleHint === 'meas' || f.roleHint === 'sys' || f.roleHint === 'det' || f.roleHint === 'osc' || f.roleHint === 'autocorr')) {
            candidates = candidates.filter((f) => f.roleHint !== 'meas' && f.roleHint !== 'sys' && f.roleHint !== 'det' && f.roleHint !== 'osc' && f.roleHint !== 'autocorr');
          } else if (slot.slotId === 'slot-tbp-dv') {
            candidates = candidates.filter((f) => {
              const ctxStart = Math.max(0, (f.span?.start ?? 0) - 18);
              const ctxPrefix = facts.normalizedText.slice(ctxStart, f.span?.start ?? 0);
              return !/(?:重复频率|重频|f_?rep)/i.test(`${ctxPrefix}${f.span?.rawText ?? ''}`);
            });
          } else if (slot.kindId === 'irradiance' && !/MPE|最大允许照射量/i.test(slot.definition) && slot.localVarId !== 'mpe') {
            candidates = candidates.filter((f) => f.roleHint !== 'mpe');
          } else if (slot.kindId === 'power') {
            candidates = candidates.filter((f) => f.roleHint !== 'bg');
            if (candidates.some((f) => f.roleHint === 'out')) {
              candidates = candidates.filter((f) => f.roleHint === 'out');
            } else if (
              candidates.every((f) => f.roleHint === 'in') &&
              /效率|转换效率|电光|光光/.test(facts.normalizedText)
            ) {
              candidates = [];
            } else if (candidates.length > 1) {
              const nonStokes = candidates.filter((f) => !/^S[0-3]$/.test(f.symbolHint ?? ''));
              if (nonStokes.length >= 1 && nonStokes.length < candidates.length) {
                candidates = nonStokes;
              }
              const nonPeakBg = candidates.filter((f) => f.roleHint !== 'peak' && f.roleHint !== 'bg');
              if (nonPeakBg.length >= 1 && nonPeakBg.length < candidates.length) {
                candidates = nonPeakBg;
              }
            }
          } else if (slot.kindId === 'refractive_index' && candidates.length > 1) {
            const nonAir = candidates.filter((f) => f.symbolHint !== 'n0' && (f.canonicalValue ?? f.numericValue) !== 1);
            if (nonAir.length >= 1 && nonAir.length < candidates.length) {
              candidates = nonAir;
            }
          } else if (candidates.length > 1) {
            const neutral = candidates.filter(
              (f) =>
                f.roleHint !== 'mpe' &&
                f.roleHint !== 'in' &&
                f.roleHint !== 'ref' &&
                f.roleHint !== 'od' &&
                f.roleHint !== 'focal' &&
                f.roleHint !== 'aperture',
            );
            if (neutral.length >= 1 && neutral.length < candidates.length) {
              candidates = neutral;
            }
          }
        }
      }

      if (candidates.length > 1) {
        const exactResolved = candidates.filter((f) => f.kindCandidates.length === 1 && f.state === 'resolved');
        if (exactResolved.length === 1) {
          candidates = exactResolved;
        }
      }
      // 若多问复合题干在后文重复提及同一已知数值（如“(2) 测量该 55 W 激光输出…”），按归一化数值去重避免误报歧义
      if (candidates.length > 1 && candidates.every((f) => f.canonicalValue !== undefined)) {
        const refVal = candidates[0]!.canonicalValue!;
        const allSameValue = candidates.every(
          (f) => Math.abs(f.canonicalValue! - refVal) <= Math.max(Math.abs(refVal) * 1e-6, 1e-12),
        );
        if (allSameValue) {
          const preferred =
            candidates.find((f) => f.symbolHint !== undefined) ??
            candidates.find((f) => f.roleHint !== undefined) ??
            candidates[0]!;
          candidates = [preferred];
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
      const anyBoundMedium = Array.from(boundFactsBySlot.values()).find((f) => f.referenceMedium)?.referenceMedium;
      const actualMedium = mediumFromOverride ?? fact?.referenceMedium ?? (fact ? undefined : anyBoundMedium);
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

    // 2. 确定优先级排序后的求解方向（含上下文语境门控与波形/材质偏好评分）
    const prompt = facts.normalizedText;
    const formulaId = revision.formulaId;
    const gaussian = /高斯|d_?86\.5/i.test(prompt);
    const flatTop = /平顶/.test(prompt);
    const reflectionExperiment = /双反射|二次反射|光腔衰荡|CRDS/i.test(prompt);
    const reflectionContext = reflectionExperiment ? REFLECTION_CONTEXT_RULES[formulaId] : undefined;
    const incompatibleBeamProfile =
      (formulaId === 'formula-optics-spot-area' && gaussian && !flatTop &&
        facts.facts.some((f) => f.isTarget && /有效(?:光斑)?面积|A_?eff/i.test(f.span?.rawText ?? ''))) ||
      (formulaId === 'formula-laser-gaussian-effective-area' && flatTop && !gaussian);
    const usesMeasuredFocus =
      formulaId === 'formula-laser-diffraction-limit' &&
      facts.facts.some((f) => !f.isTarget && !f.negated && f.roleHint === 'focal' && f.numericValue !== undefined) &&
      !/衍射极限|理想发散|艾里|Airy|倍率因子|β/i.test(prompt);
    if (incompatibleBeamProfile || usesMeasuredFocus || (reflectionContext && !reflectionContext.test(prompt))) {
      const reason = incompatibleBeamProfile
        ? '题干光斑分布与公式的适用条件不符。'
        : usesMeasuredFocus
          ? '实测焦斑的远场发散角应使用焦平面法。'
          : '反射测量题未给出使用该公式所需的测量情境。';
      return {
        status: SOLVE_STATUS.CONDITION_CONFLICT,
        formulaId,
        revisionId: revision.revisionId,
        solveFormId: null,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: [],
        conversions: [],
        missingPaths: [],
        conflictReasons: [reason],
        domainErrors: [],
        steps: [],
        notes: reason,
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-safety-goggle-diameter-scale' &&
      !/缩比|缩放|吸收玻璃|塑料/.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及 GB 30863 直径缩比场景，已跳过该专项公式。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-laser-diffraction-limit' &&
      facts.facts.some((f) => !f.isTarget && f.kindCandidates.includes('m2_factor') && Math.abs((f.canonicalValue ?? f.numericValue ?? 1) - 1) > 0.001)
    ) {
      return {
        status: SOLVE_STATUS.CONDITION_CONFLICT,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: null,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: [],
        conversions: [],
        missingPaths: [],
        conflictReasons: ['题干已给出非理想光束质量 M² ≠ 1，不适用理想衍射极限 (M² = 1) 圆孔近似公式'],
        domainErrors: [],
        steps: [],
        notes: '实际或越界光束 M² ≠ 1，已禁止套用理想衍射极限估算。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-optics-photon-energy' &&
      /重复频率|重频|f_?rep/i.test(facts.normalizedText) &&
      !/光子|eV|单光子|波长/.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '题干频率为脉冲重复频率而非光波频率，已跳过单光子能量计算。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-laser-s-on-1-points' &&
      !/S-on-1|脉冲数|损伤点数|总脉冲/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及 S-on-1 激光损伤测试脉冲点数场景，已跳过该专项公式。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-optics-fp-fsr' &&
      /重复频率|重频|f_?rep/i.test(facts.normalizedText) &&
      !/自由光谱|F-P|标准具|谐振腔|腔长|\bFSR\b|\bFWHM\b|纵模/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '题干频率为脉冲重复频率而非 F-P 纵模自由光谱区，已跳过 FSR 计算。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-laser-pointing-stability' &&
      !/指向稳定性|指向漂移|质心漂移|质心偏移|漂移角|光轴漂移|θ_?drift/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及远场指向稳定性/质心漂移场景，已跳过指向漂移角专项公式。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-laser-lidar-range' &&
      !/激光雷达|LiDAR|飞行时间|往返飞行时间|往返时间|回波|测距|三维成像/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及激光雷达飞行时间测距场景，已跳过 LiDAR 专项公式。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-optics-grating-littrow' &&
      !/Littrow|利特罗|闪耀|光栅|刻线/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及闪耀光栅或利特罗衍射场景，已跳过光栅专项公式。',
        numericResult: null,
      };
    }
    if (
      (revision.formulaId === 'formula-laser-far-field-div' ||
        revision.formulaId === 'formula-laser-diffraction-limit') &&
      /平行差|分辨力|分辨率/.test(facts.normalizedText) &&
      !/衍射极限|发散角|束散角|焦面光斑/.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '题干为光学元件平行差/分辨力测试，非远场发散角或衍射极限计算场景。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-safety-goggle-od-trans' &&
      !/OD|护目镜|防护镜|光密度|透过率|透射率/i.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '未涉及护目镜光密度 OD 与透过率换算场景，已跳过该公式。',
        numericResult: null,
      };
    }
    const gjbContextRules: Partial<Record<string, [RegExp, string]>> = {
      'formula-gjb-parallelism': [/平行差|楔角|自准直|干涉条纹/, '未涉及光学元件平行差测试场景，已跳过平行差公式。'],
      'formula-gjb-resolution': [/分辨力|分辨率|分辨率板|平行光管/, '未涉及光学元件分辨力测试场景，已跳过分辨力公式。'],
      'formula-gjb-waveplate-opd': [/波片|相位延迟/, '未涉及波片光程差/相位延迟测试场景，已跳过波片公式。'],
      'formula-gjb-scattering-loss': [/散射损耗|积分球|标准样品|标样|硫酸钡|BaSO/i, '未涉及积分球散射损耗测试场景，已跳过散射损耗公式。'],
      'formula-laser-capacitor-energy': [/电容|储能|充电电压|μF|uF|mF|nF|pF/i, '未涉及脉冲电源电容储能场景，已跳过电容储能公式。'],
      'formula-laser-linear-power-density': [/线功率密度|W\/cm(?![²2^])|线性外推/i, '未涉及强激光线功率密度场景，已跳过线功率密度公式。'],
      'formula-optics-photon-energy': [/光子|eV|单光子/i, '未涉及光子能量计算场景，已跳过单光子能量公式。'],
      'formula-laser-cavity-loss': [/旋转窗台|单界面损耗|腔损耗|菲涅尔损耗|损耗比较/, '未涉及谐振腔损耗比较法场景，已跳过腔损耗公式。'],
    };
    const gjbGate = gjbContextRules[revision.formulaId];
    if (gjbGate && !gjbGate[0].test(facts.normalizedText)) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: gjbGate[1],
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-optics-fresnel-normal' &&
      /平行差|自准直|像点间距/.test(facts.normalizedText) &&
      !/菲涅尔|界面反射率|反射率|正入射/.test(facts.normalizedText)
    ) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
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
        notes: '题干为平行差/自准直几何测量，非界面菲涅尔反射率计算。',
        numericResult: null,
      };
    }
    if (
      revision.formulaId === 'formula-laser-rayleigh' &&
      facts.facts.some(
        (f) =>
          !f.isTarget &&
          !f.negated &&
          f.kindCandidates.includes('m2_factor') &&
          f.canonicalValue !== undefined &&
          Math.abs(f.canonicalValue - 1) > 1e-6,
      )
    ) {
      return {
        status: SOLVE_STATUS.CONDITION_CONFLICT,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: null,
        targetSymbol: null,
        targetUnitSymbol: null,
        bindings: [],
        conversions: [],
        missingPaths: [],
        conflictReasons: ['题干已给出实际光束质量因子 M² ≠ 1，应采用含 M² 的实际瑞利长度公式 z_R = π·ω₀²/(M²·λ)。'],
        domainErrors: [],
        steps: [],
        notes: '题干已给出 M² ≠ 1，禁用理想基模（M² = 1）瑞利长度公式以避免冲突结果。',
        numericResult: null,
      };
    }

    const explicitTargetKinds = overrides?.targetKindId
      ? [overrides.targetKindId]
      : facts.targetKindIds;
    const explicitMpe = formulaId === 'formula-laser-od-goggles' && facts.facts.some(
      (f) => !f.isTarget && !f.negated && f.roleHint === 'mpe' && f.numericValue !== undefined,
    );
    const reviewedForms = revision.solveForms.filter(
      (sf) => sf.reviewed && !(explicitMpe && sf.constantIds.includes('const-mpe-uva-cw')),
    );
    const matchedTargetForms =
      explicitTargetKinds.length > 0
        ? reviewedForms.filter((sf) => {
            const k = slotById.get(sf.targetSlotId)?.kindId;
            return k !== undefined && explicitTargetKinds.includes(k);
          })
        : reviewedForms;

    if (explicitTargetKinds.length > 0 && matchedTargetForms.length === 0) {
      return {
        status: SOLVE_STATUS.MISSING_QUANTITY,
        formulaId: revision.formulaId,
        revisionId: revision.revisionId,
        solveFormId: null,
        targetSymbol: slotById.get(reviewedForms[0]?.targetSlotId ?? '')?.displaySymbol ?? null,
        targetUnitSymbol: slotById.get(reviewedForms[0]?.targetSlotId ?? '')?.canonicalUnitId ?? null,
        bindings: [],
        conversions: [],
        missingPaths: [],
        conflictReasons: [],
        domainErrors: [],
        steps: [],
        notes: '该公式计算的目标物理量与题干所求不一致，已跳过自动出值。',
        numericResult: null,
      };
    }

    const hasD865Fact = facts.facts.some((f) => !f.isTarget && !f.negated && f.roleHint === 'd865');
    const explicitGaussianFluence =
      (gaussian && !flatTop) ||
      /按高斯|高斯光束(?:等效)?面积|高斯脉冲/.test(facts.normalizedText) ||
      hasD865Fact;
    const scoreFormContext = (sfId: string): number => {
      let s = 0;
      if (explicitGaussianFluence && !/按平顶|平顶光束(?:等效)?面积/.test(facts.normalizedText)) {
        if (sfId === 'sf-fl-gd865' || sfId === 'sf-fl-ep-gd865' || sfId === 'sf-irr-gd865') s += 30;
        else if (sfId === 'sf-fl-ed' || sfId === 'sf-fl-ep-hd' || sfId === 'sf-irr-pd') s -= 20;
      }
      if (/半角/.test(facts.normalizedText) && !/全角/.test(facts.normalizedText)) {
        if (sfId.includes('half')) s += 20;
        else if (sfId.includes('full')) s -= 15;
      } else if (/全角/.test(facts.normalizedText) && !/半角/.test(facts.normalizedText)) {
        if (sfId.includes('full')) s += 20;
        else if (sfId.includes('half')) s -= 15;
      }
      if (/sech2|sech²|双曲正割/i.test(facts.normalizedText)) {
        if (sfId.includes('sech2')) s += 25;
        else if (sfId.includes('gauss')) s -= 10;
      }
      if (/塑料|聚碳酸酯/i.test(facts.normalizedText)) {
        if (sfId.includes('plastic')) s += 25;
        else if (sfId.includes('glass')) s -= 10;
      }
      if (/透射/.test(facts.normalizedText) && sfId.includes('trans')) s += 20;
      if (/等反射率|R_?1\s*=\s*R_?2/i.test(facts.normalizedText) && sfId.includes('eq')) s += 20;
      if (/圆孔|2\.44/.test(facts.normalizedText) && sfId.includes('circular')) s += 20;
      if (/单镜(?:总)?损耗|总损耗|1\s*-\s*R/i.test(facts.normalizedText) && sfId.includes('loss')) s += 20;
      return s;
    };

    const targetKindOverride = explicitTargetKinds[0];
    const orderedForms = [...matchedTargetForms].sort((a, b) => {
      const aTarget = slotById.get(a.targetSlotId)?.kindId === targetKindOverride ? 1 : 0;
      const bTarget = slotById.get(b.targetSlotId)?.kindId === targetKindOverride ? 1 : 0;
      if (aTarget !== bTarget) return bTarget - aTarget;
      const aCtx = scoreFormContext(a.solveFormId);
      const bCtx = scoreFormContext(b.solveFormId);
      if (aCtx !== bCtx) return bCtx - aCtx;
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

    const computableResults: SolveResult[] = [];
    for (const sf of orderedForms) {
      const targetSlot = slotById.get(sf.targetSlotId);
      if (!targetSlot) continue;
      if (
        sf.solveFormId.startsWith('sf-dr-t-') &&
        !/透射率|透过率|\bT\b/.test(facts.normalizedText)
      ) {
        continue;
      }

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
        if (!this.checkSolveFormGuards(sf, slotById, allBindings)) {
          continue;
        }
        const execRes = this.executeSolveForm(
          revision,
          sf,
          targetSlot,
          slotById,
          allBindings,
          allConversions,
          facts,
        );
        if (execRes.status === SOLVE_STATUS.COMPUTABLE) {
          const alreadyHasSameTarget = computableResults.some(
            (r) => r.targetSymbol === execRes.targetSymbol && r.solveFormId === execRes.solveFormId,
          );
          if (!alreadyHasSameTarget) {
            computableResults.push(execRes);
          }
          if (explicitTargetKinds.length <= 1 && orderedForms.length === 1) {
            return execRes;
          }
          continue;
        } else if (computableResults.length === 0) {
          return execRes;
        }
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

    if (computableResults.length > 0) {
      const primary = computableResults[0]!;
      const extras = computableResults.slice(1).filter((r) => r.targetSymbol !== primary.targetSymbol);
      if (extras.length > 0) {
        primary.additionalResults = extras;
      }
      return primary;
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
      let bestEffortEstimate: BestEffortEstimate | null = null;
      if (!overrides?.slotBindings && orderedForms.length > 0) {
        const heuristicBindings: Record<string, string> = {};
        const usedChoiceIds = new Set<string>();
        const assumedDesc: string[] = [];
        let canTry = true;
        for (const req of formAmbiguousReqs) {
          const picked = req.choices?.find((ch) => !usedChoiceIds.has(ch.value)) ?? req.choices?.[0];
          if (req.slotId && picked) {
            heuristicBindings[req.slotId] = picked.value;
            usedChoiceIds.add(picked.value);
            assumedDesc.push(`${req.symbol ?? req.slotId}=${picked.label}`);
          } else {
            canTry = false;
          }
        }
        if (canTry && Object.keys(heuristicBindings).length > 0) {
          const trial = this.solve(candidate, revision, facts, {
            ...overrides,
            slotBindings: heuristicBindings,
          });
          if (trial.status === SOLVE_STATUS.COMPUTABLE && trial.numericResult) {
            bestEffortEstimate = {
              numericResult: trial.numericResult,
              confidence: {
                level: 'low',
                score: 45,
                warnings: [
                  `⚠️ 题干存在多个同类物理量，已按最可能假设（${assumedDesc.join('，')}）估算，请务必人工核对！`,
                ],
              },
              assumptionSummary: assumedDesc.join('，'),
            };
          }
        }
      }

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
        confidence: bestEffortEstimate?.confidence ?? {
          level: 'low',
          score: 30,
          warnings: ['变量绑定存在歧义，等待确认'],
        },
        bestEffortEstimate,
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

  /** 校验 SolveForm 的不等式 guards（如 a_len < 5 * b_wid、t_meas > t_sys） */
  private checkSolveFormGuards(
    sf: SolveForm,
    slotById: ReadonlyMap<string, Slot>,
    allBindings: ReadonlyMap<string, VariableBinding>,
  ): boolean {
    if (!sf.guards || sf.guards.length === 0) return true;
    const numEnv = new Map<string, BoundQuantityValue>();
    for (const inSlotId of sf.inputSlotIds) {
      const slot = slotById.get(inSlotId);
      const binding = allBindings.get(inSlotId);
      if (slot && binding?.canonicalValue !== null && binding?.canonicalValue !== undefined) {
        numEnv.set(slot.localVarId, {
          value: binding.canonicalValue,
          dimension: { length: 0, mass: 0, time: 0, current: 0, temperature: 0, amount: 0, luminousIntensity: 0 },
          semanticCategory: 'plain',
        });
      }
    }
    for (const c of this.constantsById.values()) {
      numEnv.set(c.symbol, {
        value: c.value,
        dimension: { length: 0, mass: 0, time: 0, current: 0, temperature: 0, amount: 0, luminousIntensity: 0 },
        semanticCategory: 'plain',
      });
    }
    for (const guard of sf.guards) {
      const m = guard.match(/^(.+?)(>=|<=|>|<)(.+)$/);
      if (!m) continue;
      const lhsExpr = m[1]!.trim();
      const op = m[2]!;
      const rhsExpr = m[3]!.trim();
      const lOut = evaluateRestrictedExpression(lhsExpr, numEnv);
      const rOut = evaluateRestrictedExpression(rhsExpr, numEnv);
      if (!lOut.ok || !rOut.ok) continue;
      if (op === '>=' && !(lOut.value >= rOut.value - Math.max(1e-18, Math.abs(rOut.value) * 1e-12))) return false;
      if (op === '<=' && !(lOut.value <= rOut.value + Math.max(1e-18, Math.abs(rOut.value) * 1e-12))) return false;
      if (op === '>' && !(lOut.value > rOut.value)) return false;
      if (op === '<' && !(lOut.value < rOut.value)) return false;
    }
    return true;
  }

  private executeSolveForm(
    revision: FormulaRevision,
    sf: SolveForm,
    targetSlot: Slot,
    slotById: Map<string, Slot>,
    allBindings: Map<string, VariableBinding>,
    allConversions: Map<string, ConversionStep>,
    facts?: QueryFacts,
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
    const variables = /\b[a-zA-Z_][a-zA-Z0-9_]*\b/g;
    const displaySymbols = new Map(usedBindings.map((b) => [b.localVarId, b.displaySymbol]));
    const symbolicRhs = sf.rhs.replace(variables, (token) => {
      if (token === 'pi') return 'π';
      return displaySymbols.get(token) ?? token;
    }).replace(/ \* /g, ' · ').replace(/\bsqrt\(/g, '√(');
    const selectedExpression = `${targetSlot.displaySymbol} = ${symbolicRhs}`;
    const substitutedRhs = sf.rhs.replace(variables, (token) => {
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
      `② 选用公式：${selectedExpression}${tplSummary ? `（${tplSummary}）` : ''}。`,
    );
    steps.push(
      `③ 代入数值计算：${targetSlot.displaySymbol} = ${substitutedRhs} ≈ ${formatted} ${targetSlot.canonicalUnitId}。`,
    );

    const extraNotes: string[] = [];
    if (targetSlot.canonicalUnitId === 'rad') {
      extraNotes.push(`${formatSignificant(evalOut.value * 1000, 4)} mrad`);
      if (Math.abs(evalOut.value) > 0 && Math.abs(evalOut.value) < 0.01) {
        extraNotes.push(`${formatSignificant(evalOut.value * 206265, 4)}″`);
      }
    } else if (targetSlot.canonicalUnitId === 'm·rad') {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e6, 4)} mm·mrad`);
    } else if (targetSlot.canonicalUnitId === 'm^2') {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e4, 4)} cm²；${formatSignificant(evalOut.value * 1e6, 4)} mm²`);
    } else if (targetSlot.canonicalUnitId === 'm' && evalOut.value >= 1000) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1000, 4)} km`);
    } else if (targetSlot.canonicalUnitId === 'm' && evalOut.value < 1e-6) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e9, 4)} nm`);
    } else if (targetSlot.canonicalUnitId === 'm' && evalOut.value < 1e-3) {
      const umVal = evalOut.value * 1e6;
      const nmVal = evalOut.value * 1e9;
      extraNotes.push(umVal >= 1 ? `${formatSignificant(umVal, 4)} μm` : `${formatSignificant(nmVal, 4)} nm`);
    } else if (targetSlot.canonicalUnitId === 'm' && evalOut.value < 1) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1000, 4)} mm`);
    } else if (targetSlot.canonicalUnitId === 's' && evalOut.value > 0 && evalOut.value < 1e-9) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e12, 4)} ps`);
    } else if (targetSlot.canonicalUnitId === 's' && evalOut.value > 0 && evalOut.value < 1e-6) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e9, 4)} ns`);
    } else if (targetSlot.canonicalUnitId === 's' && evalOut.value > 0 && evalOut.value < 1e-3) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1e6, 4)} μs`);
    } else if (targetSlot.canonicalUnitId === 'Hz' && evalOut.value >= 1e9) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e9, 4)} GHz`);
    } else if (targetSlot.canonicalUnitId === 'Hz' && evalOut.value >= 1e6) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e6, 4)} MHz`);
    } else if (targetSlot.canonicalUnitId === 'J' && evalOut.value > 0 && evalOut.value < 1e-15) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1.602176634e-19, 4)} eV`);
    } else if (targetSlot.canonicalUnitId === 'J' && evalOut.value > 0 && evalOut.value < 1) {
      extraNotes.push(`${formatSignificant(evalOut.value * 1000, 4)} mJ`);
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
    } else if (targetSlot.canonicalUnitId === '1' && evalOut.value >= 0 && evalOut.value <= 1 && /效率|DOP|PIB|不稳定度|反射率|吸收|不确定度|占空比/i.test(revision.title + targetSlot.definition)) {
      extraNotes.push(`${formatSignificant(evalOut.value * 100, 4)}%`);
    } else if (targetSlot.canonicalUnitId === 'Pa' && evalOut.value >= 1e6) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e6, 4)} MPa`);
    } else if (targetSlot.canonicalUnitId === 'Pa' && evalOut.value >= 1e3) {
      extraNotes.push(`${formatSignificant(evalOut.value / 1e3, 4)} kPa`);
    } else if (targetSlot.canonicalUnitId === 'm^-1') {
      extraNotes.push(`${formatSignificant(evalOut.value / 100, 4)} cm⁻¹`);
    }
    if (targetSlot.canonicalUnitId === 'rad' && revision.formulaId === 'formula-optics-brewster') {
      extraNotes.push(`${formatSignificant((evalOut.value * 180) / Math.PI, 4)}°`);
    }

    if (targetSlot.kindId === 'birefringence_per_len') {
      const nmPerCm = evalOut.value * 1e7;
      let grade = '超过 D3 级限值 (20 nm/cm)';
      if (nmPerCm <= 3) grade = '满足 D0 级（≤ 3 nm/cm）及以上全部等级';
      else if (nmPerCm <= 5) grade = '满足 D1 级（≤ 5 nm/cm）与 D2/D3 级，不满足 D0 级';
      else if (nmPerCm <= 10) grade = '满足 D2 级（≤ 10 nm/cm）与 D3 级，不满足 D0/D1 级';
      else if (nmPerCm <= 20) grade = '满足 D3 级（≤ 20 nm/cm），不满足 D0/D1/D2 级';
      extraNotes.push(`${formatSignificant(nmPerCm, 4)} nm/cm；表5.2-1应力分级：${grade}`);
    }
    if (revision.formulaId === 'formula-optics-double-reflection' && targetSlot.slotId === 'slot-dr-r') {
      const tApprox = Math.max(0, 1 - evalOut.value);
      extraNotes.push(`忽略吸收散射时单面透射率 T ≈ 1 - R ≈ ${formatSignificant(tApprox, 4)}（${formatSignificant(tApprox * 100, 4)}%）`);
    }
    if (targetSlot.kindId === 'm2_factor' && evalOut.value >= 1) {
      extraNotes.push(`光束传输因子 K = 1/M² ≈ ${formatSignificant(1 / evalOut.value, 4)}`);
    }
    if (revision.formulaId === 'formula-laser-od-goggles') {
      extraNotes.push(`工程护目镜向上取整：建议选用 OD ≥ ${Math.ceil(evalOut.value)}`);
    }

    steps.push(
      `④ 最终结论：${targetSlot.displaySymbol} ≈ ${formatted} ${targetSlot.canonicalUnitId}` +
        (extraNotes.length > 0 ? `（折合 ${extraNotes.join('；')}）` : '') +
        `。`,
    );

    const confidence = this.assessConfidence(revision, targetSlot, usedBindings, evalOut.value, facts);
    if (confidence.warnings.length > 0) {
      steps.push(`⚠️ 置信度提示（${confidence.level.toUpperCase()} / ${confidence.score}分）：${confidence.warnings.join('；')}`);
    }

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
      selectedExpression,
      steps,
      notes: revision.notes,
      numericResult: {
        rawValue: evalOut.value,
        formattedValue: formatted,
        significantDigits: 4,
        unitId: targetSlot.canonicalUnitId,
        unitSymbol: targetSlot.canonicalUnitId,
      },
      confidence,
    };
  }

  /** 物理量级合理性与默认假设风险评估（降低错误自信率） */
  private assessConfidence(
    revision: FormulaRevision,
    targetSlot: Slot,
    bindings: VariableBinding[],
    value: number,
    facts?: QueryFacts,
  ): ConfidenceAssessment {
    const warnings: string[] = [];
    let score = 95;

    // 1. 若默认 M²=1 瑞利长度公式被触发，但题干同时提供了发散角或 M²，给出降级提示
    if (revision.formulaId === 'formula-laser-rayleigh' && facts) {
      const hasDivergenceOrM2 = facts.facts.some(
        (f) =>
          !f.isTarget &&
          (f.kindCandidates.includes('m2_factor') || f.kindCandidates.includes('angle')),
      );
      if (hasDivergenceOrM2) {
        score = Math.min(score, 62);
        warnings.push('该公式默认 M² = 1，检测到题干提供了发散角或 M² 参数，请优先采用含 M² 的多步推导 z_R = πω₀²/(M²λ)');
      }
    }

    // 2. 物理量级边界校验
    if (targetSlot.kindId === 'm2_factor' && (value < 0.98 || value > 1000)) {
      score = Math.min(score, 40);
      warnings.push(`M² = ${value.toPrecision(4)} 超出物理常规范围 [1, 1000]，请检查半角/全角及半径/直径是否混淆`);
    }
    if (revision.formulaId === 'formula-laser-od-goggles' && (value < 0 || value > 15)) {
      score = Math.min(score, 45);
      warnings.push(`护目镜 OD = ${value.toPrecision(4)} 超出常规范围 [0, 15]`);
    }
    if (
      targetSlot.kindId === 'distance' &&
      value > 100 &&
      revision.formulaId === 'formula-laser-rayleigh'
    ) {
      score = Math.min(score, 35);
      warnings.push(`瑞利长度计算值偏大（${value.toPrecision(4)} m），请核对是否将透镜口径/焦面光斑误作束腰`);
    }
    if (bindings.length === 0) {
      score = Math.min(score, 70);
    }

    const level: ConfidenceAssessment['level'] =
      score >= 85 ? 'high' : score >= 60 ? 'medium' : 'low';
    return { level, score, warnings };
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
