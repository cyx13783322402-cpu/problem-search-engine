/**
 * M0 光学三题演示求解入口：串联真实单位换算、条件状态机与安全 AST 求值。
 * 绝不硬编码数值结果：所有可算分支均真实运行 `c / w` 等公式表达式。
 */
import type {
  ConversionStep,
  MissingPathOption,
  SolveResult,
  VariableBinding,
} from '../../contracts/src/interfaces.ts';
import { FACT_SOURCE, SOLVE_STATUS } from '../../contracts/src/interfaces.ts';
import { loadOpticsSeedPack } from '../../contracts/src/fixtures/optics_samples.ts';
import {
  evaluateRestrictedExpression,
  formatSignificant,
  type BoundQuantityValue,
} from './evaluator.ts';
import { UnitRegistry } from './units.ts';

export type MediumState = 'vacuum' | 'medium' | 'unknown';

export interface OpticsSolveInput {
  wavelengthValue: number;
  wavelengthUnit: string;
  mediumState: MediumState;
  phaseVelocityValue?: number;
  phaseVelocityUnit?: string;
  refractiveIndexValue?: number;
}

const seedPack = loadOpticsSeedPack();
const registry = new UnitRegistry(seedPack.units);
const speedOfLight = seedPack.constants.find((c) => c.constantId === 'const-c')!;
const freqKind = seedPack.quantityKinds.find((q) => q.kindId === 'frequency')!;
const speedKind = seedPack.quantityKinds.find((q) => q.kindId === 'speed')!;
const vacuumRev = seedPack.revisions.find(
  (r) => r.revisionId === 'rev-optics-freq-vacuum-1',
)!;
const mediumRev = seedPack.revisions.find(
  (r) => r.revisionId === 'rev-optics-freq-medium-1',
)!;

function buildErrorResult(
  formulaId: string,
  revisionId: string,
  status: SolveResult['status'],
  message: string,
  bindings: VariableBinding[] = [],
  conversions: ConversionStep[] = [],
): SolveResult {
  return {
    status,
    formulaId,
    revisionId,
    solveFormId: null,
    targetSymbol: 'f',
    targetUnitSymbol: 'Hz',
    bindings,
    conversions,
    missingPaths: [],
    conflictReasons: status === SOLVE_STATUS.CONDITION_CONFLICT ? [message] : [],
    domainErrors: status === SOLVE_STATUS.OUT_OF_DOMAIN || status === SOLVE_STATUS.INVALID_EXPRESSION ? [message] : [],
    steps: [],
    notes: message,
    numericResult: null,
  };
}

/** 实时执行光学求频率计算（支持真空、介质、未确认条件三种状态） */
export function solveOpticsFrequency(input: OpticsSolveInput): SolveResult {
  const wlConv = registry.convertToCanonical(input.wavelengthValue, input.wavelengthUnit);
  if (!wlConv.ok) {
    return buildErrorResult(
      vacuumRev.formulaId,
      vacuumRev.revisionId,
      SOLVE_STATUS.OUT_OF_DOMAIN,
      wlConv.reason,
    );
  }

  // 检查长度量纲
  if (wlConv.dimension.length !== 1 || wlConv.dimension.time !== 0) {
    return buildErrorResult(
      vacuumRev.formulaId,
      vacuumRev.revisionId,
      SOLVE_STATUS.OUT_OF_DOMAIN,
      `波长单位“${input.wavelengthUnit}”不是长度量纲，请检查单位。`,
    );
  }

  const wlBinding: VariableBinding = {
    slotId: input.mediumState === 'medium' ? 'slot-med-lambda' : 'slot-lambda0',
    localVarId: 'w',
    displaySymbol: input.mediumState === 'vacuum' ? 'λ₀' : 'λ',
    kindId: 'wavelength',
    rawText: `${input.wavelengthValue} ${input.wavelengthUnit}`,
    rawValue: input.wavelengthValue,
    rawUnit: wlConv.originalUnitSymbol,
    canonicalValue: wlConv.canonicalValue,
    canonicalUnitId: 'm',
    source: FACT_SOURCE.PROMPT,
  };

  const conversions: ConversionStep[] =
    wlConv.originalUnitSymbol === 'm'
      ? []
      : [
          {
            symbol: wlBinding.displaySymbol,
            fromValue: input.wavelengthValue,
            fromUnit: wlConv.originalUnitSymbol,
            toValue: wlConv.canonicalValue,
            toUnit: 'm',
            note: `将 ${wlConv.originalUnitSymbol} 换算为国际单位制米 (m)`,
          },
        ];

  if (wlConv.canonicalValue <= 0) {
    return buildErrorResult(
      vacuumRev.formulaId,
      vacuumRev.revisionId,
      SOLVE_STATUS.OUT_OF_DOMAIN,
      `波长必须大于 0（当前输入为 ${input.wavelengthValue} ${wlConv.originalUnitSymbol}），超出物理定义域。`,
      [wlBinding],
      conversions,
    );
  }

  // 情况 3：缺条件（未指明真空还是介质）
  if (input.mediumState === 'unknown') {
    return {
      status: SOLVE_STATUS.MISSING_CONDITION,
      formulaId: vacuumRev.formulaId,
      revisionId: vacuumRev.revisionId,
      solveFormId: 'sf-vac-to-freq',
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [wlBinding],
      conversions,
      missingPaths: [
        {
          solveFormId: 'sf-vac-to-freq',
          title: '确认波长的参考介质',
          displayTex: vacuumRev.displayTex,
          displayText: vacuumRev.displayText,
          requirements: [
            {
              type: 'condition',
              conditionId: 'cond-vac-medium',
              symbol: 'λ',
              label: '参考介质条件',
              promptText: '这是该光的真空波长，还是在某种介质中测得的波长？',
              choices: [
                { value: 'vacuum', label: '真空波长（直接按 f = c / λ₀ 计算）' },
                { value: 'medium', label: '介质中测得的波长（需补充 v_p 或 n）' },
              ],
            },
          ],
        },
      ],
      conflictReasons: [],
      domainErrors: [],
      steps: [],
      notes: '已保留波长与求解目标，确认参考介质前不输出频率数值。',
      numericResult: null,
    };
  }

  // 情况 1：真空波长 -> 真实调用表达式求值器计算 c / w
  if (input.mediumState === 'vacuum') {
    const sf = vacuumRev.solveForms[0]!;
    const env = new Map<string, BoundQuantityValue>([
      [
        'w',
        {
          value: wlConv.canonicalValue,
          dimension: wlConv.dimension,
          semanticCategory: wlConv.semanticCategory,
        },
      ],
      [
        'c',
        {
          value: speedOfLight.value,
          dimension: speedKind.dimension,
          semanticCategory: speedKind.semanticCategory,
        },
      ],
    ]);

    const outcome = evaluateRestrictedExpression(sf.rhs, env, freqKind.dimension);
    if (!outcome.ok) {
      return buildErrorResult(
        vacuumRev.formulaId,
        vacuumRev.revisionId,
        SOLVE_STATUS.INVALID_EXPRESSION,
        outcome.message,
        [wlBinding],
        conversions,
      );
    }

    const formatted = formatSignificant(outcome.value, 4);
    const wlSci = formatSignificant(wlConv.canonicalValue, 4);

    return {
      status: SOLVE_STATUS.COMPUTABLE,
      formulaId: vacuumRev.formulaId,
      revisionId: vacuumRev.revisionId,
      solveFormId: sf.solveFormId,
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [
        wlBinding,
        {
          slotId: speedOfLight.constantId,
          localVarId: 'c',
          displaySymbol: 'c',
          kindId: 'speed',
          rawText: `库内定义常量 (${speedOfLight.source})`,
          rawValue: speedOfLight.value,
          rawUnit: 'm/s',
          canonicalValue: speedOfLight.value,
          canonicalUnitId: 'm/s',
          source: FACT_SOURCE.LIBRARY_CONSTANT,
        },
      ],
      conversions,
      missingPaths: [],
      conflictReasons: [],
      domainErrors: [],
      steps: [
        '① 选择 f = c / λ₀。',
        `② 将 ${input.wavelengthValue} ${wlConv.originalUnitSymbol} 换算为 ${wlSci} m。`,
        `③ 用 c = ${speedOfLight.value} m/s 除以 ${wlSci} m。`,
        `④ 得 f ≈ ${formatted} Hz（保留四位有效数字）。`,
      ],
      notes: vacuumRev.notes,
      numericResult: {
        rawValue: outcome.value,
        formattedValue: formatted,
        significantDigits: 4,
        unitId: 'Hz',
        unitSymbol: 'Hz',
      },
    };
  }

  // 情况 2：介质波长
  const hasVp = input.phaseVelocityValue !== undefined && Number.isFinite(input.phaseVelocityValue);
  const hasN = input.refractiveIndexValue !== undefined && Number.isFinite(input.refractiveIndexValue);

  if (hasVp) {
    const vpUnit = input.phaseVelocityUnit ?? 'm/s';
    const vpConv = registry.convertToCanonical(input.phaseVelocityValue!, vpUnit);
    if (!vpConv.ok) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.OUT_OF_DOMAIN,
        vpConv.reason,
        [wlBinding],
        conversions,
      );
    }
    if (vpConv.dimension.length !== 1 || vpConv.dimension.time !== -1) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.OUT_OF_DOMAIN,
        `相速度单位“${vpUnit}”不是速度量纲。`,
        [wlBinding],
        conversions,
      );
    }
    if (vpConv.canonicalValue <= 0) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.OUT_OF_DOMAIN,
        '介质中相速度 v_p 必须大于 0。',
        [wlBinding],
        conversions,
      );
    }
    const sfVp = mediumRev.solveForms.find((s) => s.solveFormId === 'sf-med-vp')!;
    const env = new Map<string, BoundQuantityValue>([
      ['w', { value: wlConv.canonicalValue, dimension: wlConv.dimension, semanticCategory: wlConv.semanticCategory }],
      ['vp', { value: vpConv.canonicalValue, dimension: vpConv.dimension, semanticCategory: vpConv.semanticCategory }],
    ]);
    const outcome = evaluateRestrictedExpression(sfVp.rhs, env, freqKind.dimension);
    if (!outcome.ok) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.INVALID_EXPRESSION,
        outcome.message,
        [wlBinding],
        conversions,
      );
    }
    const formatted = formatSignificant(outcome.value, 4);
    const vpBinding: VariableBinding = {
      slotId: 'slot-med-vp',
      localVarId: 'vp',
      displaySymbol: 'v_p',
      kindId: 'speed',
      rawText: `${input.phaseVelocityValue} ${vpConv.originalUnitSymbol}`,
      rawValue: input.phaseVelocityValue!,
      rawUnit: vpConv.originalUnitSymbol,
      canonicalValue: vpConv.canonicalValue,
      canonicalUnitId: 'm/s',
      source: FACT_SOURCE.USER_CONFIRMED,
    };
    const allConversions =
      vpConv.originalUnitSymbol === 'm/s'
        ? conversions
        : [
            ...conversions,
            {
              symbol: 'v_p',
              fromValue: input.phaseVelocityValue!,
              fromUnit: vpConv.originalUnitSymbol,
              toValue: vpConv.canonicalValue,
              toUnit: 'm/s',
              note: `将 ${vpConv.originalUnitSymbol} 换算为 m/s`,
            },
          ];

    return {
      status: SOLVE_STATUS.COMPUTABLE,
      formulaId: mediumRev.formulaId,
      revisionId: mediumRev.revisionId,
      solveFormId: sfVp.solveFormId,
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [wlBinding, vpBinding],
      conversions: allConversions,
      missingPaths: [],
      conflictReasons: [],
      domainErrors: [],
      steps: [
        '① 选择 f = v_p / λ。',
        `② 已换算 λ = ${formatSignificant(wlConv.canonicalValue, 4)} m，v_p = ${formatSignificant(vpConv.canonicalValue, 4)} m/s。`,
        `③ 计算 v_p / λ 得 f ≈ ${formatted} Hz。`,
      ],
      notes: mediumRev.notes,
      numericResult: {
        rawValue: outcome.value,
        formattedValue: formatted,
        significantDigits: 4,
        unitId: 'Hz',
        unitSymbol: 'Hz',
      },
    };
  }

  if (hasN) {
    if (input.refractiveIndexValue! <= 0) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.OUT_OF_DOMAIN,
        '相位折射率 n 必须大于 0。',
        [wlBinding],
        conversions,
      );
    }
    const sfN = mediumRev.solveForms.find((s) => s.solveFormId === 'sf-med-n')!;
    const nUnit = registry.resolve('1')!;
    const env = new Map<string, BoundQuantityValue>([
      ['w', { value: wlConv.canonicalValue, dimension: wlConv.dimension, semanticCategory: wlConv.semanticCategory }],
      ['n', { value: input.refractiveIndexValue!, dimension: nUnit.dimension, semanticCategory: nUnit.semanticCategory }],
      ['c', { value: speedOfLight.value, dimension: speedKind.dimension, semanticCategory: speedKind.semanticCategory }],
    ]);
    const outcome = evaluateRestrictedExpression(sfN.rhs, env, freqKind.dimension);
    if (!outcome.ok) {
      return buildErrorResult(
        mediumRev.formulaId,
        mediumRev.revisionId,
        SOLVE_STATUS.INVALID_EXPRESSION,
        outcome.message,
        [wlBinding],
        conversions,
      );
    }
    const formatted = formatSignificant(outcome.value, 4);
    return {
      status: SOLVE_STATUS.COMPUTABLE,
      formulaId: mediumRev.formulaId,
      revisionId: mediumRev.revisionId,
      solveFormId: sfN.solveFormId,
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [
        wlBinding,
        {
          slotId: 'slot-med-n',
          localVarId: 'n',
          displaySymbol: 'n',
          kindId: 'refractive_index',
          rawText: String(input.refractiveIndexValue),
          rawValue: input.refractiveIndexValue!,
          rawUnit: '1',
          canonicalValue: input.refractiveIndexValue!,
          canonicalUnitId: '1',
          source: FACT_SOURCE.USER_CONFIRMED,
        },
        {
          slotId: speedOfLight.constantId,
          localVarId: 'c',
          displaySymbol: 'c',
          kindId: 'speed',
          rawText: `库内定义常量 (${speedOfLight.source})`,
          rawValue: speedOfLight.value,
          rawUnit: 'm/s',
          canonicalValue: speedOfLight.value,
          canonicalUnitId: 'm/s',
          source: FACT_SOURCE.LIBRARY_CONSTANT,
        },
      ],
      conversions,
      missingPaths: [],
      conflictReasons: [],
      domainErrors: [],
      steps: [
        '① 选择 f = c / (n·λ)。',
        `② 已换算 λ = ${formatSignificant(wlConv.canonicalValue, 4)} m，折射率 n = ${input.refractiveIndexValue}。`,
        `③ 计算 c / (n·λ) 得 f ≈ ${formatted} Hz。`,
      ],
      notes: mediumRev.notes,
      numericResult: {
        rawValue: outcome.value,
        formattedValue: formatted,
        significantDigits: 4,
        unitId: 'Hz',
        unitSymbol: 'Hz',
      },
    };
  }

  // 介质波长但既缺 v_p 也缺 n：返回“或”分组缺量提示，且不输出数值
  const missingPaths: MissingPathOption[] = [
    {
      solveFormId: 'sf-med-vp',
      title: '补充该光在介质中的相速度 v_p，用 f = v_p / λ',
      displayTex: 'f = \\frac{v_p}{\\lambda}',
      displayText: 'f = v_p / λ',
      requirements: [
        {
          type: 'quantity',
          slotId: 'slot-med-vp',
          symbol: 'v_p',
          label: '相速度',
          promptText: '补充该光在介质中的相速度 v_p（例如 2.0e8 m/s）',
        },
      ],
    },
    {
      solveFormId: 'sf-med-n',
      title: '补充该频率下的相位折射率 n，用 f = c / (nλ)',
      displayTex: 'f = \\frac{c}{n\\lambda}',
      displayText: 'f = c / (n·λ)',
      requirements: [
        {
          type: 'quantity',
          slotId: 'slot-med-n',
          symbol: 'n',
          label: '相位折射率',
          promptText: '补充该频率下的相位折射率 n（无量纲，例如玻璃约 1.5）',
        },
      ],
    },
  ];

  return {
    status: SOLVE_STATUS.MISSING_QUANTITY,
    formulaId: mediumRev.formulaId,
    revisionId: mediumRev.revisionId,
    solveFormId: null,
    targetSymbol: 'f',
    targetUnitSymbol: 'Hz',
    bindings: [wlBinding],
    conversions,
    missingPaths,
    conflictReasons: [
      '真空波长公式已排除：题干表明波长在介质中测得，不能直接套用 f = c / λ₀。',
    ],
    domainErrors: [],
    steps: [],
    notes: '两条介质求解路径各缺一个物理量，请补充相速度 v_p 或相位折射率 n 中的任意一项。',
    numericResult: null,
  };
}
