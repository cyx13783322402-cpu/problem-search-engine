/**
 * 光学元件表面麻点（S）与划痕（B）等级判定及返工检查器（离线规则引擎）。
 * 依据《激光器件及测试技术》第 6.4 节与 GB/T 1185 / MIL-PRF-13830B 等效圆直径准则实现。
 */

export interface ScratchPitEntry {
  /** 该尺寸麻点数量 */
  count: number;
  /** 实测麻点直径 (mm) */
  diameterMm: number;
}

export interface ScratchLineEntry {
  /** 该规格划痕数量 */
  count: number;
  /** 划痕长度 (mm) */
  lengthMm: number;
  /** 划痕等效级数 B（如 40）；若不填则默认未超标，只校核累计长度 */
  grade?: number;
}

export interface ScratchEvaluationInput {
  /** 元件形状：圆形或矩形 */
  shape: 'circle' | 'rectangle';
  /** 圆直径 D，或矩形长边 a (mm) */
  widthMm: number;
  /** 矩形短边 b (mm)（圆形可省略） */
  heightMm?: number;
  /** 图纸要求容许最大麻点级数 S（如 60 对应最大允许直径 0.60 mm） */
  specPitsGrade: number;
  /** 图纸要求容许最大划痕级数 B（如 40） */
  specScratchGrade: number;
  /** 实测麻点列表 */
  pits?: ScratchPitEntry[];
  /** 实测划痕列表 */
  scratches?: ScratchLineEntry[];
}

export interface ScratchEvaluationResult {
  ok: true;
  /** 等效圆直径 D (mm) */
  equivalentDiameterMm: number;
  /** 矩形长宽比（圆形为 1） */
  aspectRatio: number;
  /** 使用的等效直径公式说明 */
  diameterRuleUsed: string;
  /** 容许最大单点麻点直径 (mm) */
  allowedMaxPitDiameterMm: number;
  /** 允许最大麻点数（按每 20 mm 等效直径至多 1 个最高级麻点） */
  allowedMaxPitCount: number;
  /** 允许全部麻点直径之和限值 (mm) */
  allowedTotalPitDiameterSumMm: number;
  /** 实测最大麻点级数 S_measured (= maxDiameterMm * 100) */
  measuredMaxPitGrade: number;
  /** 实测麻点直径之和 (mm) */
  measuredTotalPitDiameterSumMm: number;
  /** 允许最长连续/累计划痕长度 (D / 4, mm) */
  allowedMaxScratchLengthMm: number;
  /** 实测划痕累计总长度 (mm) */
  measuredTotalScratchLengthMm: number;
  /** 是否整体合格 */
  passed: boolean;
  /** 结论标签 */
  verdict: '合格' | '不合格（需返工/重抛）';
  /** 不合格原因列表（若合格则为空） */
  failReasons: string[];
  /** 工程返工与局部修整建议 */
  reworkSuggestion: string;
  /** 完整分步计算与核验过程 */
  steps: string[];
}

/** 计算并判定光学元件表面质量等级（S/B 麻点与划痕） */
export function evaluateScratchRating(
  input: ScratchEvaluationInput,
): ScratchEvaluationResult {
  if (!Number.isFinite(input.widthMm) || input.widthMm <= 0) {
    throw new Error('元件尺寸 widthMm 必须为正数');
  }

  let aspectRatio = 1;
  let equivDiam = input.widthMm;
  let diameterRuleUsed = '圆形元件直接取直径 D';

  if (input.shape === 'rectangle') {
    const rawH = input.heightMm ?? input.widthMm;
    if (!Number.isFinite(rawH) || rawH <= 0) {
      throw new Error('矩形元件短边 heightMm 必须为正数');
    }
    const a = Math.max(input.widthMm, rawH);
    const b = Math.min(input.widthMm, rawH);
    aspectRatio = a / b;
    if (aspectRatio < 5) {
      equivDiam = (a + b) / 2;
      diameterRuleUsed = `矩形长宽比 ${aspectRatio.toFixed(2)} < 5:1，取算术平均等效圆直径 D = (a + b) / 2`;
    } else {
      equivDiam = 2 * Math.sqrt((a * b) / Math.PI);
      diameterRuleUsed = `矩形长宽比 ${aspectRatio.toFixed(2)} ≥ 5:1，取等面积等效圆直径 D = 2√(ab/π)`;
    }
  }

  const allowedMaxPitDiameterMm = input.specPitsGrade / 100;
  const allowedMaxPitCount = Math.max(1, Math.floor(equivDiam / 20));
  // 工程标准通常以单倍或两倍最大允许麻点直径作为累积总和阈值，此处取 N_max * 2 * d_max 的经典 MIL/国标累积限额
  const allowedTotalPitDiameterSumMm = allowedMaxPitCount * 2 * allowedMaxPitDiameterMm;
  const allowedMaxScratchLengthMm = equivDiam / 4;

  const pits = input.pits ?? [];
  const scratches = input.scratches ?? [];

  let measuredMaxPitDiam = 0;
  let measuredMaxGradePitCount = 0;
  let measuredTotalPitDiameterSumMm = 0;
  let totalPitCount = 0;

  for (const p of pits) {
    if (p.count <= 0 || p.diameterMm <= 0) continue;
    totalPitCount += p.count;
    measuredTotalPitDiameterSumMm += p.count * p.diameterMm;
    if (p.diameterMm > measuredMaxPitDiam) {
      measuredMaxPitDiam = p.diameterMm;
    }
    if (p.diameterMm >= allowedMaxPitDiameterMm * 0.999) {
      measuredMaxGradePitCount += p.count;
    }
  }
  const measuredMaxPitGrade = Number((measuredMaxPitDiam * 100).toFixed(2));

  let measuredTotalScratchLengthMm = 0;
  let maxMeasuredScratchGrade = 0;
  for (const s of scratches) {
    if (s.count <= 0 || s.lengthMm <= 0) continue;
    measuredTotalScratchLengthMm += s.count * s.lengthMm;
    if (typeof s.grade === 'number' && s.grade > maxMeasuredScratchGrade) {
      maxMeasuredScratchGrade = s.grade;
    }
  }

  const failReasons: string[] = [];
  if (measuredMaxPitDiam > allowedMaxPitDiameterMm + 1e-9) {
    failReasons.push(
      `实测最大麻点直径 ${measuredMaxPitDiam.toFixed(3)} mm（折合 S=${measuredMaxPitGrade}）超出图纸允许上限 ${allowedMaxPitDiameterMm.toFixed(3)} mm（S=${input.specPitsGrade}）`,
    );
  }
  if (measuredMaxGradePitCount > allowedMaxPitCount) {
    failReasons.push(
      `最高级麻点数量 ${measuredMaxGradePitCount} 个超过容许上限 ${allowedMaxPitCount} 个（按每 20 mm 等效直径限 1 个）`,
    );
  }
  if (measuredTotalPitDiameterSumMm > allowedTotalPitDiameterSumMm + 1e-9) {
    failReasons.push(
      `全部麻点直径累加和 ${measuredTotalPitDiameterSumMm.toFixed(3)} mm 超出总和上限 ${allowedTotalPitDiameterSumMm.toFixed(3)} mm`,
    );
  }
  if (maxMeasuredScratchGrade > input.specScratchGrade) {
    failReasons.push(
      `实测划痕级数 B=${maxMeasuredScratchGrade} 超过容许上限 B=${input.specScratchGrade}`,
    );
  }
  if (measuredTotalScratchLengthMm > allowedMaxScratchLengthMm + 1e-9) {
    failReasons.push(
      `实测划痕累计长度 ${measuredTotalScratchLengthMm.toFixed(3)} mm 超出 D/4 限值 ${allowedMaxScratchLengthMm.toFixed(3)} mm`,
    );
  }

  const passed = failReasons.length === 0;
  const verdict = passed ? '合格' : '不合格（需返工/重抛）';
  const reworkSuggestion = passed
    ? `表面瑕疵均在 ${input.specPitsGrade}/${input.specScratchGrade} 规格允许范围内，无需返工。`
    : failReasons.some((r) => r.includes('D/4') || r.includes('划痕级数'))
      ? '划痕超标：建议重新精磨与局部修抛以消除超限划痕，避免影响激光抗损伤阈值与杂散光控制。'
      : '麻点超标：建议针对局部大麻点或密集麻点区进行重抛返工，或评估可否降级使用于较低等级光路。';

  const steps: string[] = [
    `① 等效圆直径计算：${diameterRuleUsed}，得 D = ${equivDiam.toFixed(2)} mm。`,
    `② 麻点等级与数额限值（S=${input.specPitsGrade}）：最大允许单个麻点直径 d_max = ${input.specPitsGrade} / 100 = ${allowedMaxPitDiameterMm.toFixed(2)} mm；等效直径 ${equivDiam.toFixed(2)} mm 下容许最多 ${allowedMaxPitCount} 个最高级麻点，全部麻点直径累积上限 ${allowedTotalPitDiameterSumMm.toFixed(2)} mm。`,
    `③ 划痕等级与长度限值（B=${input.specScratchGrade}）：单条等效直径内长划痕累计总长度上限为 L_sum ≤ D/4 = ${allowedMaxScratchLengthMm.toFixed(2)} mm。`,
    `④ 实测统计核验：实测麻点共 ${totalPitCount} 个（最大直径 ${measuredMaxPitDiam.toFixed(3)} mm，折合 S=${measuredMaxPitGrade}，直径总和 ${measuredTotalPitDiameterSumMm.toFixed(3)} mm）；实测划痕累计长度 ${measuredTotalScratchLengthMm.toFixed(3)} mm` +
      (maxMeasuredScratchGrade > 0 ? `（最高级数 B=${maxMeasuredScratchGrade}）。` : '。'),
    `⑤ 最终判定：【${verdict}】` + (passed ? ' 满足表面质量指标要求。' : ` 不合格项：${failReasons.join('；')}。${reworkSuggestion}`),
  ];

  return {
    ok: true,
    equivalentDiameterMm: Number(equivDiam.toFixed(4)),
    aspectRatio: Number(aspectRatio.toFixed(4)),
    diameterRuleUsed,
    allowedMaxPitDiameterMm,
    allowedMaxPitCount,
    allowedTotalPitDiameterSumMm: Number(allowedTotalPitDiameterSumMm.toFixed(4)),
    measuredMaxPitGrade,
    measuredTotalPitDiameterSumMm: Number(measuredTotalPitDiameterSumMm.toFixed(4)),
    allowedMaxScratchLengthMm: Number(allowedMaxScratchLengthMm.toFixed(4)),
    measuredTotalScratchLengthMm: Number(measuredTotalScratchLengthMm.toFixed(4)),
    passed,
    verdict,
    failReasons,
    reworkSuggestion,
    steps,
  };
}
