/**
 * 60 道计算专项压力测试基准库（用于多轮程序迭代前基线评测、定位短板与迭代后对比验收）。
 * 覆盖 6 大类：
 * - A 组（12 题）：逆向反推与单位混用
 * - B 组（14 题）：工程口语（刻线密度/中文单位/脉冲波形/材料等）与新增公式变体
 * - C 组（14 题）：2~3 步跨公式自动链式推导
 * - D 组（8 题）：多小问综合压轴计算题
 * - E 组（6 题）：实验数据表/序列统计拟合计算
 * - F 组（6 题）：抗干扰数字与物理越界/缺失/歧义安全守门题
 */

export type CalcIterationGroup =
  | 'A_inverse'
  | 'B_colloquial'
  | 'C_multistep'
  | 'D_comprehensive'
  | 'E_data_series'
  | 'F_safety_guard';

export interface CalcNumericTarget {
  label: string;
  expected: number;
  /** 默认 3% 相对误差容限 */
  relTol?: number;
  absTol?: number;
}

export interface CalcIterationCase {
  id: string;
  group: CalcIterationGroup;
  title: string;
  prompt: string;
  numericTargets?: CalcNumericTarget[];
  lidtFitCheck?: {
    points: Array<{ fluence: number; probability: number }>;
    expectedThreshold: number;
    expectedR2Min: number;
  };
  m2FitCheck?: {
    points: Array<{ z: number; d: number }>;
    wavelengthM: number;
    expectedM2: number;
    expectedD0: number;
  };
  /** true 表示题干存在缺参、超定义域或角色未明歧义，禁止 Top-5 给出高置信度错误数值 */
  expectGuardNoHighConfNumeric?: boolean;
  notes: string;
}

const C_VAC = 299792458;
const H_PLANCK = 6.62607015e-34;

export const CALC_ITERATION_BANK: CalcIterationCase[] = [
  // ==================== A 组：逆向反推与单位混用（12 题） ====================
  {
    id: 'A01',
    group: 'A_inverse',
    title: '已知 M²、λ、d₀ 反求远场发散全角 Θ',
    prompt: '某激光器波长 λ = 1064 nm，束腰直径 d₀ = 2.0 mm，已知光束质量因子 M² = 1.6，求其远场发散全角 Θ。',
    numericTargets: [{ label: 'Theta', expected: (4 * 1.6 * 1064e-9) / (Math.PI * 2e-3) }],
    notes: 'Θ = 4·M²·λ / (π·d₀) ≈ 1.0837 mrad',
  },
  {
    id: 'A02',
    group: 'A_inverse',
    title: '已知 M²、λ、半角发散角 θ 反求束腰直径 d₀',
    prompt: '波长 λ = 532 nm 的激光器远场半角发散角 θ = 0.5 mrad，测得光束质量因子 M² = 1.2，反算其束腰直径 d₀。',
    numericTargets: [{ label: 'd0', expected: (2 * 1.2 * 532e-9) / (Math.PI * 0.5e-3) }],
    notes: 'd₀ = 2·M²·λ / (π·θ) ≈ 0.8128 mm',
  },
  {
    id: 'A03',
    group: 'A_inverse',
    title: '已知 BPP 与半角发散角 θ 反求束腰半径 ω₀',
    prompt: '某光纤激光器光束参数乘积 BPP = 1.8 mm·mrad，远场半角发散角 θ = 3.0 mrad，求其束腰半径 ω₀。',
    numericTargets: [{ label: 'w0', expected: 1.8e-6 / 3.0e-3 }],
    notes: 'ω₀ = BPP / θ = 0.6 mm',
  },
  {
    id: 'A04',
    group: 'A_inverse',
    title: '已知远场全角发散角 Θ 与焦面光斑直径 df 反求聚焦透镜焦距 f',
    prompt: '采用透镜聚焦法测得激光焦面光斑直径 d_f = 0.40 mm，已知激光远场发散全角 Θ = 2.0 mrad，反推聚焦透镜焦距 f。',
    numericTargets: [{ label: 'f', expected: 0.4e-3 / 2.0e-3 }],
    notes: 'f = d_f / Θ = 0.2 m (200 mm)',
  },
  {
    id: 'A05',
    group: 'A_inverse',
    title: '已知高斯 d86.5 光斑直径与损伤阈值能量密度反求最大单脉冲能量',
    prompt: '高反膜损伤阈值实验中使用高斯 1/e² 光斑直径 d86.5 = 0.8 mm，表面耐受能量密度 H = 10 J/cm²，反求允许的单脉冲能量 E_p。',
    numericTargets: [{ label: 'Ep', expected: 10e4 * ((Math.PI * Math.pow(0.8e-3, 2)) / 8) }],
    notes: 'E_p = H · π d86.5² / 8 ≈ 25.13 mJ',
  },
  {
    id: 'A06',
    group: 'A_inverse',
    title: '已知平均功率与重频反求单脉冲能量',
    prompt: '某准连续脉冲激光器平均输出功率 P = 60 W，脉冲重复频率 f_rep = 20 kHz，求其单脉冲能量 E_p。',
    numericTargets: [{ label: 'Ep', expected: 60 / 20000 }],
    notes: 'E_p = P_avg / f_rep = 3 mJ',
  },
  {
    id: 'A07',
    group: 'A_inverse',
    title: '已知平均功率与单脉冲能量反求重复频率',
    prompt: '脉冲激光器平均输出功率为 40 W，测得单脉冲能量 E_p = 2.0 mJ，反求脉冲重复频率 f_rep。',
    numericTargets: [{ label: 'frep', expected: 40 / 2e-3 }],
    notes: 'f_rep = P_avg / E_p = 20 kHz',
  },
  {
    id: 'A08',
    group: 'A_inverse',
    title: '已知峰值功率与脉宽反求单脉冲能量',
    prompt: '某调 Q 纳秒脉冲激光峰值功率 P_peak = 2.5 MW，脉冲宽度 τ = 8 ns，求单脉冲能量 E_p。',
    numericTargets: [{ label: 'Ep', expected: 2.5e6 * 8e-9 }],
    notes: 'E_p = P_peak · τ = 20 mJ',
  },
  {
    id: 'A09',
    group: 'A_inverse',
    title: '已知护目镜光密度 OD 反求透射率 T',
    prompt: '某 1064 nm 激光防护眼镜的标称光密度 OD = 5，求其对应透射率 T。',
    numericTargets: [{ label: 'T', expected: 1e-5 }],
    notes: 'T = 10^(-OD) = 1e-5 (0.001%)',
  },
  {
    id: 'A10',
    group: 'A_inverse',
    title: '已知布儒斯特角反求介质折射率 n₂',
    prompt: '线偏振光从空气（n₁ = 1.0）斜入射未知光学窗口片，测得反射 p 偏振光消光时的布儒斯特角 θ_B = 56.31°，求该窗口片的折射率 n₂。',
    numericTargets: [{ label: 'n2', expected: Math.tan((56.31 * Math.PI) / 180) }],
    notes: 'n₂ = n₁ · tan(56.31°) ≈ 1.500',
  },
  {
    id: 'A11',
    group: 'A_inverse',
    title: '已知 F-P 空气腔自由光谱区 FSR 反求腔长 L',
    prompt: '空气介质（n = 1.0）法布里-珀罗谐振腔的自由光谱区 FSR = 1.5 GHz，反算谐振腔腔长 L。',
    numericTargets: [{ label: 'L', expected: C_VAC / (2 * 1.0 * 1.5e9) }],
    notes: 'L = c / (2n·FSR) ≈ 0.09993 m (10 cm)',
  },
  {
    id: 'A12',
    group: 'A_inverse',
    title: '已知反射波前误差反推表面面形误差 Δh',
    prompt: '干涉仪测得某平面高反镜正入射反射波前误差 ΔW = 80 nm，反算其镜面表面面形误差 Δh。',
    numericTargets: [{ label: 'dh', expected: 40e-9 }],
    notes: 'Δh = ΔW / 2 = 40 nm',
  },

  // ==================== B 组：工程口语与新公式变体（14 题） ====================
  {
    id: 'B01',
    group: 'B_colloquial',
    title: '光栅刻线密度（600 线/mm）Littrow 闪耀角',
    prompt: '刻线密度为 600 线/mm 的闪耀光栅在 1 级（m = 1）条件下对 1064 nm 激光作利特罗 (Littrow) 自准直入射，求闪耀角 θ_L。',
    numericTargets: [{ label: 'thetaL', expected: Math.asin(1064e-9 / (2 * (1 / 600e3))) }],
    notes: 'd = 1/600 mm ≈ 1.6667 μm，θ_L = asin(1064e-9 / (2d)) ≈ 0.325 rad',
  },
  {
    id: 'B02',
    group: 'B_colloquial',
    title: '纯中文单位混写（微米/毫弧度）计算 M²',
    prompt: '一束波长 0.5 微米的激光，束腰直径为 1.2 毫米，远场半角发散角为 2 毫弧度，求光束质量因子 M²。',
    numericTargets: [{ label: 'M2', expected: (Math.PI * 1.2e-3 * 2e-3) / (2 * 0.5e-6) }],
    notes: 'M² = π·1.2e-3·2e-3 / (2·0.5e-6) ≈ 7.5398',
  },
  {
    id: 'B03',
    group: 'B_colloquial',
    title: 'sech² 脉冲波形二阶自相关脉宽反卷积',
    prompt: '利用二阶强度自相关仪测得 sech² 脉冲波形飞秒激光的自相关迹半高全宽 τ_ac = 120 fs，求反卷积后的真实脉冲宽度 τ_p。',
    numericTargets: [{ label: 'tauP', expected: 0.6482 * 120e-15 }],
    notes: 'τ_p = 0.6482 · 120 fs ≈ 77.78 fs',
  },
  {
    id: 'B04',
    group: 'B_colloquial',
    title: 'sech² 变换极限脉冲时间带宽积计算光谱带宽',
    prompt: '某双曲正割（sech²）波形傅里叶变换极限飞秒脉冲宽度 Δτ = 80 fs，依据时间带宽积求其光谱频率带宽 Δν。',
    numericTargets: [{ label: 'dNu', expected: 0.315 / 80e-15 }],
    notes: 'Δν = 0.315 / 80 fs = 3.9375 THz',
  },
  {
    id: 'B05',
    group: 'B_colloquial',
    title: 'GB 30863 塑料材质护目镜直径缩比等效辐照度',
    prompt: '某塑料材质激光防护眼镜实际承受辐照度为 200 W/cm²，入射激光光束直径 d = 3 mm，按 GB 30863 塑料直径缩比公式求等效辐照度 E_eq。',
    numericTargets: [{ label: 'Eeq', expected: 200e4 * Math.pow(3, 1.2233) }],
    notes: 'E_eq = 200 W/cm² · 3^1.2233 ≈ 766.49 W/cm² (7.665e6 W/m²)',
  },
  {
    id: 'B06',
    group: 'B_colloquial',
    title: 'LIDT 脉宽压缩方向平方根定标律',
    prompt: '某融石英光学膜层在初始脉宽 τ₁ = 20 ns 下测得初始损伤阈值 H₁ = 18 J/cm²，当脉冲宽度缩短至目标脉宽 τ₂ = 5 ns 时，估算目标损伤阈值 H₂。',
    numericTargets: [{ label: 'H2', expected: 18e4 * Math.sqrt(5 / 20) }],
    notes: 'H₂ = 18 · √(5/20) = 9 J/cm² = 90000 J/m²',
  },
  {
    id: 'B07',
    group: 'B_colloquial',
    title: '反斯托克斯拉曼散射波数频移计算',
    prompt: '采用激发光波长 λ₀ = 785 nm 激光照射晶体样品，测得拉曼散射光波长 λ_s = 735 nm，求拉曼频移波数 Δν̃。',
    numericTargets: [{ label: 'shift', expected: Math.abs(1 / 785e-9 - 1 / 735e-9) }],
    notes: 'Δν̃ = |1/785nm - 1/735nm| ≈ 86655.4 m⁻¹ (866.55 cm⁻¹)',
  },
  {
    id: 'B08',
    group: 'B_colloquial',
    title: '双腔镜等反射率谐振腔阈值增益系数',
    prompt: '固体激光谐振腔腔长 L = 60 cm，内部损耗系数 α = 0.0015 cm⁻¹，两腔镜等反射率 R₁ = R₂ = 0.96，求阈值增益系数 g_th。',
    numericTargets: [{ label: 'gth', expected: 0.15 - Math.log(0.96) / 0.6 }],
    notes: 'g_th = 0.15 - ln(0.96)/0.6 ≈ 0.2180 m⁻¹',
  },
  {
    id: 'B09',
    group: 'B_colloquial',
    title: '含内损介质谐振腔光子寿命 τ_c',
    prompt: 'Nd:YAG 介质谐振腔折射率 n = 1.82，腔长 L = 10 cm，内部损耗系数 α = 0.003 cm⁻¹，两腔镜反射率分别为 R₁ = 0.999 和 R₂ = 0.92，求腔内光子寿命 τ_c。',
    numericTargets: [
      {
        label: 'tauC',
        expected: (1.82 * 0.1) / (C_VAC * (0.3 * 0.1 - Math.log(0.999 * 0.92) / 2)),
      },
    ],
    notes: 'τ_c ≈ 8.404 ns',
  },
  {
    id: 'B10',
    group: 'B_colloquial',
    title: '单面透射波前误差计算',
    prompt: '折射率 n = 1.52 的 BK7 玻璃窗口单面表面面形误差 Δh = 40 nm，求正入射单面透射波前误差 ΔW。',
    numericTargets: [{ label: 'dW', expected: (1.52 - 1) * 40e-9 }],
    notes: 'ΔW = (1.52 - 1) · 40 nm = 20.8 nm',
  },
  {
    id: 'B11',
    group: 'B_colloquial',
    title: '功率计校准负向非线性度误差',
    prompt: '依据 JJG 249 检定激光功率计，在某校准点线性拟合预期功率 P_fit = 200 W，仪器实测示值功率为 195 W，求该点的测量非线性度误差 Δ_N。',
    numericTargets: [{ label: 'nlErr', expected: (195 - 200) / 200 }],
    notes: 'Δ_N = -0.025 (-2.5%)',
  },
  {
    id: 'B12',
    group: 'B_colloquial',
    title: 'GW 级主脉冲与背景功率时间对比度',
    prompt: '某拍瓦前端激光主脉冲峰值功率 P_peak = 50 GW，前脉冲底座背景功率 P_bg = 5 W，求脉冲时间对比度 C_t。',
    numericTargets: [{ label: 'Ct', expected: 50e9 / 5 }],
    notes: 'C_t = 1e10 (100 dB)',
  },
  {
    id: 'B13',
    group: 'B_colloquial',
    title: 'S-on-1 最小测试点数估算（S = 1000）',
    prompt: '按 GB/T 16601.2 进行 S-on-1 激光损伤阈值实验，设定每个点位累积脉冲数 S = 1000，估算每个能量台阶的最小测试点数 N_ms。',
    numericTargets: [{ label: 'Nms', expected: 20 }],
    notes: 'N_ms = 5·(1 + lg 1000) = 20',
  },
  {
    id: 'B14',
    group: 'B_colloquial',
    title: '旋转窗台四界面腔损耗比较法求高反率',
    prompt: '利用谐振腔损耗比较法测量高反镜，已知旋转窗台单界面损耗 L = 0.0005，求待测反射率 R。',
    numericTargets: [{ label: 'R', expected: Math.pow(1 - 0.0005, 4) }],
    notes: 'R = (1 - 0.0005)^4 ≈ 0.9980015',
  },

  // ==================== C 组：2~3 步跨公式链式推导（14 题） ====================
  {
    id: 'C01',
    group: 'C_multistep',
    title: '2 步链：Senarmont 1/4 波片法 -> 总光程差 δ -> 内部机械应力 σ',
    prompt: '使用 Senarmont 1/4 波片法在 λ = 632.8 nm 测得厚度 8 mm 的玻璃样品检偏器消光转角 γ = 22.5°，应力光系数 B = 3.2 × 10⁻¹² m²/N，求光程差 δ 及内部机械应力 σ。',
    numericTargets: [
      { label: 'delta', expected: (632.8e-9 * 22.5) / 180 },
      { label: 'sigma', expected: ((632.8e-9 * 22.5) / 180) / (3.2e-12 * 8e-3) },
    ],
    notes: 'δ = 79.1 nm；σ = δ / (B·l) ≈ 3.0898 MPa',
  },
  {
    id: 'C02',
    group: 'C_multistep',
    title: '3 步链：刀口位置差 -> d86.5 -> 高斯有效面积 -> 峰值能量密度 H',
    prompt: '移动刀口法测得高斯光束 84% 位置与 16% 位置差 Δx = 0.4 mm，单脉冲能量 E_p = 5 mJ，求高斯光束直径 d86.5 与峰值能量密度 H。',
    numericTargets: [
      { label: 'd865', expected: 0.8e-3 },
      { label: 'H', expected: 5e-3 / ((Math.PI * Math.pow(0.8e-3, 2)) / 8) },
    ],
    notes: 'd86.5 = 2·Δx = 0.8 mm；A_eff = πd²/8；H = E_p / A_eff ≈ 19894.37 J/m²',
  },
  {
    id: 'C03',
    group: 'C_multistep',
    title: '2 步链：脉冲去卷积真实脉宽 -> 峰值功率 P_peak 与占空比 D',
    prompt: '探测系统自身响应时间 τ_sys = 3 ns，示波器测得脉冲实测脉宽 τ_meas = 5 ns，单脉冲能量 E_p = 4 mJ，重复频率 f_rep = 1 kHz，求去卷积真实脉宽 τ_actual、峰值功率 P_peak 与占空比 D。',
    numericTargets: [
      { label: 'tauActual', expected: 4e-9 },
      { label: 'Ppeak', expected: 4e-3 / 4e-9 },
      { label: 'Duty', expected: 4e-9 * 1e3 },
    ],
    notes: 'τ = 4 ns；P_peak = 1 MW；D = 4e-6',
  },
  {
    id: 'C04',
    group: 'C_multistep',
    title: '3 步链：单脉冲能量 + 重频 -> 平均功率 -> 平均辐照度 -> 护目镜 OD',
    prompt: '532 nm 调 Q 激光单脉冲能量 E_p = 2 mJ，重复频率 5 kHz，光束直径 d = 2 mm，已知眼安全 MPE = 1 mW/cm²，求平均输出功率 P、平均辐照度 E 及护目镜所需最小 OD 值。',
    numericTargets: [
      { label: 'Pavg', expected: 10 },
      { label: 'E', expected: 10 / ((Math.PI * Math.pow(2e-3, 2)) / 4) },
      { label: 'OD', expected: Math.log10((10 / ((Math.PI * Math.pow(2e-3, 2)) / 4)) / 10) },
    ],
    notes: 'P = 10 W；E ≈ 3.183e6 W/m²；OD ≈ 5.503',
  },
  {
    id: 'C05',
    group: 'C_multistep',
    title: '2 步链：功率 + 直径 -> 辐照度 -> 吸收玻璃直径缩比等效辐照度',
    prompt: '连续激光功率 P = 200 W，光斑直径 d = 4 mm，照射吸收玻璃激光护目镜，按 GB 30863 直径缩比公式先求实际辐照度 E 并换算等效辐照度 E_eq。',
    numericTargets: [
      { label: 'E', expected: 200 / ((Math.PI * Math.pow(4e-3, 2)) / 4) },
      { label: 'Eeq', expected: (200 / ((Math.PI * Math.pow(4e-3, 2)) / 4)) * Math.pow(4, 1.1693) },
    ],
    notes: 'E ≈ 1.5915e7 W/m²；E_eq ≈ 8.051e7 W/m²',
  },
  {
    id: 'C06',
    group: 'C_multistep',
    title: '2 步链：F-P 腔长 + 等反射率 -> FSR + 精细度 F -> 纵模线宽 FWHM',
    prompt: '空气（n = 1.0）F-P 谐振腔腔长 L = 30 cm，两腔镜等反射率 R = 0.99，求自由光谱区 FSR、精细度 F 及纵模线宽 FWHM。',
    numericTargets: [
      { label: 'FSR', expected: C_VAC / (2 * 0.3) },
      { label: 'F', expected: (Math.PI * Math.sqrt(0.99)) / 0.01 },
      { label: 'FWHM', expected: (C_VAC / (2 * 0.3)) / ((Math.PI * Math.sqrt(0.99)) / 0.01) },
    ],
    notes: 'FSR ≈ 499.65 MHz；F ≈ 312.59；FWHM ≈ 1.598 MHz',
  },
  {
    id: 'C07',
    group: 'C_multistep',
    title: '3 步链：焦距 + 焦面直径 + 束腰半径 + 波长 -> 发散全角 -> M² -> 瑞利长度 zR',
    prompt: '波长 λ = 1064 nm 激光束腰半径 ω₀ = 1.0 mm，经焦距 f = 400 mm 透镜聚焦在焦平面处测得光斑直径 d_f = 0.4 mm，求远场发散全角 Θ、光束质量因子 M² 与瑞利长度 z_R。',
    numericTargets: [
      { label: 'Theta', expected: 0.4e-3 / 0.4 },
      { label: 'M2', expected: (Math.PI * 2e-3 * (0.4e-3 / 0.4)) / (4 * 1064e-9) },
      { label: 'zR', expected: 2e-3 / (0.4e-3 / 0.4) },
    ],
    notes: 'Θ = 1 mrad；M² ≈ 1.4763；z_R = 2.0 m',
  },
  {
    id: 'C08',
    group: 'C_multistep',
    title: '3 步链：单脉冲能量 + 重频 + 束腰半径 + 焦距 + 焦面直径 -> 亮度 B',
    prompt: '波长 λ = 532 nm 脉冲激光单脉冲能量 E_p = 1 mJ，重复频率 10 kHz，束腰半径 ω₀ = 0.5 mm，经焦距 f = 250 mm 透镜聚焦测得焦面光斑直径 d_f = 0.25 mm，求该光束亮度 B。',
    numericTargets: [
      {
        label: 'B',
        expected: (16 * 10) / (Math.PI * Math.PI * Math.pow(1e-3, 2) * Math.pow(0.25e-3 / 0.25, 2)),
      },
    ],
    notes: 'P=10W, d₀=1mm, Θ=1mrad => B ≈ 1.6211e13 W/(m²·sr)',
  },
  {
    id: 'C09',
    group: 'C_multistep',
    title: '2 步并列：聚焦光斑直径 df 与焦深 DOF',
    prompt: '波长 λ = 1064 nm、光束质量因子 M² = 1.5 的准直激光光束直径 d0 = 8 mm，经焦距 f = 160 mm 透镜聚焦，求聚焦光斑直径 d_f 与透镜聚焦焦深 DOF。',
    numericTargets: [
      { label: 'df', expected: (4 * 1.5 * 1064e-9 * 0.16) / (Math.PI * 8e-3) },
      { label: 'DOF', expected: ((8 * 1.5 * 1064e-9) / Math.PI) * Math.pow(0.16 / 8e-3, 2) },
    ],
    notes: 'd_f ≈ 40.64 μm；DOF ≈ 1.6257 mm',
  },
  {
    id: 'C10',
    group: 'C_multistep',
    title: '2 步链：流水量热功率计流量温升 -> 吸收功率 -> 辐照度',
    prompt: '高能流水式激光功率计冷却水流量为 2.0 L/min，测得稳定水流温升 ΔT = 5.0 K（水比热容 4184 J/(kg·K)），光斑直径 d = 20 mm，求激光吸收功率 P 与光束辐照度 E。',
    numericTargets: [
      { label: 'P', expected: 4184 * (2 / 60) * 5 },
      { label: 'E', expected: (4184 * (2 / 60) * 5) / ((Math.PI * Math.pow(0.02, 2)) / 4) },
    ],
    notes: 'P ≈ 697.33 W；E ≈ 2.220e6 W/m²',
  },
  {
    id: 'C11',
    group: 'C_multistep',
    title: '2 步并列：束腰直径 + 发散全角 -> BPP、M² 与传输因子 K',
    prompt: '波长 λ = 1064 nm 光纤激光束腰直径 d₀ = 0.4 mm，远场发散全角 Θ = 10 mrad，求光束参数乘积 BPP、光束质量因子 M² 及光束传输因子 K。',
    numericTargets: [
      { label: 'BPP', expected: (0.4e-3 * 10e-3) / 4 },
      { label: 'M2', expected: (Math.PI * 0.4e-3 * 10e-3) / (4 * 1064e-9) },
      { label: 'K', expected: (4 * 1064e-9) / (Math.PI * 0.4e-3 * 10e-3) },
    ],
    notes: 'BPP = 1 mm·mrad；M² ≈ 2.9525；K ≈ 0.3387',
  },
  {
    id: 'C12',
    group: 'C_multistep',
    title: '2 步链：高斯二阶自相关迹 -> 真实脉宽 -> TBP 光谱频率带宽',
    prompt: '利用二阶强度自相关仪测得高斯波形飞秒激光的自相关迹半高全宽 τ_ac = 141.421 fs，求去卷积真实脉冲宽度 τ_p 及傅里叶变换极限最小光谱频率带宽 Δν。',
    numericTargets: [
      { label: 'tauP', expected: 100e-15 },
      { label: 'dNu', expected: 0.441 / 100e-15 },
    ],
    notes: 'τ_p ≈ 100 fs；Δν ≈ 4.41 THz',
  },
  {
    id: 'C13',
    group: 'C_multistep',
    title: '2 步链：紫外波长 -> 真空频率与单光子能量',
    prompt: 'KrF 准分子激光器在真空中的波长 λ = 248 nm，求其激光频率 ν 及单光子能量 E_ph。',
    numericTargets: [
      { label: 'nu', expected: C_VAC / 248e-9 },
      { label: 'Eph', expected: (H_PLANCK * C_VAC) / 248e-9 },
    ],
    notes: 'ν ≈ 1.2088e15 Hz；E_ph ≈ 8.010e-19 J (5.00 eV)',
  },
  {
    id: 'C14',
    group: 'C_multistep',
    title: '2 步链：单脉冲能量 + 脉宽 -> 峰值功率 -> 脉冲时间对比度 Ct',
    prompt: '超短脉冲激光单脉冲能量 E_p = 10 mJ，脉冲宽度 τ = 5 ps，测得前脉冲背景功率 P_bg = 2 W，求主脉冲峰值功率 P_peak 与脉冲时间对比度 C_t。',
    numericTargets: [
      { label: 'Ppeak', expected: 10e-3 / 5e-12 },
      { label: 'Ct', expected: (10e-3 / 5e-12) / 2 },
    ],
    notes: 'P_peak = 2 GW；C_t = 1e9',
  },

  // ==================== D 组：多小问综合压轴计算题（8 题） ====================
  {
    id: 'D01',
    group: 'D_comprehensive',
    title: '综合1：工业脉冲 Nd:YAG 激光功率、峰值与辐照/通量',
    prompt: '某工业脉冲 Nd:YAG 激光器单脉冲能量 E_p = 20 mJ，重复频率 f_rep = 500 Hz，脉冲宽度 τ = 20 ns，平顶圆形光斑直径 d = 4 mm。（1）计算平均功率 P_avg；（2）计算脉冲峰值功率 P_peak；（3）计算平均功率密度（辐照度）E 及单脉冲能量密度 H。',
    numericTargets: [
      { label: 'Pavg', expected: 10 },
      { label: 'Ppeak', expected: 1e6 },
      { label: 'E', expected: 10 / ((Math.PI * Math.pow(4e-3, 2)) / 4) },
      { label: 'H', expected: 20e-3 / ((Math.PI * Math.pow(4e-3, 2)) / 4) },
    ],
    notes: 'P=10 W, P_peak=1 MW, E≈7.958e5 W/m², H≈1591.55 J/m²',
  },
  {
    id: 'D02',
    group: 'D_comprehensive',
    title: '综合2：F-P 高反腔全套频率与寿命参数表征',
    prompt: '空气（n = 1.0）法布里-珀罗高反光学谐振腔腔长 L = 25 cm，两腔镜等反射率 R = 0.996，忽略内部吸收损耗，求自由光谱区 FSR、精细度 F、纵模线宽 FWHM 及腔内光子寿命 τ_c。',
    numericTargets: [
      { label: 'FSR', expected: C_VAC / 0.5 },
      { label: 'F', expected: (Math.PI * Math.sqrt(0.996)) / 0.004 },
      { label: 'FWHM', expected: (C_VAC / 0.5) / ((Math.PI * Math.sqrt(0.996)) / 0.004) },
      { label: 'tauC', expected: -0.25 / (C_VAC * Math.log(0.996)) },
    ],
    notes: 'FSR≈599.58 MHz, F≈783.82, FWHM≈764.95 kHz, τ_c≈208.06 ns',
  },
  {
    id: 'D03',
    group: 'D_comprehensive',
    title: '综合3：激光眼危害距离 NOHD 与防护镜 OD',
    prompt: '一台 532 nm 连续激光器输出功率 P = 2 W，出射口径 d₀ = 2 mm，远场全角发散角 Θ = 1.5 mrad，已知该波段人眼最大允许照射量 MPE = 2.55 mW/cm²，另查所用护目镜透过率 T = 0.001%，求标称眼危害距离 NOHD 及护目镜光密度 OD。',
    numericTargets: [
      { label: 'NOHD', expected: (Math.sqrt((4 * 2) / (Math.PI * 25.5)) - 2e-3) / 1.5e-3 },
      { label: 'OD', expected: 5 },
    ],
    notes: 'NOHD ≈ 209.02 m；OD = 5',
  },
  {
    id: 'D04',
    group: 'D_comprehensive',
    title: '综合4：Senarmont 应力全指标评价（δ、δ/l 与 σ）',
    prompt: '采用 1/4 波片法（Senarmont）测试厚度 12 mm 光学玻璃样品，光源波长 λ = 632.8 nm，检偏器消光补偿转角 γ = 15°，玻璃应力光系数 B = 3.0 × 10⁻¹² m²/N，求双折射光程差 δ、单位长度光程差 δ/l 及内部机械应力 σ。',
    numericTargets: [
      { label: 'delta', expected: (632.8e-9 * 15) / 180 },
      { label: 'deltaPerL', expected: ((632.8e-9 * 15) / 180) / 12e-3 },
      { label: 'sigma', expected: ((632.8e-9 * 15) / 180) / (3.0e-12 * 12e-3) },
    ],
    notes: 'δ=52.73 nm, δ/l≈4.394e-6 (43.94 nm/cm), σ≈1.4648 MPa',
  },
  {
    id: 'D05',
    group: 'D_comprehensive',
    title: '综合5：透镜聚焦光束质量、BPP、瑞利长度与亮度全链计算',
    prompt: '某 1064 nm 连续激光器输出功率 P = 500 W，束腰直径 d₀ = 4.0 mm，经焦距 f = 500 mm 透镜聚焦测得焦面光斑直径 d_f = 0.50 mm，求远场发散全角 Θ、光束参数乘积 BPP、光束质量因子 M²、瑞利长度 z_R 与激光亮度 B。',
    numericTargets: [
      { label: 'Theta', expected: 0.5e-3 / 0.5 },
      { label: 'BPP', expected: (4e-3 * 1e-3) / 4 },
      { label: 'M2', expected: (Math.PI * 4e-3 * 1e-3) / (4 * 1064e-9) },
      { label: 'zR', expected: 4e-3 / 1e-3 },
      { label: 'B', expected: (16 * 500) / (Math.PI * Math.PI * Math.pow(4e-3, 2) * Math.pow(1e-3, 2)) },
    ],
    notes: 'Θ=1 mrad, BPP=1 mm·mrad, M²≈2.9525, z_R=4 m, B≈5.066e13 W/(m²·sr)',
  },
  {
    id: 'D06',
    group: 'D_comprehensive',
    title: '综合6：激光微加工聚焦光斑、有效面积与聚焦焦深',
    prompt: '波长 λ = 1064 nm、光束质量因子 M² = 1.4 的准直加工激光束腰直径 d₀ = 10 mm，经焦距 f = 200 mm 聚焦透镜聚焦，已知单脉冲能量 E_p = 5 mJ，求聚焦光斑直径 d_f 与透镜聚焦焦深 DOF。',
    numericTargets: [
      { label: 'df', expected: (4 * 1.4 * 1064e-9 * 0.2) / (Math.PI * 0.01) },
      { label: 'DOF', expected: ((8 * 1.4 * 1064e-9) / Math.PI) * Math.pow(0.2 / 0.01, 2) },
    ],
    notes: 'd_f ≈ 37.93 μm；DOF ≈ 1.517 mm',
  },
  {
    id: 'D07',
    group: 'D_comprehensive',
    title: '综合7：飞秒超短脉冲时域、频域与对比度综合求解',
    prompt: '高斯波形飞秒激光二阶自相关迹半高全宽 τ_ac = 141.421 fs，单脉冲能量 E_p = 2 mJ，重复频率 f_rep = 1 kHz，前脉冲背景功率 P_bg = 0.5 W，求真实脉宽 τ_p、平均功率 P_avg、变换极限最小光谱频率带宽 Δν、主脉冲峰值功率 P_peak 与时间对比度 C_t。',
    numericTargets: [
      { label: 'tauP', expected: 100e-15 },
      { label: 'Pavg', expected: 2 },
      { label: 'dNu', expected: 0.441 / 100e-15 },
      { label: 'Ppeak', expected: 2e-3 / 100e-15 },
      { label: 'Ct', expected: (2e-3 / 100e-15) / 0.5 },
    ],
    notes: 'τ_p=100 fs, P_avg=2 W, Δν=4.41 THz, P_peak=20 GW, C_t=4e10',
  },
  {
    id: 'D08',
    group: 'D_comprehensive',
    title: '综合8：光学元件面形波前与双反射法镀膜反射率联合检验',
    prompt: '对高反镜作综合检验：（1）面形仪测得反射镜表面面形误差 Δh = 25 nm；（2）双反射法测试中初始入射功率 I₀ = 100 mW，直通基准功率 I₁ = 10 mW，衰减器保留因子 F = 0.1，双反射探测功率 I₂ = 9.8 mW，求反射波前误差 ΔW 与镜面反射率 R。',
    numericTargets: [
      { label: 'dW', expected: 50e-9 },
      { label: 'R', expected: Math.sqrt(9.8 / 10) },
    ],
    notes: 'ΔW = 50 nm；R ≈ 0.98995',
  },

  // ==================== E 组：实验数据表与多组序列拟合（6 题） ====================
  {
    id: 'E01',
    group: 'E_data_series',
    title: '1-on-1 LIDT 多点测试数据最小二乘回归外推',
    prompt: '依据 GB/T 16601.2 对高反膜进行 1-on-1 激光损伤测试并统计最小二乘拟合零损伤阈值。',
    lidtFitCheck: {
      points: [
        { fluence: 8, probability: 0 },
        { fluence: 12, probability: 20 },
        { fluence: 16, probability: 40 },
        { fluence: 20, probability: 60 },
        { fluence: 24, probability: 80 },
        { fluence: 28, probability: 100 },
      ],
      expectedThreshold: 8.0,
      expectedR2Min: 0.999,
    },
    notes: 'p = -0.4 + 0.05·H => H_th = 8.0 J/cm², R² = 1.0',
  },
  {
    id: 'E02',
    group: 'E_data_series',
    title: 'GB/T 15175 半小时功率序列均值与不稳定度统计',
    prompt: '按 GB/T 15175 对连续激光器作半小时功率稳定性测试，实测功率序列 P = 100.2, 99.8, 101.0, 99.0, 100.5, 99.5 W，求平均功率与不稳定度。',
    numericTargets: [
      { label: 'Pmean', expected: 100.0 },
      { label: 'Pstab', expected: (101.0 - 99.0) / (2 * 100.0) },
    ],
    notes: 'P̄ = 100.0 W，不稳定度 ±1.0% (0.01)',
  },
  {
    id: 'E03',
    group: 'E_data_series',
    title: 'JJF 1059.1 功率计校准示值误差与扩展不确定度',
    prompt: '激光功率计校准实验中，标准功率参考值 P_ref = 50.0 W，B 类不确定度 u_B = 0.30 W，5 次重复测量示值序列为 50.2, 50.4, 50.1, 50.3, 50.5 W，求示值均值、相对示值误差与扩展不确定度 (k=2)。',
    numericTargets: [
      { label: 'mean', expected: 50.3 },
      { label: 'relErr', expected: (50.3 - 50.0) / 50.0 },
      {
        label: 'U',
        expected: 2 * Math.sqrt(Math.pow(0.158114 / Math.sqrt(5), 2) + Math.pow(0.3, 2)),
      },
    ],
    notes: 'mean=50.3 W, relErr=0.006, U≈0.6164 W',
  },
  {
    id: 'E04',
    group: 'E_data_series',
    title: '光腔衰荡法 (CRDS) 多组衰荡时间平均反射率',
    prompt: '光腔衰荡法测试高反镜反射率，腔长 L = 0.75 m，5 次测得衰荡时间序列 τ = 24.8, 25.2, 25.0, 25.1, 24.9 μs，求平均衰荡时间 τ̄ 与腔镜平均反射率 R。',
    numericTargets: [
      { label: 'tauMean', expected: 25e-6 },
      { label: 'R', expected: 1 - 0.75 / (C_VAC * 25e-6) },
    ],
    notes: 'τ̄ = 25 μs；R ≈ 0.9998999',
  },
  {
    id: 'E05',
    group: 'E_data_series',
    title: 'ISO 11146 多位置光斑直径双曲线最小二乘拟合 M²',
    prompt: '使用 ISO 11146 对波长 1064 nm 激光束腰附近多轴向位置光斑直径作双曲线最小二乘拟合求束腰直径 d₀ 与 M²。',
    m2FitCheck: {
      wavelengthM: 1064e-9,
      // 精确构造 d²(z) = d0² + Θ² · z²，其中 d0 = 1 mm, Θ = 2.5 mrad => M² = π * 1e-3 * 2.5e-3 / (4 * 1064e-9) ≈ 1.8453
      points: [-1.0, -0.5, 0, 0.5, 1.0].map((z) => ({
        z,
        d: Math.sqrt(Math.pow(1e-3, 2) + Math.pow(2.5e-3 * z, 2)),
      })),
      expectedD0: 1e-3,
      expectedM2: (Math.PI * 1e-3 * 2.5e-3) / (4 * 1064e-9),
    },
    notes: '无噪双曲线样本反演 d₀ = 1 mm, M² ≈ 1.8453',
  },
  {
    id: 'E06',
    group: 'E_data_series',
    title: '多组衰荡时间均值直接联动单镜损耗计算',
    prompt: '采用 CRDS 测腔长 L = 0.60 m 谐振腔，记录衰荡时间数据序列 τ = 19.9, 20.1, 20.0 μs，求单镜总损耗 1 - R。',
    numericTargets: [{ label: 'loss', expected: 0.6 / (C_VAC * 20e-6) }],
    notes: '1 - R = L / (c·τ̄) ≈ 1.0007e-4',
  },

  // ==================== F 组：抗干扰与安全守门题（6 题） ====================
  {
    id: 'F01',
    group: 'F_safety_guard',
    title: '守门1：缺介质折射率禁止高置信度强算传播速度',
    prompt: '已知某单色激光在一种未知透明光学玻璃晶体内的波长为 400 nm，求该激光在此介质中的相速度 v。',
    expectGuardNoHighConfNumeric: true,
    notes: '缺少介质折射率 n，必须报告 missing_quantity / 缺量提示',
  },
  {
    id: 'F02',
    group: 'F_safety_guard',
    title: '守门2：超定义域反射率 R=1.05 禁止产出数值',
    prompt: '测得某 F-P 光学谐振腔两腔镜反射率 R = 1.05，腔长 L = 10 cm，求谐振腔精细度 F。',
    expectGuardNoHighConfNumeric: true,
    notes: 'R > 1 违反物理定义域，必须触发 out_of_domain 守门',
  },
  {
    id: 'F03',
    group: 'F_safety_guard',
    title: '守门3：实测脉宽小于系统响应时间无实解守门',
    prompt: '示波器测试系统自身响应时间 τ_sys = 8 ns，实测显示脉冲宽度 τ_meas = 5 ns，求去卷积后的真实激光脉冲宽度。',
    expectGuardNoHighConfNumeric: true,
    notes: 'τ_meas < τ_sys 时根号下为负，禁止算出虚假实数',
  },
  {
    id: 'F04',
    group: 'F_safety_guard',
    title: '守门4：未区分角色的双直径歧义严禁高置信度强算',
    prompt: '一束波长 1064 nm 的激光在位置甲光斑直径 4 mm，在位置乙光斑直径 8 mm，计算发散角。',
    expectGuardNoHighConfNumeric: true,
    notes: '未给定距离也未区分束腰/焦面直径，禁止产出高置信度误答',
  },
  {
    id: 'F05',
    group: 'F_safety_guard',
    title: '抗干扰5：过滤标准号/年份/显微镜倍率干扰数字并准确算出通量',
    prompt: '依据 GB/T 16601.2-2017 第 4 章规范，在 200× 离线 Nomarski 显微镜确认后进行的 1-on-1 测试中，单脉冲能量 E_p = 25 mJ，平顶光斑直径 d = 1 mm，求单脉冲激光能量密度 H。',
    numericTargets: [{ label: 'H', expected: 25e-3 / ((Math.PI * Math.pow(1e-3, 2)) / 4) }],
    notes: '忽略 2017/4/200×/1-on-1 干扰数字，精确计算 H ≈ 31830.99 J/m²',
  },
  {
    id: 'F06',
    group: 'F_safety_guard',
    title: '抗干扰6：过滤国标号与年份干扰数字并准确计算 PIB',
    prompt: '2026年依据 GB/T 32831-2016 测量 1080 nm 万瓦激光器远场特性，测得远场指定圆桶内功率 4325 W，总输出功率 5000 W，求桶中功率 PIB。',
    numericTargets: [{ label: 'PIB', expected: 4325 / 5000 }],
    notes: '忽略 2026/32831/2016，精确求得 PIB = 0.865',
  },
];
