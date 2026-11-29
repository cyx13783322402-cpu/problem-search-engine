/**
 * 通用激光测试实验数据统计与拟合工具集（补充 fitLidtLinearLeastSquares）：
 * 1. 样本统计与半小时功率不稳定度（GB/T 15175）
 * 2. 功率/能量计校准与测量不确定度评定（JJF 1059.1 / JJG 249）
 * 3. 光腔衰荡法（CRDS）多组衰荡时间平均反射率与总损耗（ppm）
 * 4. M² 因子多位置光斑直径二次多项式（双曲线）最小二乘拟合（ISO 11146 / GB/T 27666）
 */
import type { DataSeriesFact } from '../../contracts/src/interfaces.ts';
import { UnitRegistry } from './units.ts';

const C_VACUUM = 299792458;

export interface SampleStatsResult {
  ok: boolean;
  n: number;
  mean: number;
  sampleStdDev: number;
  typeAUncertainty: number;
  min: number;
  max: number;
  /** 半小时功率不稳定度（小数形式，如 0.0115 表示 ±1.15%） */
  stabilityRatio: number;
  steps: string[];
}

export function computeSampleStats(values: readonly number[], unitLabel = ''): SampleStatsResult {
  if (values.length === 0) {
    return {
      ok: false,
      n: 0,
      mean: 0,
      sampleStdDev: 0,
      typeAUncertainty: 0,
      min: 0,
      max: 0,
      stabilityRatio: 0,
      steps: ['输入样本为空'],
    };
  }
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const ss = values.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const sampleStdDev = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;
  const typeAUncertainty = sampleStdDev / Math.sqrt(n);
  const stabilityRatio = mean !== 0 ? (max - min) / (2 * Math.abs(mean)) : 0;
  const u = unitLabel ? ` ${unitLabel}` : '';
  return {
    ok: true,
    n,
    mean,
    sampleStdDev,
    typeAUncertainty,
    min,
    max,
    stabilityRatio,
    steps: [
      `① 样本数 n = ${n}，平均值 x̄ = ${mean.toPrecision(5)}${u}，最小值 ${min}${u}，最大值 ${max}${u}。`,
      `② 样本标准差 s = ${sampleStdDev.toPrecision(4)}${u}，A 类标准不确定度 u_A = s / √n = ${typeAUncertainty.toPrecision(4)}${u}。`,
      `③ 不稳定度 ±(x_max - x_min)/(2x̄) = ±${(stabilityRatio * 100).toFixed(2)}%（小数 ${stabilityRatio.toPrecision(4)}）。`,
    ],
  };
}

export interface MetrologyUncertaintyResult {
  ok: boolean;
  n: number;
  mean: number;
  relativeErrorRatio: number;
  sampleStdDev: number;
  typeAUncertainty: number;
  typeBUncertainty: number;
  combinedUncertainty: number;
  expandedUncertainty: number;
  k: number;
  steps: string[];
}

export function evaluateMetrologyUncertainty(
  values: readonly number[],
  refValue: number,
  uB: number,
  k = 2,
  unitLabel = 'W',
): MetrologyUncertaintyResult {
  const base = computeSampleStats(values, unitLabel);
  if (!base.ok || refValue === 0) {
    return {
      ok: false,
      n: 0,
      mean: 0,
      relativeErrorRatio: 0,
      sampleStdDev: 0,
      typeAUncertainty: 0,
      typeBUncertainty: uB,
      combinedUncertainty: 0,
      expandedUncertainty: 0,
      k,
      steps: ['输入样本无效或标准参考值为 0'],
    };
  }
  const relativeErrorRatio = (base.mean - refValue) / refValue;
  const combinedUncertainty = Math.sqrt(base.typeAUncertainty ** 2 + uB ** 2);
  const expandedUncertainty = k * combinedUncertainty;
  return {
    ok: true,
    n: base.n,
    mean: base.mean,
    relativeErrorRatio,
    sampleStdDev: base.sampleStdDev,
    typeAUncertainty: base.typeAUncertainty,
    typeBUncertainty: uB,
    combinedUncertainty,
    expandedUncertainty,
    k,
    steps: [
      `① 测量均值 P̄ = ${base.mean.toPrecision(5)} ${unitLabel}，标准参考值 P_ref = ${refValue} ${unitLabel}，相对示值误差 δ = ${(relativeErrorRatio * 100).toFixed(2)}%（${relativeErrorRatio.toPrecision(4)}）。`,
      `② 样本标准差 s = ${base.sampleStdDev.toPrecision(4)} ${unitLabel}，A 类不确定度 u_A = s/√${base.n} = ${base.typeAUncertainty.toPrecision(4)} ${unitLabel}。`,
      `③ 合成标准不确定度 u_c = √(u_A² + u_B²) = ${combinedUncertainty.toPrecision(4)} ${unitLabel}，取 k = ${k} 得扩展不确定度 U = ${expandedUncertainty.toPrecision(4)} ${unitLabel}。`,
    ],
  };
}

export interface CrdsSeriesResult {
  ok: boolean;
  n: number;
  meanTauSec: number;
  reflectivity: number;
  singleMirrorLoss: number;
  lossPpm: number;
  steps: string[];
}

export function evaluateCrdsSeries(
  tauValuesSec: readonly number[],
  cavityLengthM: number,
): CrdsSeriesResult {
  if (tauValuesSec.length === 0 || cavityLengthM <= 0) {
    return {
      ok: false,
      n: 0,
      meanTauSec: 0,
      reflectivity: 0,
      singleMirrorLoss: 0,
      lossPpm: 0,
      steps: ['衰荡时间序列为空或腔长非正'],
    };
  }
  const meanTauSec = tauValuesSec.reduce((a, b) => a + b, 0) / tauValuesSec.length;
  const singleMirrorLoss = cavityLengthM / (C_VACUUM * meanTauSec);
  const reflectivity = 1 - singleMirrorLoss;
  const lossPpm = singleMirrorLoss * 1e6;
  return {
    ok: true,
    n: tauValuesSec.length,
    meanTauSec,
    reflectivity,
    singleMirrorLoss,
    lossPpm,
    steps: [
      `① 对 ${tauValuesSec.length} 组衰荡时间取平均：τ̄ = ${(meanTauSec * 1e6).toPrecision(5)} μs = ${meanTauSec.toExponential(4)} s。`,
      `② 单镜总损耗 1 - R = L / (c·τ̄) = ${cavityLengthM} / (${C_VACUUM} × ${meanTauSec.toExponential(4)}) ≈ ${singleMirrorLoss.toExponential(4)}（${lossPpm.toFixed(2)} ppm）。`,
      `③ 腔镜平均反射率 R = 1 - (1 - R) ≈ ${(reflectivity * 100).toFixed(5)}%（${reflectivity.toPrecision(7)}）。`,
    ],
  };
}

export interface M2HyperbolaFitResult {
  ok: boolean;
  waistPositionZ0: number;
  waistDiameterD0: number;
  divergenceFullTheta: number;
  m2Factor: number;
  kFactor?: number;
  coefficients?: { A: number; B: number; C: number };
  rayleighLength: number;
  rSquared: number;
  steps: string[];
}

/**
 * ISO 11146 多位置光斑直径二次多项式最小二乘拟合：d²(z) = A + B·z + C·z²
 */
export function fitM2Hyperbola(
  points: ReadonlyArray<{ z: number; d: number }>,
  wavelengthM: number,
): M2HyperbolaFitResult {
  if (points.length < 3 || wavelengthM <= 0) {
    return {
      ok: false,
      waistPositionZ0: 0,
      waistDiameterD0: 0,
      divergenceFullTheta: 0,
      m2Factor: 0,
      rayleighLength: 0,
      rSquared: 0,
      steps: ['多位置双曲线拟合至少需要 3 组 (z, d) 数据且波长须大于 0'],
    };
  }
  // 解 3x3 正规方程 [n, Σz, Σz²; Σz, Σz², Σz³; Σz², Σz³, Σz⁴] [A, B, C]^T = [Σy, Σzy, Σz²y], y = d²
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  let sy = 0, szy = 0, sz2y = 0;
  for (const pt of points) {
    const z = pt.z;
    const y = pt.d * pt.d;
    s0 += 1;
    s1 += z;
    s2 += z * z;
    s3 += z * z * z;
    s4 += z * z * z * z;
    sy += y;
    szy += z * y;
    sz2y += z * z * y;
  }
  const mat = [
    [s0, s1, s2, sy],
    [s1, s2, s3, szy],
    [s2, s3, s4, sz2y],
  ];
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(mat[r]![col]!) > Math.abs(mat[pivot]![col]!)) pivot = r;
    }
    [mat[col], mat[pivot]] = [mat[pivot]!, mat[col]!];
    const div = mat[col]![col]!;
    if (Math.abs(div) < 1e-30) {
      return {
        ok: false,
        waistPositionZ0: 0,
        waistDiameterD0: 0,
        divergenceFullTheta: 0,
        m2Factor: 0,
        rayleighLength: 0,
        rSquared: 0,
        steps: ['正规方程奇异，无法拟合双曲线'],
      };
    }
    for (let c = col; c < 4; c++) mat[col]![c]! /= div;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = mat[r]![col]!;
      for (let c = col; c < 4; c++) mat[r]![c]! -= factor * mat[col]![c]!;
    }
  }
  const A = mat[0]![3]!;
  const B = mat[1]![3]!;
  const C = mat[2]![3]!;
  if (C <= 0) {
    return {
      ok: false,
      waistPositionZ0: 0,
      waistDiameterD0: 0,
      divergenceFullTheta: 0,
      m2Factor: 0,
      rayleighLength: 0,
      rSquared: 0,
      steps: ['拟合二次项系数 C ≤ 0，不构成双曲线光束传输'],
    };
  }
  const d0Sq = A - (B * B) / (4 * C);
  if (d0Sq <= 0) {
    return {
      ok: false,
      waistPositionZ0: 0,
      waistDiameterD0: 0,
      divergenceFullTheta: 0,
      m2Factor: 0,
      rayleighLength: 0,
      rSquared: 0,
      steps: ['拟合束腰平方 ≤ 0'],
    };
  }
  const z0 = -B / (2 * C);
  const d0 = Math.sqrt(d0Sq);
  const thetaFull = Math.sqrt(C);
  const m2 = (Math.PI * d0 * thetaFull) / (4 * wavelengthM);
  const kFactor = m2 > 0 ? 1 / m2 : 0;
  const zR = d0 / thetaFull;
  const meanY = sy / s0;
  let ssTot = 0, ssRes = 0;
  for (const pt of points) {
    const y = pt.d * pt.d;
    const yHat = A + B * pt.z + C * pt.z * pt.z;
    ssTot += (y - meanY) ** 2;
    ssRes += (y - yHat) ** 2;
  }
  const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 1;
  return {
    ok: true,
    waistPositionZ0: z0,
    waistDiameterD0: d0,
    divergenceFullTheta: thetaFull,
    m2Factor: m2,
    kFactor,
    coefficients: { A, B, C },
    rayleighLength: zR,
    rSquared,
    steps: [
      `① z 以 m 计，d² 的观测值为 ${points.map(pt => (pt.d ** 2 * 1e6).toPrecision(5)).join('、')} mm²。拟合 d²=A+Bz+Cz² 得 A=${(A * 1e6).toPrecision(5)} mm²，B=${(B * 1e6).toPrecision(5)} mm²/m，C=${(C * 1e6).toPrecision(5)} mm²/m²（R²=${rSquared.toFixed(4)}）。`,
      `② z₀ = −B/(2C) = ${z0.toPrecision(5)} m，d₀ = √(A−B²/(4C)) = ${(d0 * 1000).toPrecision(5)} mm，远场全角 Θ = √C = ${(thetaFull * 1000).toPrecision(5)} mrad，单侧 z_R = d₀/Θ = ${zR.toPrecision(5)} m，共焦参数为 2z_R。`,
      `③ M² = π·d₀·Θ/(4λ) = ${m2.toPrecision(5)}，K = 1/M² = ${kFactor.toPrecision(5)}，BPP = K_F = d₀Θ/4 = ${(d0 * thetaFull * 2.5e5).toPrecision(5)} mm·mrad。`,
    ],
  };
}

export interface AutoStatsDispatchOutput {
  kind: 'crds' | 'metrology_uncertainty' | 'power_stability' | 'sample_stats' | 'm2_hyperbola' | 'surface_defect' | 'eyewear_course_table' | 'lidt_course_table';
  title: string;
  status?: 'evaluated' | 'missing_input';
  verdict?: string;
  passed?: boolean | null;
  missingInputs?: string[];
  metrics: Array<{ name: string; symbol: string; value: number; unit: string }>;
  steps: string[];
}

/** 根据解析出的 dataSeries 与题干语境自动触发对应统计计算 */
export function autoEvaluateDataSeries(
  seriesList: readonly DataSeriesFact[],
  normalizedText: string,
  scalarPowerFacts: ReadonlyArray<{ value: number; roleHint?: string; symbolHint?: string }>,
  cavityLengthM?: number,
  beamWavelengthM?: number,
  units?: UnitRegistry,
): AutoStatsDispatchOutput[] {
  const outputs: AutoStatsDispatchOutput[] = [];
  const [positions, ...extraPositions] = seriesList.filter((s) => s.label === 'beam_z');
  const [diameters, ...extraDiameters] = seriesList.filter((s) => s.label === 'beam_d');
  if (
    beamWavelengthM && beamWavelengthM > 0 &&
    positions?.unit === 'm' && diameters?.unit === 'm' &&
    extraPositions.length === 0 && extraDiameters.length === 0 &&
    positions.values.length === diameters.values.length && diameters.values.every((d) => d > 0)
  ) {
    const fit = fitM2Hyperbola(positions.values.map((z, i) => ({ z, d: diameters.values[i]! })), beamWavelengthM);
    if (fit.ok) {
      const steps = [...fit.steps];
      if (/15175|式\s*\(22\)|直径.*半径|半径.*直径/.test(normalizedText)) {
        steps.push(`④ 直径 d₀ 与全角 Θ 分别减半为半径 ω₀ 与半角 θ，M² = πω₀θ/λ。以直径平方拟合时，由式（17）–（20）得到 M² = π√(AC−B²/4)/(4λ)。原件式（22）印刷少了分母 4，直套得 ${(4 * fit.m2Factor).toPrecision(5)}，是按定义式结果的 4 倍。`,
          '出处：GB_T 15175-2012_固体激光器主要参数测量方法.pdf，PDF p14–15（印刷 p11–12），式（16）–（22）。');
      }
      if (positions.values.length === 3) steps.push('三组点足以解三个系数，正式测量还需满足相应的采样布置和测点要求。');
      outputs.push({
        kind: 'm2_hyperbola',
        title: '光束质量双曲线拟合',
        metrics: [
          ...Object.entries(fit.coefficients ?? {}).map(([symbol, value]) => ({
            name: '拟合系数 ' + symbol, symbol, value, unit: symbol === 'A' ? 'm²' : symbol === 'B' ? 'm²/m' : 'm²/m²',
          })),
          { name: '束腰位置', symbol: 'z₀', value: fit.waistPositionZ0, unit: 'm' },
          { name: '束腰直径', symbol: 'd₀', value: fit.waistDiameterD0, unit: 'm' },
          { name: '全角发散角', symbol: 'Θ', value: fit.divergenceFullTheta, unit: 'rad' },
          { name: '光束质量因子', symbol: 'M²', value: fit.m2Factor, unit: '1' },
          { name: '光束传输因子', symbol: 'K', value: fit.kFactor ?? (1 / fit.m2Factor), unit: '1' },
          { name: '瑞利长度', symbol: 'z_R', value: fit.rayleighLength, unit: 'm' },
          { name: '光束参数积', symbol: 'BPP', value: fit.waistDiameterD0 * fit.divergenceFullTheta / 4, unit: 'm·rad' },
        ],
        steps,
      });
    }
  }
  for (const ser of seriesList) {
    if (ser.label === 'beam_z' || ser.label === 'beam_d' || ser.label?.startsWith('lidt_')) continue;
    const unitScale =
      ser.unit === 'μs' || ser.unit === 'us'
        ? 1e-6
        : ser.unit === 'ms'
          ? 1e-3
          : ser.unit === 'ns'
            ? 1e-9
            : 1;
    if (ser.label === 'crds_tau' && cavityLengthM && cavityLengthM > 0) {
      const tauSec = ser.values.map((v) => v * unitScale);
      const r = evaluateCrdsSeries(tauSec, cavityLengthM);
      if (r.ok) {
        outputs.push({
          kind: 'crds',
          title: '光腔衰荡法 (CRDS) 多组测量统计',
          metrics: [
            { name: '平均衰荡时间', symbol: 'τ̄', value: r.meanTauSec, unit: 's' },
            { name: '平均反射率', symbol: 'R', value: r.reflectivity, unit: '1' },
            { name: '单镜总损耗', symbol: '1-R', value: r.singleMirrorLoss, unit: '1' },
          ],
          steps: r.steps,
        });
      }
      continue;
    }

    if (/不确定度|示值误差|校准/.test(normalizedText)) {
      const refFact = scalarPowerFacts.find((f) => f.roleHint === 'std' || f.symbolHint === 'P_ref');
      const ubFact = scalarPowerFacts.find((f) => f.roleHint === 'ub' || f.symbolHint === 'u_B');
      const kFact = scalarPowerFacts.find((f) => f.roleHint === 'k_cov');
      const kMatch = normalizedText.match(/(?:包含因子[^0-9]{0,6})?\bk\s*[=为]\s*([1-5](?:\.\d+)?)/i);
      const kVal = kFact?.value ?? (kMatch ? Number(kMatch[1]) : 2);
      if (refFact && ubFact) {
        const seriesUnit = ser.unit ?? 'W';
        const powerUnit = (units ?? UnitRegistry.createDefault()).resolve(seriesUnit);
        const r = powerUnit?.canonicalUnitId === 'W' ? evaluateMetrologyUncertainty(
          ser.values,
          (refFact.value - powerUnit.offsetToCanonical) / powerUnit.scaleToCanonical,
          ubFact.value / powerUnit.scaleToCanonical,
          kVal,
          seriesUnit,
        ) : null;
        if (r?.ok) {
          outputs.push({
            kind: 'metrology_uncertainty',
            title: 'JJF 1059.1 示值校准与不确定度评定',
            metrics: [
              { name: '测量平均值', symbol: 'P̄', value: r.mean, unit: seriesUnit },
              { name: '相对示值误差', symbol: 'δ', value: r.relativeErrorRatio, unit: '1' },
              { name: 'A 类不确定度', symbol: 'u_A', value: r.typeAUncertainty, unit: seriesUnit },
              { name: `扩展不确定度 (k=${kVal})`, symbol: 'U', value: r.expandedUncertainty, unit: seriesUnit },
            ],
            steps: r.steps,
          });
          continue;
        }
      }
    }

    const st = computeSampleStats(ser.values, ser.unit ?? '');
    if (st.ok) {
      outputs.push({
        kind: /不稳定度|稳定/.test(normalizedText) ? 'power_stability' : 'sample_stats',
        title: /不稳定度|稳定/.test(normalizedText) ? '半小时功率稳定性统计' : '实验数据统计',
        metrics: [
          { name: '平均值', symbol: 'P̄', value: st.mean, unit: ser.unit ?? '1' },
          { name: '样本标准差', symbol: 's', value: st.sampleStdDev, unit: ser.unit ?? '1' },
          { name: '功率不稳定度', symbol: 'ΔP_s', value: st.stabilityRatio, unit: '1' },
        ],
        steps: st.steps,
      });
    }
  }
  return outputs;
}
