import type { QueryFacts } from '../../contracts/src/interfaces.ts';
import { formatSignificant } from './evaluator.ts';
import { fitLidtLinearLeastSquares } from './lidt_fitter.ts';
import type { AutoStatsDispatchOutput } from './stats_tools.ts';
import type { UnitRegistry } from './units.ts';

const GOGGLES = '20.麻云凤-激光护目镜的选择2022-11-18.pdf';
const GJB_LIDT = 'GJB 1487-1992 激光光学元件测试方法.pdf，PDF p35（印刷 p33），方法114 式（20）–（21）';
const GB_LIDT = 'GB_T 16601.2-2017 激光器和激光相关设备 激光损伤阈值测试方法 第2部分：阈值确定.pdf，PDF p8（印刷 p2），§4.2.4、图1';
const show = (n: number) => formatSignificant(n, 4);

function positiveFact(query: QueryFacts, kind: string): number | undefined {
  const values = new Set(query.facts.flatMap((f) =>
    !f.isTarget && !f.negated && f.kindCandidates.includes(kind) && f.canonicalValue !== undefined && f.canonicalValue > 0
      ? [f.canonicalValue] : [],
  ));
  return values.size === 1 ? values.values().next().value : undefined;
}

function gogglesTableExercise(query: QueryFacts): AutoStatsDispatchOutput | null {
  const text = query.normalizedText;
  if (!/(?:护目镜|防护镜)/.test(text) || !/EN\s*207.*课件/.test(text) || !/平顶/.test(text)) return null;
  const wavelength = positiveFact(query, 'wavelength');
  const energy = positiveFact(query, 'energy');
  const duration = positiveFact(query, 'time');
  const frequency = positiveFact(query, 'frequency');
  const diameter = positiveFact(query, 'diameter');
  if (!wavelength || !energy || !duration || !frequency || !diameter) return null;
  const nm = Math.round(wavelength * 1e12) / 1e3;
  // 本分支只计算核验过的中间波段 I/R 课件口径。
  if (nm < 400 || nm >= 1400 || duration < 1e-9 || duration > 5e-4 || frequency <= 1) return null;
  const area = Math.PI * diameter ** 2 / 4;
  const fluence = energy / area;
  const pulses = frequency * 5;
  const k = pulses ** 0.25;
  const averagePower = energy * frequency;
  const meanIrradiance = averagePower / area;
  const glass = (diameter * 1000) ** 1.1693;
  const plastic = (diameter * 1000) ** 1.2233;
  const level = (value: number, first: number) => {
    for (let n = 1; n <= 10; n++) {
      if (value <= first * 10 ** (n - 1)) return `L${n}`;
    }
    return '超过表1最大等级';
  };
  const pulseLevel = (value: number) => level(value, 0.05);
  const mode = duration <= 1e-6 ? 'R' : 'I';
  const minSpacing = nm < 1050 ? 18e-6 : 50e-6;
  const spacing = 1 / frequency;
  return {
    kind: 'eyewear_course_table',
    title: '护目镜课件表1计算',
    metrics: [
      { name: '平顶光斑面积', symbol: 'A', value: area, unit: 'm²' },
      { name: '单脉冲能量密度', symbol: 'H', value: fluence, unit: 'J/m²' },
      { name: '课堂重复脉冲修正', symbol: 'k', value: k, unit: '1' },
      { name: '平均功率密度', symbol: 'E_m', value: meanIrradiance, unit: 'W/m²' },
    ],
    steps: [
      `① 按课件 PDF p21 模式表，${show(duration * 1e9)} ns 判为 ${mode}。D > 0.25 s，I 为 >1 μs 至 0.25 s，R 为 1 ns 至 1 μs，M < 1 ns。表1的 >315–1400 nm 组把 I/R 合并，脉冲持续时间列为 10⁻⁹ 至 5×10⁻⁴ s。`,
      `② ${show(nm)} nm 选表1的 >315–1400 nm 组。平顶 A = πd²/4 = ${show(area * 1e4)} cm²。H = Q/A = ${show(fluence / 1e4)} J/cm² = ${show(fluence)} J/m²，换算因子为 10⁴。`,
      `③ I/R 列按 H（J/m²）比较，峰值功率密度的单位是 W/m²。表1 I/R 限值为 5×10^(n−3) J/m²，取限值覆盖 H 的最小 n，基本档 ${pulseLevel(fluence)}。`,
      `④ 课堂简化按 T = 5 s、N = fT = ${show(pulses)}、k = N^(1/4) = ${show(k)}，H′ = kH = ${show(k * fluence)} J/m²，I/R 档 ${pulseLevel(k * fluence)}。P_avg = Qf = ${show(averagePower)} W，D 列以 E_m = P_avg/A = ${show(meanIrradiance)} W/m² 对照 10^(n+1)，得 ${level(meanIrradiance, 100)}。分别记录波段、模式和等级，按适用判据核对两项要求。`,
      `⑤ PDF p28 的直径修正是调整表1限值。d 以 mm 计，玻璃 F(d)=d^1.1693=${show(glass)}，塑料 F(d)=d^1.2233=${show(plastic)}。若与上面的课堂 k 同算，I/R 档为玻璃 ${pulseLevel(k * fluence / glass)}、塑料 ${pulseLevel(k * fluence / plastic)}。`,
      `⑥ 依据 PDF p30 表 A.1，1/f = ${show(spacing)} s，T_i = ${show(minSpacing * 1e6)} μs。${spacing > minSpacing ? '本例相邻间隔超过 T_i，应转 A.7 核算。课件未展开 A.7，最终等级无法由这份课件确定。' : '本例间隔未超过 T_i，需按相邻脉冲分组条件校核。'} 上述等级均为课件算例的分项结果。`,
      `出处：${GOGGLES}，PDF p21 模式表、p28 直径修正、p29 表1、p30 A3.3.2 与表 A.1、p31 A3.3.3 与 A4。`,
    ],
  };
}

function lidtCourseExercise(query: QueryFacts, units: UnitRegistry): AutoStatsDispatchOutput | null {
  const text = query.normalizedText;
  const [h, ...extraH] = (query.dataSeries ?? []).filter(s => s.label === 'lidt_h');
  const [total, ...extraTotal] = (query.dataSeries ?? []).filter(s => s.label === 'lidt_total');
  const [damaged, ...extraDamaged] = (query.dataSeries ?? []).filter(s => s.label === 'lidt_damaged');
  if (!/(?:激光损伤|损伤阈值|1-on-1)/i.test(text) || !h || !total || !damaged ||
      extraH.length || extraTotal.length || extraDamaged.length) return null;
  const unit = h.unit;
  if (!unit || h.values.length !== total.values.length || h.values.length !== damaged.values.length ||
      !total.values.every((n, i) => Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(damaged.values[i]) &&
        damaged.values[i]! >= 0 && damaged.values[i]! <= n)) return null;

  const points = h.values.map((fluence, i) => ({ fluence, probability: damaged.values[i]! / total.values[i]! }));
  const risingFit = fitLidtLinearLeastSquares(points, { excludeSaturated: true });
  const output: AutoStatsDispatchOutput = { kind: 'lidt_course_table', title: '激光损伤阈值与点数表', metrics: [], steps: [] };
  const energyPattern = '(\\d+(?:\\.\\d+)?)\\s*(mJ|J|μJ|uJ)\\b';
  const energyFor = (label: string) => {
    const match = text.match(new RegExp(label + energyPattern, 'i'));
    if (!match) return undefined;
    const converted = units.convertToCanonical(Number(match[1]), match[2]!);
    return converted.ok && converted.canonicalValue > 0 ? converted.canonicalValue : undefined;
  };
  const d = positiveFact(query, 'diameter');
  const q = energyFor('单脉冲能量\\s*(?:为|=)?\\s*');
  if (d && q && /平顶/.test(text) && /高斯/.test(text)) {
    const flat = Math.PI * d ** 2 / 4;
    const gauss = flat / 2;
    for (const [name, symbol, area] of [['圆形平顶 d₁₀₀', 'flat', flat], ['圆形高斯 d₈₆.₅（1/e²）', 'gauss', gauss]] as const) {
      const fluence = q / area;
      output.metrics.push({ name: name + '有效面积', symbol: 'A_' + symbol, value: area, unit: 'm²' },
        { name: name + '峰值能量密度', symbol: 'H_' + symbol, value: fluence, unit: 'J/m²' });
      output.steps.push(`${name}：A_eff = πd²/${symbol === 'flat' ? '4' : '8'} = ${show(area * 1e4)} cm²，H_max = Q/A_eff = ${show(fluence / 1e4)} J/cm² = ${show(fluence)} J/m²。`);
    }
    output.steps.push('同一数值直径和脉冲能量下，高斯有效面积为平顶的一半，峰值能量密度为平顶的 2 倍。1 J/cm² = 10⁴ J/m²。');
  }
  const nd = energyFor('E_?\\{?\\\\?max\\s*\\(\\s*ND\\s*\\)\\}?\\s*=\\s*');
  const damage = energyFor('E_?\\{?\\\\?min\\s*\\(\\s*D\\s*\\)\\}?\\s*=\\s*');
  if (d && nd && damage && damage >= nd && /GJB\s*1487/i.test(text) && /平顶.*面积/.test(text)) {
    const eth = (nd + damage) / 2;
    const dth = eth / (Math.PI * d ** 2 / 4);
    output.metrics.push({ name: '端点平均能量', symbol: 'E_th', value: eth, unit: 'J' },
      { name: '方法114阈值', symbol: 'D_th', value: dth, unit: 'J/m²' });
    output.steps.push(`方法114：E_th = (E_max(ND) + E_min(D))/2 = (${show(nd * 1000)} + ${show(damage * 1000)})/2 = ${show(eth * 1000)} mJ。D_th = E_th/A_g，按题定平顶面积得 ${show(dth / 1e4)} J/cm² = ${show(dth)} J/m²。`,
      'E_min(D) 指引起损伤的最小辐射能量，即首次出现损伤的下界。端点中值没有 50% 损伤概率含义。', `出处：${GJB_LIDT}。`);
  }
  output.steps.push(`各档损伤概率按损伤点数除以该档测试点数，顺序为 ${points.map(p => show(p.probability)).join('、')}。`);
  if (risingFit.ok) {
    const { slopeB, interceptA, thresholdFluence } = risingFit;
    const thresholdSI = thresholdFluence * (unit === 'J/cm²' ? 1e4 : 1);
    output.metrics.push({ name: '零概率外推阈值', symbol: 'H_th', value: thresholdSI, unit: 'J/m²' });
    output.steps.push(`对上升段 0 < p < 1 作线性最小二乘拟合，0% / 100% 是饱和锚点。H 以 ${unit} 代入，p = ${show(slopeB)}H ${interceptA < 0 ? '−' : '+'} ${show(Math.abs(interceptA))}。`,
      `令 p = 0，H_th = −截距/斜率 = ${show(thresholdSI / 1e4)} J/cm² = ${show(thresholdSI)} J/m²。`);
  } else {
    output.steps.push(`上升段不足以拟合：${risingFit.message}`);
  }
  output.steps.push(`出处：${GB_LIDT}。标准要求线性外推到零概率，上升段筛选是本题拟合口径。`);
  if (/GJB\s*1487/i.test(text)) {
    output.steps.push('GB/T 16601.2 得到零损伤概率的外推值，GJB 1487 方法114 由两个试验能量端点取中值再除以规定面积。统计定义与试验口径不同，两个结果不可直接平均或互换。');
  }
  return output;
}

export function evaluateCourseWorksheet(query: QueryFacts, units: UnitRegistry): AutoStatsDispatchOutput | null {
  return gogglesTableExercise(query) ?? lidtCourseExercise(query, units);
}
