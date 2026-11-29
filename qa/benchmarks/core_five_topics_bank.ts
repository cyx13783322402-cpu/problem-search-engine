/**
 * 五大核心高频专题基准题库（共 50 题，每专题 10 题）：
 * 1. beam_quality：光束质量分析（M²、K、BPP、亮度 B、远场 β/PIB/指向稳定性、瑞利长度/焦深、刀口法、Maréchal 斯特列尔比、ISO 11146 双曲线拟合与概念简答）
 * 2. damage_threshold：激光损伤阈值（高斯 d₈₆.₅ 有效面积与峰值通量、平顶能量密度与平均功率链、脉宽平方根正逆定标、S-on-1 点数、线功率密度、1-on-1 最小二乘、点数表工作表与协议简答）
 * 3. eyewear_rating：护目镜等级（UVA/绿光连续 OD、OD 与透过率互转、单脉冲 OD、N^(1/4) 脉冲串修正、玻璃/塑料直径缩比、多步链 OD、EN 207 课件表 1 工作表与选型规范简答）
 * 4. uncertainty_eval：不确定度计算（A 类 u_A、合成 u_c、扩展 U 正逆算、W/mW 多组校准序列 JJF 1059.1 评定、功率计空间不均匀性、半小时稳定性与评定原则简答）
 * 5. laser_safety_class：激光安全等级分类（NOHD 完整式/远场近似/逆算功率、缺条件安全守门、GB/T 7247.1 分级矩阵、1M/2M 光学仪器与外壳联锁、时间基准与双限值、视网膜与紫外危害、工程防护简答）
 */
import type { CalcNumericTarget } from './calc_iteration_bank.ts';

export type CoreFiveTopic =
  | 'beam_quality'
  | 'damage_threshold'
  | 'eyewear_rating'
  | 'uncertainty_eval'
  | 'laser_safety_class';

export interface CoreFiveTopicCase {
  id: string;
  topic: CoreFiveTopic;
  title: string;
  prompt: string;
  numericTargets?: CalcNumericTarget[];
  lidtFitCheck?: {
    points: Array<{ fluence: number; probability: number }>;
    expectedThreshold: number;
    expectedR2Min: number;
  };
  worksheetKind?: 'eyewear_course_table' | 'lidt_course_table';
  statsKind?: 'm2_hyperbola' | 'metrology_uncertainty' | 'power_stability';
  expectGuardNoHighConfNumeric?: boolean;
  conceptCheck?: {
    expectedTopFormulaIds: string[];
    expectedNoteTerms: string[];
    minNoteHits?: number;
    requireTop1?: boolean;
  };
  notes: string;
}

const C_VAC = 299792458;

// 辅助计算 UC06 / UC07 样本标准差与扩展不确定度
const UC06_READINGS = [101.2, 100.8, 101.5, 100.5, 101.0, 101.0];
const UC06_MEAN = UC06_READINGS.reduce((a, b) => a + b, 0) / UC06_READINGS.length;
const UC06_S = Math.sqrt(
  UC06_READINGS.reduce((acc, v) => acc + (v - UC06_MEAN) ** 2, 0) / (UC06_READINGS.length - 1),
);
const UC06_UA = UC06_S / Math.sqrt(UC06_READINGS.length);
const UC06_U = 2 * Math.sqrt(UC06_UA ** 2 + 0.5 ** 2);

const UC07_READINGS_MW = [49.6, 50.1, 49.8, 50.2, 49.8];
const UC07_MEAN_MW = UC07_READINGS_MW.reduce((a, b) => a + b, 0) / UC07_READINGS_MW.length;
const UC07_S_MW = Math.sqrt(
  UC07_READINGS_MW.reduce((acc, v) => acc + (v - UC07_MEAN_MW) ** 2, 0) / (UC07_READINGS_MW.length - 1),
);
const UC07_UA_MW = UC07_S_MW / Math.sqrt(UC07_READINGS_MW.length);
const UC07_U_MW = 3 * Math.sqrt(UC07_UA_MW ** 2 + 0.25 ** 2);

const UC09_READINGS = [50.2, 49.8, 50.5, 49.7, 50.1, 50.3, 49.9, 50.3];
const UC09_MEAN = UC09_READINGS.reduce((a, b) => a + b, 0) / UC09_READINGS.length;
const UC09_S = Math.sqrt(
  UC09_READINGS.reduce((acc, v) => acc + (v - UC09_MEAN) ** 2, 0) / (UC09_READINGS.length - 1),
);
const UC09_STAB = (Math.max(...UC09_READINGS) - Math.min(...UC09_READINGS)) / (2 * UC09_MEAN);

export const CORE_FIVE_TOPICS_BANK: CoreFiveTopicCase[] = [
  // ==================== 1. 光束质量分析（BQ01–BQ10） ====================
  {
    id: 'BQ01',
    topic: 'beam_quality',
    title: '全角发散角求解 M²、传输因子 K 与亮度 B（防 4 倍误差）',
    prompt:
      '某 1064 nm 激光器输出功率 P = 100 W，束腰直径 d₀ = 1.2 mm，远场全角发散角 Θ = 2.0 mrad（全角），求光束质量因子 M²、光束传输因子 K 与激光亮度 B。',
    numericTargets: [
      { label: 'M2', expected: (Math.PI * 1.2e-3 * 2.0e-3) / (4 * 1064e-9) },
      { label: 'K', expected: (4 * 1064e-9) / (Math.PI * 1.2e-3 * 2.0e-3) },
      { label: 'B', expected: (16 * 100) / (Math.PI ** 2 * (1.2e-3) ** 2 * (2.0e-3) ** 2) },
    ],
    notes: 'M² ≈ 1.772, K ≈ 0.5645, B ≈ 2.814e13 W/(m²·sr)',
  },
  {
    id: 'BQ02',
    topic: 'beam_quality',
    title: '由 M² 与束腰半径 ω₀ 求远场半角发散角 θ 与 BPP',
    prompt:
      '已知绿光激光器波长 λ = 532 nm，光束质量因子 M² = 1.8，束腰半径 ω₀ = 0.30 mm，求远场半角发散角 θ 与光束参数乘积 BPP。',
    numericTargets: [
      { label: 'theta', expected: (1.8 * 532e-9) / (Math.PI * 0.3e-3) },
      { label: 'BPP', expected: (1.8 * 532e-9) / Math.PI },
    ],
    notes: 'θ ≈ 1.016 mrad, BPP ≈ 0.3048 mm·mrad',
  },
  {
    id: 'BQ03',
    topic: 'beam_quality',
    title: '2 步链焦面光斑法：由 d₀、f、d_f 联算全角发散角 Θ 与光束质量因子 M²',
    prompt:
      '波长 λ = 1064 nm 激光准直束腰直径 d₀ = 2.0 mm，经焦距 f = 400 mm 透镜聚焦后测得焦面光斑直径 d_f = 0.60 mm，求远场全角发散角 Θ 与光束质量因子 M²。',
    numericTargets: [
      { label: 'Theta', expected: 0.6e-3 / 0.4 },
      { label: 'M2', expected: (Math.PI * 2e-3 * (0.6e-3 / 0.4)) / (4 * 1064e-9) },
    ],
    notes: 'Θ = 1.5 mrad, M² ≈ 2.215',
  },
  {
    id: 'BQ04',
    topic: 'beam_quality',
    title: '含 M² 因子的高斯光束瑞利长度 z_R 与 2 步演化直径 d(z)',
    prompt:
      '波长 λ = 1064 nm 激光束光束质量因子 M² = 2.5，束腰直径 d₀ = 1.6 mm，求其瑞利长度 z_R，并求在距束腰轴向距离 z = 0.80 m 处的演化光束直径 d(z)。',
    numericTargets: [
      { label: 'zR', expected: (Math.PI * (1.6e-3) ** 2) / (4 * 2.5 * 1064e-9) },
      {
        label: 'dz',
        expected:
          1.6e-3 *
          Math.sqrt(1 + (0.8 / ((Math.PI * (1.6e-3) ** 2) / (4 * 2.5 * 1064e-9))) ** 2),
      },
    ],
    notes: 'z_R ≈ 0.7559 m, d(0.8 m) ≈ 2.328 mm',
  },
  {
    id: 'BQ05',
    topic: 'beam_quality',
    title: '2 步链：移动刀口法测入射束宽 → 透镜聚焦焦深 DOF',
    prompt:
      '波长 λ = 1064 nm 激光光束质量因子 M² = 1.5，用刀口法测得入射直径的 84% 位置为 6.4 mm、16% 位置为 3.9 mm，再经焦距 f = 150 mm 透镜聚焦，求入射直径 d₀ 与聚焦焦深 DOF。',
    numericTargets: [
      { label: 'd0', expected: 5.0e-3 },
      { label: 'DOF', expected: ((8 * 1.5 * 1064e-9) / Math.PI) * (0.15 / 5.0e-3) ** 2 },
    ],
    notes: 'd₀ = 2×(6.4-3.9) = 5.0 mm, DOF ≈ 3.658 mm',
  },
  {
    id: 'BQ06',
    topic: 'beam_quality',
    title: '高能激光远场传输评价：PIB 桶中功率占比与远场指向稳定性',
    prompt:
      '高能激光总输出功率 P_total = 4.0 kW，远场衍射桶内实测功率 P_bucket = 3.0 kW；经焦距 f = 600 mm 透镜测量远场光斑质心漂移 Δx = 30 μm，求桶中功率占比 PIB 与远场指向稳定性 θ_drift。',
    numericTargets: [
      { label: 'PIB', expected: 0.75 },
      { label: 'thetaDrift', expected: 30e-6 / 0.6 },
    ],
    notes: 'PIB = 0.75 (75%), θ_drift = 50 μrad',
  },
  {
    id: 'BQ07',
    topic: 'beam_quality',
    title: 'Maréchal 近似由波前 RMS 误差估算远场斯特列尔比 S_R',
    prompt:
      '波长 λ = 1064 nm 的光学谐振腔输出波前均方根误差 σ_w = 50 nm，依据 Maréchal 公式估算远场斯特列尔比 S_R。',
    numericTargets: [
      { label: 'SR', expected: Math.exp(-(((2 * Math.PI * 50e-9) / 1064e-9) ** 2)) },
    ],
    notes: 'S_R ≈ 0.9165',
  },
  {
    id: 'BQ08',
    topic: 'beam_quality',
    title: 'ISO 11146 / GB/T 15175 多位置光束质量双曲线拟合（Markdown 表格）',
    prompt: [
      '采用 GB/T 15175 对 λ = 1064 nm 激光器进行多位置光束质量双曲线拟合，测量数据如下：',
      '| z / m | -0.40 | -0.20 | 0.20 | 0.60 | 0.80 |',
      '|---|---|---|---|---|---|',
      '| d / mm | 1.70 | 1.280625 | 0.80 | 1.280625 | 1.70 |',
    ].join('\n'),
    statsKind: 'm2_hyperbola',
    numericTargets: [
      { label: 'z0', expected: 0.2 },
      { label: 'd0', expected: 0.8e-3 },
      { label: 'Theta', expected: 2.5e-3 },
      { label: 'M2', expected: (Math.PI * 0.8e-3 * 2.5e-3) / (4 * 1064e-9) },
      { label: 'zR', expected: 0.8e-3 / 2.5e-3 },
    ],
    notes: '由 d²(z)=0.64 + 6.25*(z-0.2)² 生成，M² ≈ 1.476, z_R = 0.32 m',
  },
  {
    id: 'BQ09',
    topic: 'beam_quality',
    title: '光束传播拟合：理想扩束不变性与像散光束双主轴测点要求',
    prompt:
      '光束传播拟合中，理想无截断扩束对 BPP 和 M² 有何影响？测量椭圆或像散光束及选取束腰附近与远处采样点时应遵守什么原则？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-beam-propagation-measurement', 'ref-bpp-gaussian-reference'],
      expectedNoteTerms: ['BPP', 'M²', '主轴', '束腰'],
      minNoteHits: 3,
      requireTop1: false,
    },
    notes: 'BPP 与 M² 在理想扩束下不变；像散沿双主轴拟合；束腰与远处均须有测点',
  },
  {
    id: 'BQ10',
    topic: 'beam_quality',
    title: '近场光束质量核心指标：均匀度、光强对比度、波前 RMS/GRMS 与 PSD',
    prompt:
      '近场图像与近场测试中，光强均匀度、光强对比度、热点和裁剪有效口径有什么关系？波前 GRMS 补充表征什么信息？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-near-field-quality-metrics'],
      expectedNoteTerms: ['均匀度', '对比度', 'GRMS', '有效口径'],
      minNoteHits: 3,
      requireTop1: false,
    },
    notes: '覆盖讲义 9.1 近场质量核心参数与口径裁剪约束',
  },

  // ==================== 2. 损伤阈值（DT01–DT10） ====================
  {
    id: 'DT01',
    topic: 'damage_threshold',
    title: '高斯光束 d₈₆.₅ 有效光斑面积与峰值能量密度（防平顶 2 倍误差）',
    prompt:
      '激光损伤测试使用圆形高斯光束，测得 1/e² 光斑直径 d86.5 = 1.2 mm，单脉冲能量 E_p = 18 mJ，求高斯光束有效光斑面积 A_eff 与峰值能量密度 H_max。',
    numericTargets: [
      { label: 'A_eff', expected: (Math.PI * (1.2e-3) ** 2) / 8 },
      { label: 'H_max', expected: (8 * 18e-3) / (Math.PI * (1.2e-3) ** 2) },
    ],
    notes: 'A_eff ≈ 0.5655 mm², H_max ≈ 3.183 J/cm² (31831 J/m²)',
  },
  {
    id: 'DT02',
    topic: 'damage_threshold',
    title: '2 步链：平顶光斑损伤阈值能量密度 + 重复频率 → 单脉冲能量与平均功率',
    prompt:
      '某脉冲激光采用圆形平顶光斑照射样品，光斑直径 d = 2.5 mm，已知损伤阈值能量密度 H = 12 J/cm²，重复频率 f = 20 Hz，求单脉冲能量 E_p 与平均功率 P_avg。',
    numericTargets: [
      { label: 'Ep', expected: 12e4 * ((Math.PI * (2.5e-3) ** 2) / 4) },
      { label: 'Pavg', expected: 12e4 * ((Math.PI * (2.5e-3) ** 2) / 4) * 20 },
    ],
    notes: 'E_p ≈ 0.5890 J, P_avg ≈ 11.78 W',
  },
  {
    id: 'DT03',
    topic: 'damage_threshold',
    title: '脉宽平方根经验定标律正算：由 10 ns 损伤阈值推算 40 ns 阈值',
    prompt:
      '光学薄膜在脉宽 τ₁ = 10 ns 下的激光损伤阈值 H₁ = 15 J/cm²，按脉宽平方根定标律换算至脉冲宽度 τ₂ = 40 ns 下的损伤阈值 H₂。',
    numericTargets: [{ label: 'H2', expected: 30e4 }],
    notes: 'H₂ = 15 × √(40/10) = 30 J/cm² = 3e5 J/m²',
  },
  {
    id: 'DT04',
    topic: 'damage_threshold',
    title: '脉宽平方根定标律逆算：由目标阈值反推所需脉宽 τ₂',
    prompt:
      '某光学元件在脉冲宽度 τ₁ = 8 ns 时损伤阈值为 H₁ = 10 J/cm²，若要求其损伤阈值达到 H₂ = 25 J/cm²，按脉宽平方根定标律反推脉冲宽度 τ₂ 应为多少？',
    numericTargets: [{ label: 'tau2', expected: 8e-9 * (25 / 10) ** 2 }],
    notes: 'τ₂ = 8 × 6.25 = 50 ns',
  },
  {
    id: 'DT05',
    topic: 'damage_threshold',
    title: 'S-on-1 最小测试点数估算（S = 1000）',
    prompt: '按 S-on-1 激光损伤测试脉冲数 S = 1000，估算每个能量台阶的最小测试点数 N_ms。',
    numericTargets: [{ label: 'Nms', expected: 20 }],
    notes: 'N_ms = 5 × (1 + log10(1000)) = 20',
  },
  {
    id: 'DT06',
    topic: 'damage_threshold',
    title: '连续激光损伤阈值表征参量：线功率密度 P / d',
    prompt:
      '连续高功率激光作用光学元件产生热损伤，入射功率 P = 600 W，光斑直径 d = 1.5 mm，求表征连续激光损伤的线功率密度。',
    numericTargets: [{ label: 'linearPower', expected: 600 / 1.5e-3 }],
    notes: 'P/d = 4.0×10⁵ W/m = 4.0 kW/cm',
  },
  {
    id: 'DT07',
    topic: 'damage_threshold',
    title: '1-on-1 损伤概率序列最小二乘线性外推（7 组阶梯点）',
    prompt: '对 7 组 1-on-1 激光损伤测试数据作线性最小二乘拟合，外推零损伤概率阈值 H_th 与拟合优度 R²。',
    lidtFitCheck: {
      points: [
        { fluence: 12, probability: 0 },
        { fluence: 15, probability: 20 },
        { fluence: 18, probability: 40 },
        { fluence: 21, probability: 60 },
        { fluence: 24, probability: 80 },
        { fluence: 27, probability: 100 },
        { fluence: 30, probability: 100 },
      ],
      expectedThreshold: 11.42857,
      expectedR2Min: 0.94,
    },
    notes: '7 点全拟合截距斜率外推阈值 H_th ≈ 11.43 J/cm²',
  },
  {
    id: 'DT08',
    topic: 'damage_threshold',
    title: '损伤阈值课程工作表：Markdown 点数表 + 平顶/高斯对比 + GJB 1487 方法 114',
    prompt: [
      '某激光损伤测试光斑直径 d = 1.0 mm，单脉冲能量为 20 mJ，分别按平顶与高斯脉冲口径计算有效面积与峰值能量密度；同时按 GJB 1487 方法114 已知平顶光斑面积下 E_max(ND) = 16 mJ，E_min(D) = 20 mJ 求 D_th；并按下表完成 1-on-1 零损伤概率外推：',
      '| H / J/cm² | 8 | 10 | 12 | 14 | 16 |',
      '|---|---|---|---|---|---|',
      '| 每档总点数 | 10 | 10 | 10 | 10 | 10 |',
      '| 每档损伤点数 | 0 | 2 | 5 | 8 | 10 |',
    ].join('\n'),
    worksheetKind: 'lidt_course_table',
    numericTargets: [
      { label: 'A_flat', expected: (Math.PI * (1e-3) ** 2) / 4 },
      { label: 'A_gauss', expected: (Math.PI * (1e-3) ** 2) / 8 },
      { label: 'H_flat', expected: 20e-3 / ((Math.PI * (1e-3) ** 2) / 4) },
      { label: 'H_gauss', expected: 20e-3 / ((Math.PI * (1e-3) ** 2) / 8) },
      { label: 'E_th', expected: 18e-3 },
      { label: 'D_th', expected: 18e-3 / ((Math.PI * (1e-3) ** 2) / 4) },
      { label: 'H_th', expected: 8.66667e4 },
    ],
    notes: '覆盖 course_worksheets.ts 中平顶/高斯对比、GJB 1487 方法114 与上升段拟合外推',
  },
  {
    id: 'DT09',
    topic: 'damage_threshold',
    title: 'GB/T 16601 1-on-1 / S-on-1 协议与 GJB 1487 方法 114 口径对比',
    prompt:
      'GB/T 16601 中 1-on-1 与 S-on-1 激光损伤阈值试验协议及采样点距要求与 GJB 1487 端点中值法有何差异？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-lidt-test-protocols'],
      expectedNoteTerms: ['1-on-1', 'S-on-1', '3', '中值'],
      minNoteHits: 3,
      requireTop1: true,
    },
    notes: '点距 > 3d_T、脉冲波动 < 20%、楔角防干涉、线性外推 vs 端点中值',
  },
  {
    id: 'DT10',
    topic: 'damage_threshold',
    title: '损伤光路八大部件、五大在线探测法及阈值可比性条件',
    prompt:
      '激光损伤阈值测试光路包含哪些关键部件？在线显微镜、散射探测、等离子体闪光、光热偏折（热透镜）法各有何特点？比较不同实验室报告的损伤阈值时需核对哪些可比条件？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-lidt-online-comparison', 'ref-lidt-diagnostics-comparability'],
      expectedNoteTerms: ['显微镜', '光热偏折', '有效面积', '脉宽'],
      minNoteHits: 3,
      requireTop1: false,
    },
    notes: '覆盖在线探测优缺点对比及靶面光束诊断可比性要求',
  },

  // ==================== 3. 护目镜等级（EW01–EW10） ====================
  {
    id: 'EW01',
    topic: 'eyewear_rating',
    title: '355 nm 连续紫外激光护目镜平均辐照度与 OD 等级选型',
    prompt:
      '某 355 nm 连续输出紫外激光器，平均功率 P = 6 W，光束直径 d = 4 mm，求照射辐照度 E 并按 UVA 眼 MPE 计算所需护目镜最小光密度 OD。',
    numericTargets: [
      { label: 'E', expected: 6 / ((Math.PI * (4e-3) ** 2) / 4) },
      { label: 'OD', expected: Math.log10(6 / ((Math.PI * (4e-3) ** 2) / 4) / 10) },
    ],
    notes: 'E ≈ 4.775e5 W/m², OD ≈ 4.679 → 应选 OD ≥ 5',
  },
  {
    id: 'EW02',
    topic: 'eyewear_rating',
    title: '532 nm 连续绿光已知 MPE 求照射辐照度与护目镜 OD 等级',
    prompt:
      '波长 532 nm 连续激光器功率 P = 2.0 W，光束直径 d = 2.0 mm，计算照射辐照度 E，并已知人眼最大允许照射量 MPE = 25.4 W/m²，求所需护目镜光密度 OD。',
    numericTargets: [
      { label: 'E', expected: 2 / ((Math.PI * (2e-3) ** 2) / 4) },
      { label: 'OD', expected: Math.log10(2 / ((Math.PI * (2e-3) ** 2) / 4) / 25.4) },
    ],
    notes: 'E ≈ 6.366e5 W/m², OD ≈ 4.399 → 选 OD ≥ 5',
  },
  {
    id: 'EW03',
    topic: 'eyewear_rating',
    title: '护目镜光密度 OD = 6 反算透过率 T',
    prompt: '某 1064 nm 激光防护眼镜在工作波长处标称光密度 OD = 6，计算其激光透过率 T。',
    numericTargets: [{ label: 'T', expected: 1e-6 }],
    notes: 'T = 10^(-6) = 1e-6 (0.0001%)',
  },
  {
    id: 'EW04',
    topic: 'eyewear_rating',
    title: '单脉冲激光护目镜单脉冲能量密度与 OD 等级计算',
    prompt:
      '脉冲激光器单脉冲能量 E_p = 50 mJ，光斑直径 d = 5.0 mm，求单脉冲能量密度 H，并已知单脉冲安全允许照射量 MPE_H = 5.0 × 10⁻³ J/m²，求所需护目镜 OD。',
    numericTargets: [
      { label: 'H', expected: 50e-3 / ((Math.PI * (5e-3) ** 2) / 4) },
      { label: 'OD', expected: Math.log10(50e-3 / ((Math.PI * (5e-3) ** 2) / 4) / 5e-3) },
    ],
    notes: 'H ≈ 2546.5 J/m², OD ≈ 5.707 → 选 OD ≥ 6',
  },
  {
    id: 'EW05',
    topic: 'eyewear_rating',
    title: '重频脉冲护目镜 N^(1/4) 法则等效单脉冲能量密度修正',
    prompt:
      '重频脉冲激光单脉冲能量密度 H = 80 J/m²，脉冲重复频率 ν = 50 Hz，按标准防护时间 T_exp = 5 s 计算护目镜选型用的等效单脉冲能量密度 H′。',
    numericTargets: [{ label: 'H_eq', expected: 80 * (50 * 5) ** 0.25 }],
    notes: 'N = 250, H′ = 80 × 250^(1/4) ≈ 318.0 J/m²',
  },
  {
    id: 'EW06',
    topic: 'eyewear_rating',
    title: 'GB 30863 吸收玻璃材质护目镜光斑直径缩比折算（d = 2.5 mm）',
    prompt:
      '某吸收玻璃材质激光护目镜实际承受辐照度为 E = 500 W/cm²，入射光束直径 d = 2.5 mm，按 GB 30863 吸收玻璃直径缩比公式求等效辐照度 E_eq。',
    numericTargets: [{ label: 'Eeq', expected: 500e4 / 2.5 ** 1.1693 }],
    notes: 'E_eq = 500 W/cm² / 2.5^1.1693 ≈ 171.18 W/cm² (1.712e6 W/m²)',
  },
  {
    id: 'EW07',
    topic: 'eyewear_rating',
    title: '2 步链：激光功率 + 直径 → 实际辐照度 → 塑料材质直径缩比等效辐照度',
    prompt:
      '连续激光功率 P = 150 W，光斑直径 d = 3.0 mm，垂直照射塑料材质激光护目镜，按 GB 30863 塑料直径缩比规则求实际辐照度 E 与等效辐照度 E_eq。',
    numericTargets: [
      { label: 'E', expected: 150 / ((Math.PI * (3e-3) ** 2) / 4) },
      { label: 'Eeq', expected: 150 / ((Math.PI * (3e-3) ** 2) / 4) / 3.0 ** 1.2233 },
    ],
    notes: 'E ≈ 2.122e7 W/m², E_eq ≈ 5.536e6 W/m²',
  },
  {
    id: 'EW08',
    topic: 'eyewear_rating',
    title: '2 步链：355 nm 单脉冲能量 + 重复频率 + 光束直径 → 平均辐照度 E → 护目镜 OD',
    prompt:
      '某 355 nm 重复脉冲紫外激光器单脉冲能量 E_p = 0.5 mJ，重复频率 20 kHz，光束直径 d = 4 mm，求平均辐照度 E 和所需护目镜最小 OD 值。',
    numericTargets: [
      { label: 'E', expected: (0.5e-3 * 20e3) / ((Math.PI * (4e-3) ** 2) / 4) },
      {
        label: 'OD',
        expected: Math.log10((0.5e-3 * 20e3) / ((Math.PI * (4e-3) ** 2) / 4) / 10),
      },
    ],
    notes: 'P_avg = 10 W, E ≈ 7.958e5 W/m², OD ≈ 4.901',
  },
  {
    id: 'EW09',
    topic: 'eyewear_rating',
    title: 'EN 207 护目镜课件表 1 工作表：模式判定、I/R 与 D 列等级及直径修正',
    prompt:
      '用 EN 207 课件表 1 算这束平顶激光的护目镜等级。已知波长 1064 nm，单脉冲能量 10 mJ，脉宽 10 ns，重频 10 Hz，光斑直径 2 mm。',
    worksheetKind: 'eyewear_course_table',
    numericTargets: [
      { label: 'A', expected: (Math.PI * (2e-3) ** 2) / 4 },
      { label: 'H', expected: 10e-3 / ((Math.PI * (2e-3) ** 2) / 4) },
      { label: 'k', expected: 50 ** 0.25 },
      { label: 'E_m', expected: (10e-3 * 10) / ((Math.PI * (2e-3) ** 2) / 4) },
    ],
    notes: '触发 gogglesTableExercise：模式 R、A=3.142 mm²、H=3183 J/m²、k=2.659、E_m=31.83 kW/m²',
  },
  {
    id: 'EW10',
    topic: 'eyewear_rating',
    title: 'GB 30863 / EN 207 护目镜选型四步法、D/I/R/M 模式与 L 等级规范简答',
    prompt:
      '简述 GB 30863 与 EN 207 激光防护镜选型步骤、D/I/R/M 四种工作模式代号对应的脉宽分界、L 等级递进含义以及测试直径偏离 1 mm 时的玻璃与塑料直径修正方法。',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-gb30863-goggles-guide'],
      expectedNoteTerms: ['D', 'I', 'R', 'M', '1.1693', '1.2233'],
      minNoteHits: 4,
      requireTop1: true,
    },
    notes: '覆盖四步法、模式脉宽分界、10 倍递进与直径修正指数',
  },

  // ==================== 4. 不确定度计算（UC01–UC10） ====================
  {
    id: 'UC01',
    topic: 'uncertainty_eval',
    title: 'A 类相对标准不确定度评定与多步链合成（n = 16，s = 0.48%，u_B = 0.16%）',
    prompt:
      '对激光功率计重复测量 n = 16 次，样本标准偏差 s = 0.48%，B 类相对不确定度 u_B = 0.16%，包含因子 k = 2，求 A 类标准不确定度 u_A。',
    numericTargets: [{ label: 'uA', expected: 0.0048 / Math.sqrt(16) }],
    notes: 'u_A = 0.48% / 4 = 0.12% (0.0012)',
  },
  {
    id: 'UC02',
    topic: 'uncertainty_eval',
    title: 'A 类与 B 类相对不确定度合成（u_A = 0.6%，u_B = 0.8%）',
    prompt: '某激光功率计校准中 A 类相对标准不确定度 u_A = 0.6%，B 类相对标准不确定度 u_B = 0.8%，求合成标准不确定度 u_c。',
    numericTargets: [{ label: 'uc', expected: 0.01 }],
    notes: 'u_c = √(0.006² + 0.008²) = 0.01 (1.0%)',
  },
  {
    id: 'UC03',
    topic: 'uncertainty_eval',
    title: '已知相对 u_A、u_B 与包含因子 k = 2 联合求 u_c 与扩展不确定度 U',
    prompt: '激光能量相对测量评定得 A 类相对不确定度 u_A = 0.30%，B 类相对不确定度 u_B = 0.40%，取包含因子 k = 2，求合成标准不确定度 u_c 与扩展不确定度 U。',
    numericTargets: [
      { label: 'uc', expected: 0.005 },
      { label: 'U', expected: 0.01 },
    ],
    notes: 'u_c = 0.50% (0.005), U = 1.00% (0.01)',
  },
  {
    id: 'UC04',
    topic: 'uncertainty_eval',
    title: '由合成标准不确定度 u_c 与包含因子 k 求扩展不确定度 U',
    prompt: '测得激光功率计校准合成标准不确定度 u_c = 1.25%，取包含因子 k = 2，求扩展不确定度 U。',
    numericTargets: [{ label: 'U', expected: 0.025 }],
    notes: 'U = 2 × 1.25% = 2.5% (0.025)',
  },
  {
    id: 'UC05',
    topic: 'uncertainty_eval',
    title: '由校准证书扩展不确定度 U 与包含因子 k 反推标准不确定度 u_c',
    prompt:
      '标准功率计校准证书给出相对扩展不确定度 U = 3.0%，包含因子 k = 2，反求其合成标准不确定度 u_c。',
    numericTargets: [{ label: 'uc', expected: 0.015 }],
    notes: 'u_c = U / k = 1.5% (0.015)',
  },
  {
    id: 'UC06',
    topic: 'uncertainty_eval',
    title: 'JJF 1059.1 功率计校准序列全评定（W 单位，6 组读数，k = 2）',
    prompt:
      '激光功率计校准中标准参考功率 P_ref = 100.0 W，B 类标准不确定度 u_B = 0.50 W，包含因子 k = 2，6 次重复测量读数为 101.2, 100.8, 101.5, 100.5, 101.0, 101.0 W，求测量均值、相对示值误差、A 类不确定度 u_A 与扩展不确定度 U。',
    statsKind: 'metrology_uncertainty',
    numericTargets: [
      { label: 'mean', expected: UC06_MEAN },
      { label: 'relErr', expected: (UC06_MEAN - 100) / 100 },
      { label: 'uA', expected: UC06_UA },
      { label: 'U', expected: UC06_U },
    ],
    notes: 'mean = 101.0 W, relErr = 0.01, u_A ≈ 0.1414 W, U ≈ 1.039 W',
  },
  {
    id: 'UC07',
    topic: 'uncertainty_eval',
    title: 'JJF 1059.1 毫瓦级功率计校准序列评定（mW 单位换算，k = 3）',
    prompt:
      '小功率光电功率计校准，标准参考值 P_ref = 50.0 mW，B 类标准不确定度 u_B = 0.25 mW，取包含因子 k = 3，5 次读数序列 49.6, 50.1, 49.8, 50.2, 49.8 mW，求测量平均值、相对示值误差与扩展不确定度 U。',
    statsKind: 'metrology_uncertainty',
    numericTargets: [
      { label: 'mean_W', expected: UC07_MEAN_MW * 1e-3 },
      { label: 'relErr', expected: (UC07_MEAN_MW - 50.0) / 50.0 },
      { label: 'uA_W', expected: UC07_UA_MW * 1e-3 },
      { label: 'U_W', expected: UC07_U_MW * 1e-3 },
    ],
    notes: '验证毫瓦单位正确缩放：mean = 49.9 mW, relErr = -0.2%, U ≈ 0.822 mW',
  },
  {
    id: 'UC08',
    topic: 'uncertainty_eval',
    title: 'JJG 249-2023 激光功率计接收面空间不均匀性误差计算',
    prompt:
      '激光功率计接收面各点最大读数 102.4 W，最小读数 98.4 W，平均值 100.0 W，求接收面空间不均匀性。',
    numericTargets: [{ label: 'nonunif', expected: 0.04 }],
    notes: 'Δ_U = (102.4 - 98.4) / 100 = 0.04 (4%)',
  },
  {
    id: 'UC09',
    topic: 'uncertainty_eval',
    title: 'GB/T 15175 半小时功率稳定性 8 组数据统计与样本标准差',
    prompt:
      '半小时输出功率不稳定度测试，8 组采样读数 P = 50.2, 49.8, 50.5, 49.7, 50.1, 50.3, 49.9, 50.3 W，求输出功率均值 P̄、样本标准差 s 与功率不稳定度 ΔP_s。',
    statsKind: 'power_stability',
    numericTargets: [
      { label: 'Pmean', expected: UC09_MEAN },
      { label: 's', expected: UC09_S },
      { label: 'stab', expected: UC09_STAB },
    ],
    notes: 'mean = 50.1 W, s ≈ 0.2777 W, ΔP_s ≈ ±0.798%',
  },
  {
    id: 'UC10',
    topic: 'uncertainty_eval',
    title: 'JJF 1059.1 A 类与 B 类不确定度来源、合成及扩展不确定度评定规范',
    prompt:
      '简述 A 类与 B 类不确定度分量、校准证书 U/k 换算、独立来源方差相加与包含因子含义。',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-uncertainty-evaluation'],
      expectedNoteTerms: ['A 类', 'B 类', '校准证书', '包含因子'],
      minNoteHits: 3,
      requireTop1: true,
    },
    notes: '覆盖 A 类统计、B 类证书折算 U/k、方差合成与扩展因子 k',
  },

  // ==================== 5. 激光安全等级分类（LS01–LS10） ====================
  {
    id: 'LS01',
    topic: 'laser_safety_class',
    title: 'GB/T 7247.1 标称眼危害距离 NOHD 完整公式正算（含出射口径 d₀）',
    prompt:
      '某可见光连续激光器输出功率 P = 500 mW，出射孔径光斑直径 d₀ = 2.0 mm，远场全角发散角 Θ = 1.5 mrad（全角），人眼 MPE = 25.4 W/m²，求标称眼危害距离 NOHD。',
    numericTargets: [
      {
        label: 'NOHD',
        expected: (Math.sqrt((4 * 0.5) / (Math.PI * 25.4)) - 2e-3) / 1.5e-3,
      },
    ],
    notes: 'NOHD ≈ (0.1583 - 0.002) / 0.0015 ≈ 104.2 m',
  },
  {
    id: 'LS02',
    topic: 'laser_safety_class',
    title: '标称眼危害距离 NOHD 远场近似计算（忽略初始口径 d₀）',
    prompt:
      '355 nm 连续激光平均输出功率 P = 2.0 W，远场全角发散角 Θ = 2.0 mrad（全角），人眼 MPE = 10 W/m²，忽略初始出射口径按远场近似估算标称眼危害距离 NOHD。',
    numericTargets: [
      { label: 'NOHD', expected: Math.sqrt((4 * 2.0) / (Math.PI * 10)) / 2e-3 },
    ],
    notes: 'NOHD ≈ 252.3 m',
  },
  {
    id: 'LS03',
    topic: 'laser_safety_class',
    title: '由限定标称眼危害距离 NOHD 与出射口径 d₀ 反求激光器最大允许输出功率 P',
    prompt:
      '要求光学实验室内激光器标称眼危害距离不超过 NOHD = 50 m，已知出射光束直径 d₀ = 4.0 mm，远场全角发散角 Θ = 2.0 mrad（全角），人眼 MPE = 25.4 W/m²，反求激光器最大允许输出功率 P。',
    numericTargets: [
      {
        label: 'P',
        expected: (Math.PI * 25.4 * (50 * 2e-3 + 4e-3) ** 2) / 4,
      },
    ],
    notes: 'P = π·MPE·(NOHD·Θ + d₀)² / 4 ≈ 0.2158 W (215.8 mW)',
  },
  {
    id: 'LS04',
    topic: 'laser_safety_class',
    title: '安全守门：仅给波长与功率求 NOHD（缺发散角与 MPE 绝不强算）',
    prompt: '某 1064 nm 激光器输出功率 5 W，求其标称眼危害距离 NOHD。',
    expectGuardNoHighConfNumeric: true,
    notes: '缺少远场全角 Θ 与 MPE 条件，必须拦截不能强算输出数值',
  },
  {
    id: 'LS05',
    topic: 'laser_safety_class',
    title: 'GB/T 7247.1-2024 激光产品 1/1M/2/2M/3R/3B/4 类安全等级限值与 AEL/MPE',
    prompt:
      '依据 GB/T 7247.1-2024 说明激光产品 1 类（Class 1）、2 类（Class 2）、3R 类、3B 类和 4 类（Class 4）的典型连续可见光功率限值，以及可达发射极限 AEL 与最大允许照射量 MPE 的物理区分。',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-gb7247-safety-classes'],
      expectedNoteTerms: ['AEL', 'MPE', '1 mW', '5 mW', '500 mW'],
      minNoteHits: 4,
      requireTop1: true,
    },
    notes: '覆盖 AEL 分类 vs MPE 人员防护及 0.39/1/5/500 mW 典型连续限值',
  },
  {
    id: 'LS06',
    topic: 'laser_safety_class',
    title: '防护外壳联锁降级与 1M/2M 类光学仪器（望远镜/放大镜）观察风险',
    prompt:
      '为何相同的内部激光器配合防护外壳和联锁后可以划分为更低的安全类别？1M 类和 2M 类激光产品在使用望远镜或放大镜等光学仪器观察时为何比裸眼直视更危险？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-gb7247-safety-classes'],
      expectedNoteTerms: ['防护外壳', '联锁', '1M', '2M', '望远镜'],
      minNoteHits: 4,
      requireTop1: true,
    },
    notes: '覆盖外壳限制可达发射以及 1M/2M 收集光学仪器聚光危害',
  },
  {
    id: 'LS07',
    topic: 'laser_safety_class',
    title: '时间基准差异（100 s vs 0.25 s）、蓝光双重限值及脉冲安全分类三重判据',
    prompt:
      '激光安全分类中 Class 1 与 Class 2 的时间基准分别是多少？450~500 nm 蓝光区为何存在双重限值？脉冲激光产品进行安全分类时需同时校验哪三项判据？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-laser-safety-examples', 'ref-gb7247-safety-classes'],
      expectedNoteTerms: ['100 s', '0.25 s', '光化学', '单脉冲'],
      minNoteHits: 3,
      requireTop1: false,
    },
    notes: '覆盖讲义 10.4：100 s/0.25 s 基准、蓝光光化学+热双重限值取严、脉冲三重判据',
  },
  {
    id: 'LS08',
    topic: 'laser_safety_class',
    title: '400~1400 nm 可见与近红外波段视网膜危害三大机理与 NHZ/LTCA 分区',
    prompt:
      '为何 400~1400 nm 可见光与近红外波段最易造成人眼视网膜烧伤？简述激光对生物组织的三大伤害机理以及 NHZ 与激光治疗控制区 LTCA 的关系。',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-vis-nir-laser-hazard', 'ref-gb7247-safety-classes'],
      expectedNoteTerms: ['视网膜', '热危害', '光化学', 'NHZ', 'LTCA'],
      minNoteHits: 4,
      requireTop1: false,
    },
    notes: '覆盖 10⁴~10⁵ 倍屈光聚焦、三大损伤机理及 NHZ/LTCA 安全分区',
  },
  {
    id: 'LS09',
    topic: 'laser_safety_class',
    title: '180~400 nm（UVC/UVB/UVA）紫外激光对角膜、晶状体和皮肤的分段危害',
    prompt:
      '分别简述 UVC（180~280 nm）、UVB（280~315 nm）和 UVA（315~400 nm）三个紫外激光波段对人眼和皮肤造成的典型生物学危害。',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-uv-laser-hazard'],
      expectedNoteTerms: ['光致角膜炎', '红斑', '晶状体', '白内障'],
      minNoteHits: 3,
      requireTop1: true,
    },
    notes: '覆盖讲义表 10.3-2 紫外分段危害',
  },
  {
    id: 'LS10',
    topic: 'laser_safety_class',
    title: 'Class 3B / Class 4 工程防护控制（钥匙开关/联锁/挡板）与非光束风险',
    prompt:
      '针对 3B 类（Class 3B）和 4 类（Class 4）高功率激光产品，除光学护目镜外需采取哪些工程防护措施？激光实验与加工过程中还伴随哪些非光束职业安全风险？',
    conceptCheck: {
      expectedTopFormulaIds: ['ref-gb7247-safety-classes'],
      expectedNoteTerms: ['钥匙开关', '联锁', '挡板', '漫反射', '防火'],
      minNoteHits: 4,
      requireTop1: true,
    },
    notes: '覆盖 3B 钥匙开关、4 类联锁挡板漫反射火灾，以及防电防火防尘防毒气',
  },
];
