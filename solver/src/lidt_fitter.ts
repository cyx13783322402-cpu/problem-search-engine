/**
 * 1-on-1 激光损伤阈值线性最小二乘拟合器（依据 GB/T 16601.2-2017 与讲义 4.5.1）。
 * 模型：p = a + b * H，令 p = 0 外推零损伤概率阈值 H_th = -a / b。
 */

export interface LidtDataPoint {
  /** 辐照激光能量密度 H_i (如 J/cm^2) */
  fluence: number;
  /** 损伤概率 p_i（支持 0~100 百分数或 0~1 小数） */
  probability: number;
}

export interface LidtFitOptions {
  /** 是否自动将 0~100 的百分数转换为 0~1 小数（默认 true） */
  normalizePercent?: boolean;
  /** 是否剔除 0% 与 100% 饱和端点后再拟合（默认 false，使用全部数据点） */
  excludeSaturated?: boolean;
}

export interface LidtFitResult {
  ok: true;
  pointCount: number;
  usedPoints: Array<{ fluence: number; probabilityRatio: number; probabilityPercent: number }>;
  meanFluence: number;
  meanProbabilityRatio: number;
  sHH: number;
  sHp: number;
  sPP: number;
  /** 斜率 b (dp/dH，基于 0~1 小数概率) */
  slopeB: number;
  /** 截距 a (基于 0~1 小数概率) */
  interceptA: number;
  /** 决定系数 R^2 */
  rSquared: number;
  /** 零损伤概率外推阈值 H_th = -a / b */
  thresholdFluence: number;
  /** 若当前为全点拟合，附带去除 0%/100% 饱和点后的对比参考阈值（不可用时为 null） */
  unsaturatedReferenceThreshold: number | null;
  steps: string[];
}

export interface LidtFitError {
  ok: false;
  message: string;
}

function solveLinearRegression(
  pts: Array<{ fluence: number; p: number }>,
): {
  meanH: number;
  meanP: number;
  sHH: number;
  sHp: number;
  sPP: number;
  b: number;
  a: number;
  r2: number;
  hth: number;
} | { error: string } {
  const n = pts.length;
  if (n < 2) {
    return { error: '线性最小二乘拟合至少需要 2 组有效数据点。' };
  }
  let sumH = 0;
  let sumP = 0;
  for (const pt of pts) {
    if (!Number.isFinite(pt.fluence) || !Number.isFinite(pt.p)) {
      return { error: '输入数据包含非有限实数。' };
    }
    sumH += pt.fluence;
    sumP += pt.p;
  }
  const meanH = sumH / n;
  const meanP = sumP / n;

  let sHH = 0;
  let sHp = 0;
  let sPP = 0;
  for (const pt of pts) {
    const dH = pt.fluence - meanH;
    const dP = pt.p - meanP;
    sHH += dH * dH;
    sHp += dH * dP;
    sPP += dP * dP;
  }

  if (sHH <= 0) {
    return { error: '能量密度方差 S_HH 为 0，无法计算斜率。' };
  }

  const b = sHp / sHH;
  if (b <= 0) {
    return { error: `拟合斜率 b = ${b.toFixed(6)} <= 0，物理上损伤概率应随能量密度增大而升高，无法外推阈值。` };
  }
  const a = meanP - b * meanH;
  const r2 = sPP > 0 ? (sHp * sHp) / (sHH * sPP) : 1;
  const hth = -a / b;

  return { meanH, meanP, sHH, sHp, sPP, b, a, r2, hth };
}

/**
 * 对 1-on-1 激光损伤阈值实测表做线性最小二乘回归并外推零损伤概率阈值。
 */
export function fitLidtLinearLeastSquares(
  points: readonly LidtDataPoint[],
  options: LidtFitOptions = {},
): LidtFitResult | LidtFitError {
  if (!Array.isArray(points) || points.length < 2) {
    return { ok: false, message: '至少需要提供 2 组 (H_i, p_i) 测试数据。' };
  }

  const normalizePercent = options.normalizePercent ?? true;
  const anyGreaterThanOne = points.some((pt) => pt.probability > 1);
  const scaleToRatio = normalizePercent && anyGreaterThanOne ? 0.01 : 1;

  const normalized = points.map((pt) => ({
    fluence: pt.fluence,
    p: pt.probability * scaleToRatio,
    pPercent: pt.probability * (anyGreaterThanOne ? 1 : 100),
  }));

  for (const pt of normalized) {
    if (pt.p < 0 || pt.p > 1) {
      return {
        ok: false,
        message: `损伤概率超出合理范围 [0, 1] 或 [0%, 100%]：${pt.pPercent}%`,
      };
    }
  }

  const targetPts = options.excludeSaturated
    ? normalized.filter((pt) => pt.p > 0 && pt.p < 1)
    : normalized;

  const res = solveLinearRegression(targetPts);
  if ('error' in res) {
    return { ok: false, message: res.error };
  }

  let unsaturatedRef: number | null = null;
  if (!options.excludeSaturated) {
    const unsat = normalized.filter((pt) => pt.p > 0 && pt.p < 1);
    if (unsat.length >= 2) {
      const refRes = solveLinearRegression(unsat);
      if (!('error' in refRes)) {
        unsaturatedRef = refRes.hth;
      }
    }
  }

  const steps: string[] = [
    `① 设线性拟合方程 p = a + b·H（说明：若教材或讲义写作 p = a·H + b，则回归斜率对应 a_教材 = b = ${res.b.toFixed(6)}，截距对应 b_教材 = a = ${res.a.toFixed(6)}；两者零损伤外推公式 H_th = -截距/斜率 完全一致）。`,
    `② 计算均值：H̄ = ${res.meanH.toFixed(4)}，p̄ = ${res.meanP.toFixed(4)}（即 ${(res.meanP * 100).toFixed(2)}%）。`,
    `③ 计算离差平方和与交叉积和：S_HH = Σ(H_i - H̄)² = ${res.sHH.toFixed(4)}，S_Hp = Σ(H_i - H̄)(p_i - p̄) = ${res.sHp.toFixed(4)}。`,
    `④ 求回归斜率与截距：斜率 b = S_Hp / S_HH = ${res.b.toFixed(6)}，截距 a = p̄ - b·H̄ = ${res.a.toFixed(6)}（拟合优度 R² = ${res.r2.toFixed(4)}）。`,
    `⑤ 令零损伤概率 p = 0，外推激光损伤阈值：H_th = -截距 / 斜率 = ${res.hth.toFixed(4)}。`,
  ];

  if (unsaturatedRef !== null) {
    steps.push(
      `⑥ 【参考对比】若剔除 0% 与 100% 饱和端点仅用中间点拟合，H_th ≈ ${unsaturatedRef.toFixed(4)}。`,
    );
  }

  return {
    ok: true,
    pointCount: targetPts.length,
    usedPoints: targetPts.map((pt) => ({
      fluence: pt.fluence,
      probabilityRatio: pt.p,
      probabilityPercent: pt.pPercent,
    })),
    meanFluence: res.meanH,
    meanProbabilityRatio: res.meanP,
    sHH: res.sHH,
    sHp: res.sHp,
    sPP: res.sPP,
    slopeB: res.b,
    interceptA: res.a,
    rSquared: res.r2,
    thresholdFluence: res.hth,
    unsaturatedReferenceThreshold: unsaturatedRef,
    steps,
  };
}
