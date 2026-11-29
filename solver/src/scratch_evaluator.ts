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
    `③ 划痕等级与长度限值（B=${input.specScratchGrade}）：单条等效直径内长划痕累计总长度上限为 L_sum ≤ D/4 = ${allowedMaxScratchLengthMm.toFixed(3)} mm。`,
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

export interface AutoSurfaceDefectOutput {
  kind: 'surface_defect';
  title: string;
  status: 'evaluated' | 'missing_input';
  verdict: '合格' | '不合格（需返工/重抛）' | '缺少输入（暂无法判定）';
  passed: boolean | null;
  missingInputs: string[];
  metrics: Array<{ name: string; symbol: string; value: number; unit: string }>;
  steps: string[];
  evaluation?: ScratchEvaluationResult;
}

function lengthToMm(value: number, unit: string): number {
  switch (unit) {
    case 'cm':
    case '厘米':
      return value * 10;
    case 'm':
    case '米':
      return value * 1000;
    case 'μm':
    case 'um':
    case '微米':
      return value * 1e-3;
    default:
      return value;
  }
}

function parseDefectCount(token: string): number {
  const cnMap: Record<string, number> = {
    一: 1,
    两: 2,
    二: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
    十: 10,
  };
  return cnMap[token] ?? Number(token);
}

/** 从自然语言题干自动解析表面麻点与划痕检验参数并调度专用判定器；缺输入时拒绝武断判合格 */
export function autoEvaluateSurfaceDefects(normalizedText: string): AutoSurfaceDefectOutput | null {
  if (!/麻点|划痕|表面疵病|表面质量(?:要求|指标)/.test(normalizedText)) {
    return null;
  }
  if (!/判定|合格|不合格|返工|重抛|划痕(?:总?长|长度)?限值|容许划痕/.test(normalizedText)) {
    return null;
  }
  if (/下列说法|下列.*正确|(?:\s|^)A\.\s/.test(normalizedText)) {
    return null;
  }

  // 1. 提取几何形状与尺寸 (mm)
  let shape: 'circle' | 'rectangle' | null = null;
  let widthMm: number | undefined;
  let heightMm: number | undefined;

  const rectMul = normalizedText.match(
    /(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)(?=$|[\s,，。；;、）)\]}]|[^a-zA-Z0-9_])/,
  );
  if (rectMul) {
    const v1 = lengthToMm(Number(rectMul[1]), rectMul[2] ?? rectMul[4]!);
    const v2 = lengthToMm(Number(rectMul[3]), rectMul[4]!);
    if (v1 > 0 && v2 > 0) {
      shape = 'rectangle';
      widthMm = Math.max(v1, v2);
      heightMm = Math.min(v1, v2);
    }
  } else {
    const lenRegex = /(?:长边|(?<![波长焦点效条总累容最])长)(?:\s*a)?\s*[=为:：]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)/g;
    let lenMm: number | undefined;
    let lm: RegExpExecArray | null;
    while ((lm = lenRegex.exec(normalizedText)) !== null) {
      const prev = normalizedText.slice(Math.max(0, lm.index - 10), lm.index);
      if (/划痕/.test(prev)) continue;
      lenMm = lengthToMm(Number(lm[1]), lm[2]!);
      break;
    }
    const widMatch = normalizedText.match(
      /(?:短边|(?<![脉线束光带半])宽)(?:\s*b)?\s*[=为:：]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)/,
    );
    const widMm = widMatch ? lengthToMm(Number(widMatch[1]), widMatch[2]!) : undefined;
    if (lenMm && widMm && lenMm > 0 && widMm > 0) {
      shape = 'rectangle';
      widthMm = Math.max(lenMm, widMm);
      heightMm = Math.min(lenMm, widMm);
    } else {
      const circleRegex = /(?:直径|口径|Φ|∅|⌀)\s*D?\s*[=为:：]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)/g;
      let cm: RegExpExecArray | null;
      while ((cm = circleRegex.exec(normalizedText)) !== null) {
        const prev = normalizedText.slice(Math.max(0, cm.index - 12), cm.index);
        const next = normalizedText.slice(cm.index + cm[0].length, cm.index + cm[0].length + 8);
        if (/麻点|等效/.test(prev) || /麻点/.test(next)) continue;
        const dMm = lengthToMm(Number(cm[1]), cm[2]!);
        if (dMm > 0) {
          shape = 'circle';
          widthMm = dMm;
          break;
        }
      }
    }
  }

  // 2. 提取图纸表面质量规格 S/B（如 60/40、40-20）
  let specPitsGrade: number | undefined;
  let specScratchGrade: number | undefined;
  const specMatch = normalizedText.match(
    /(?:表面质量(?:要求|指标|等级)?|光洁度(?:要求|指标)?|要求|图纸|标准|规格|等级)[^。；\n]{0,18}?(\d{1,3})\s*[\/\-—–]\s*(\d{1,3})(?![\d\-—–])/,
  );
  if (specMatch) {
    specPitsGrade = Number(specMatch[1]);
    specScratchGrade = Number(specMatch[2]);
  } else {
    const sMatch = normalizedText.match(/\bS\s*[=为]\s*(\d{1,3})\b/);
    const bMatch = normalizedText.match(/\bB\s*[=为]\s*(\d{1,3})\b/);
    if (sMatch && bMatch) {
      specPitsGrade = Number(sMatch[1]);
      specScratchGrade = Number(bMatch[1]);
    }
  }

  // 3. 提取实测麻点列表
  const pits: ScratchPitEntry[] = [];
  const pitSpans: Array<{ start: number; end: number }> = [];
  const pitCountedRegex =
    /(\d+|[一两二三四五六七八九十])\s*[个处颗]\s*(?:直径\s*(?:为|=)?\s*)?(\d+(?:\.\d+)?)\s*(mm|cm|μm|um|毫米|厘米|微米)\s*(?:的)?\s*麻点/g;
  let pm: RegExpExecArray | null;
  while ((pm = pitCountedRegex.exec(normalizedText)) !== null) {
    const count = parseDefectCount(pm[1]!);
    const diameterMm = lengthToMm(Number(pm[2]), pm[3]!);
    if (count > 0 && diameterMm > 0) {
      pits.push({ count, diameterMm });
      pitSpans.push({ start: pm.index, end: pm.index + pm[0].length });
    }
  }
  const pitBareRegex =
    /(?:麻点\s*直径\s*(?:为|=)?\s*(\d+(?:\.\d+)?)\s*(mm|cm|μm|um|毫米|厘米|微米)|直径\s*(?:为|=)?\s*(\d+(?:\.\d+)?)\s*(mm|cm|μm|um|毫米|厘米|微米)\s*(?:的)?\s*麻点)/g;
  while ((pm = pitBareRegex.exec(normalizedText)) !== null) {
    const start = pm.index;
    const end = start + pm[0].length;
    if (pitSpans.some((sp) => start >= sp.start && end <= sp.end)) continue;
    const rawVal = pm[1] ?? pm[3];
    const rawUnit = pm[2] ?? pm[4];
    const diameterMm = lengthToMm(Number(rawVal), rawUnit!);
    if (diameterMm > 0) {
      pits.push({ count: 1, diameterMm });
    }
  }
  const explicitNoPits = /(?:无|未见|没有)\s*麻点|麻点\s*(?:为\s*)?0\s*个/.test(normalizedText);

  // 4. 提取实测划痕列表
  const scratches: ScratchLineEntry[] = [];
  const scratchSpans: Array<{ start: number; end: number }> = [];
  const scratchLenFirstRegex =
    /(\d+|[一两二三四五六七八九十])\s*条\s*(?:(?:长|短)?划痕)?[^，。；;、,\n()]{0,8}?[\s(（]*(?:长|长度)\s*(?:为|=)?\s*(\d+(?:\.\d+)?)\s*(mm|cm|μm|um|毫米|厘米|微米)(?:[^，。；;、,\n()]{0,12}?(?:(?:级数|等级|B)\s*[=为]?\s*(\d+)|(\d+)\s*[#级号]))?/g;
  let sm: RegExpExecArray | null;
  while ((sm = scratchLenFirstRegex.exec(normalizedText)) !== null) {
    const count = parseDefectCount(sm[1]!);
    const lengthMm = lengthToMm(Number(sm[2]), sm[3]!);
    const gradeStr = sm[4] ?? sm[5];
    const grade = gradeStr ? Number(gradeStr) : undefined;
    if (count > 0 && lengthMm > 0) {
      scratches.push({ count, lengthMm, grade });
      scratchSpans.push({ start: sm.index, end: sm.index + sm[0].length });
    }
  }
  const scratchGradeFirstRegex =
    /(\d+|[一两二三四五六七八九十])\s*条\s*(\d+)\s*[#级号]\s*(?:(?:长|短)?划痕)?[^，。；;、,\n()]{0,6}?[\s(（]*(?:长|长度)\s*(?:为|=)?\s*(\d+(?:\.\d+)?)\s*(mm|cm|μm|um|毫米|厘米|微米)/g;
  while ((sm = scratchGradeFirstRegex.exec(normalizedText)) !== null) {
    const start = sm.index;
    const end = start + sm[0].length;
    if (scratchSpans.some((sp) => start < sp.end && end > sp.start)) continue;
    const count = parseDefectCount(sm[1]!);
    const grade = Number(sm[2]);
    const lengthMm = lengthToMm(Number(sm[3]), sm[4]!);
    if (count > 0 && lengthMm > 0) {
      scratches.push({ count, lengthMm, grade });
    }
  }
  const explicitNoScratches = /(?:无|未见|没有)\s*(?:长|短)?划痕|划痕\s*(?:为\s*)?0\s*条/.test(normalizedText);
  const hasMeasuredDefects = pits.length > 0 || scratches.length > 0 || explicitNoPits || explicitNoScratches;

  // 5. 缺输入检查（拒绝在缺少尺寸、规格或实测疵病数据时武断判“合格”）
  const missingInputs: string[] = [];
  if (!shape || !widthMm) {
    missingInputs.push('元件几何尺寸（矩形长宽或圆形直径）');
  }
  if (specPitsGrade === undefined || specScratchGrade === undefined) {
    missingInputs.push('图纸表面质量规格（如 60/40）');
  }
  if (!hasMeasuredDefects) {
    missingInputs.push('实测麻点或划痕数据');
  }

  if (missingInputs.length > 0) {
    const metrics: Array<{ name: string; symbol: string; value: number; unit: string }> = [];
    const steps: string[] = [];
    if (shape && widthMm) {
      let equivDiam = widthMm;
      let ruleDesc = '圆形元件直接取直径 D';
      if (shape === 'rectangle') {
        const a = Math.max(widthMm, heightMm ?? widthMm);
        const b = Math.min(widthMm, heightMm ?? widthMm);
        const ratio = a / b;
        if (ratio < 5) {
          equivDiam = (a + b) / 2;
          ruleDesc = `矩形长宽比 ${ratio.toFixed(2)} < 5:1，取算术平均等效圆直径 D = (a + b) / 2`;
        } else {
          equivDiam = 2 * Math.sqrt((a * b) / Math.PI);
          ruleDesc = `矩形长宽比 ${ratio.toFixed(2)} ≥ 5:1，取等面积等效圆直径 D = 2√(ab/π)`;
        }
      }
      const lMax = equivDiam / 4;
      metrics.push(
        { name: '等效圆直径', symbol: 'D', value: Number((equivDiam * 1e-3).toPrecision(10)), unit: 'm' },
        { name: '最大容许划痕总长限值', symbol: 'L_max', value: Number((lMax * 1e-3).toPrecision(10)), unit: 'm' },
      );
      steps.push(
        `① 等效圆直径计算：${ruleDesc}，得 D = ${equivDiam.toFixed(2)} mm。`,
        `② 划痕长度限值：L_max = D/4 = ${lMax.toFixed(3)} mm。`,
      );
    }
    const stepNo = steps.length === 0 ? '①' : '③';
    steps.push(
      `${stepNo} 缺少判定所需输入：${missingInputs.join('、')}。暂不给出合格/返工判定，请补全缺失条件或前往“表面麻点与划痕等级计算器”核验。`,
    );
    return {
      kind: 'surface_defect',
      title: '表面麻点与划痕等级自动评估（缺少输入）',
      status: 'missing_input',
      verdict: '缺少输入（暂无法判定）',
      passed: null,
      missingInputs,
      metrics,
      steps,
    };
  }

  const evaluation = evaluateScratchRating({
    shape: shape!,
    widthMm: widthMm!,
    heightMm,
    specPitsGrade: specPitsGrade!,
    specScratchGrade: specScratchGrade!,
    pits,
    scratches,
  });

  return {
    kind: 'surface_defect',
    title: `表面麻点与划痕等级自动评估（${evaluation.verdict}）`,
    status: 'evaluated',
    verdict: evaluation.verdict,
    passed: evaluation.passed,
    missingInputs: [],
    metrics: [
      {
        name: '等效圆直径',
        symbol: 'D',
        value: Number((evaluation.equivalentDiameterMm * 1e-3).toPrecision(10)),
        unit: 'm',
      },
      {
        name: '最大容许划痕总长限值',
        symbol: 'L_max',
        value: Number((evaluation.allowedMaxScratchLengthMm * 1e-3).toPrecision(10)),
        unit: 'm',
      },
      {
        name: '实测划痕累计总长',
        symbol: 'L_sum',
        value: Number((evaluation.measuredTotalScratchLengthMm * 1e-3).toPrecision(10)),
        unit: 'm',
      },
    ],
    steps: evaluation.steps,
    evaluation,
  };
}
