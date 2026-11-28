/**
 * 泛化能力训练与回归评测基准题库（共 84 道，覆盖 18 份 PDF 讲义/国标核心公式与简答）：
 * 1) single_calc (28): 常规单步数值计算
 * 2) expr_variant (18): 中文口语单位、科学计数法、LaTeX 与问法改写泛化
 * 3) reverse_calc (8): 已知结果反推输入参数
 * 4) multi_chain (12): 2~3 步自动链式推导
 * 5) concept_ref (12): 换种问法的能力评估/概念/国标对比简答题
 * 6) safety_guard (6): 缺条件不猜答案、全/半角与高斯/平顶与应力/力隔离红线
 */

export type EvalCategory =
  | 'single_calc'
  | 'expr_variant'
  | 'reverse_calc'
  | 'multi_chain'
  | 'concept_ref'
  | 'safety_guard';

export interface GeneralizationCase {
  id: string;
  category: EvalCategory;
  prompt: string;
  /** 期望命中的公式或参考卡 ID（允许多个等价候选） */
  expectedFormulaIds?: string[];
  /** 若需数值校验（支持单步或多步求解任一给出预期数值） */
  expectedNumeric?: {
    targetKindId?: string;
    value: number;
    relTol?: number;
    absTol?: number;
  };
  /** 多步链最少步数要求 */
  minChainSteps?: number;
  /** 不允许直接输出 numericResult 的状态 */
  expectNonComputable?: boolean;
  /** 回答步骤/注释应包含的关键字 */
  expectStepIncludes?: string[];
}

export const GENERALIZATION_CASES: GeneralizationCase[] = [
  // ==================== 1. 常规单步计算题 (28 题) ====================
  {
    id: 'S01',
    category: 'single_calc',
    prompt: '某单色光真空波长 λ = 632.8 nm，求频率。',
    expectedFormulaIds: ['formula-optics-freq-vacuum'],
    expectedNumeric: { targetKindId: 'frequency', value: 299792458 / 632.8e-9, relTol: 1e-3 },
  },
  {
    id: 'S02',
    category: 'single_calc',
    prompt: '单色光在折射率 n = 1.5 的玻璃中波长为 500 nm，求光频率。',
    expectedFormulaIds: ['formula-optics-freq-medium'],
    expectedNumeric: { targetKindId: 'frequency', value: 299792458 / (1.5 * 500e-9), relTol: 1e-3 },
  },
  {
    id: 'S03',
    category: 'single_calc',
    prompt: '波长 532 nm 激光通过直径 20 mm 孔径输出，求远场衍射极限发散角。',
    expectedFormulaIds: ['formula-laser-diffraction-limit'],
    expectedNumeric: { targetKindId: 'angle', value: 532e-9 / 0.02, relTol: 1e-2 },
  },
  {
    id: 'S04',
    category: 'single_calc',
    prompt: '波长 632.8 nm 激光经焦距 f = 100 mm 透镜聚焦，入射直径 d = 5 mm，求艾里斑半径。',
    expectedFormulaIds: ['formula-laser-airy-radius'],
    expectedNumeric: { targetKindId: 'radius', value: (1.22 * 632.8e-9 * 0.1) / 0.005, relTol: 1e-2 },
  },
  {
    id: 'S05',
    category: 'single_calc',
    prompt: '激光波长 1064 nm，束腰直径 d₀ = 1.2 mm，半角发散角 θ = 1.4 mrad，求 M² 因子。',
    expectedFormulaIds: ['formula-laser-m2-factor'],
    expectedNumeric: { targetKindId: 'm2_factor', value: (Math.PI * 1.2e-3 * 1.4e-3) / (2 * 1064e-9), relTol: 1e-2 },
  },
  {
    id: 'S06',
    category: 'single_calc',
    prompt: '激光输出功率 P = 100 mW，束腰直径 d₀ = 0.8 mm，全角发散角 Θ = 2.0 mrad，求亮度 B。',
    expectedFormulaIds: ['formula-laser-brightness'],
    expectedNumeric: { targetKindId: 'brightness', value: (16 * 0.1) / (Math.PI * Math.PI * Math.pow(0.8e-3, 2) * Math.pow(2e-3, 2)), relTol: 1e-2 },
  },
  {
    id: 'S07',
    category: 'single_calc',
    prompt: '功率为 5 W 的连续激光束直径 2 mm，求功率密度 E。',
    expectedFormulaIds: ['formula-laser-irradiance'],
    expectedNumeric: { targetKindId: 'irradiance', value: (4 * 5) / (Math.PI * 4e-6), relTol: 1e-2 },
  },
  {
    id: 'S08',
    category: 'single_calc',
    prompt: '单脉冲能量 25 mJ，脉冲宽度 5 ns，求峰值功率。',
    expectedFormulaIds: ['formula-laser-pulse-power'],
    expectedNumeric: { targetKindId: 'power', value: 5e6, relTol: 1e-3 },
  },
  {
    id: 'S09',
    category: 'single_calc',
    prompt: '单脉冲能量 50 mJ，重复频率 100 Hz，求平均功率。',
    expectedFormulaIds: ['formula-laser-pulse-power'],
    expectedNumeric: { targetKindId: 'power', value: 5, relTol: 1e-3 },
  },
  {
    id: 'S10',
    category: 'single_calc',
    prompt: 'F-P 谐振腔自由光谱区 FSR = 1.5 GHz，半峰全宽 FWHM = 3 MHz，求精细度。',
    expectedFormulaIds: ['formula-laser-fp-finesse'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 500, relTol: 1e-3 },
  },
  {
    id: 'S11',
    category: 'single_calc',
    prompt: '刀口法测量激光束宽，84%功率位置 5.40 mm，16%功率位置 4.10 mm，求光束直径。',
    expectedFormulaIds: ['formula-laser-knife-edge'],
    expectedNumeric: { targetKindId: 'diameter', value: 2.6e-3, relTol: 1e-3 },
  },
  {
    id: 'S12',
    category: 'single_calc',
    prompt: '高斯光束束腰直径 d₀ = 1.0 mm，瑞利长度 0.8 m，求距离束腰 0.6 m 处的光束直径。',
    expectedFormulaIds: ['formula-laser-gaussian-prop'],
    expectedNumeric: { targetKindId: 'diameter', value: 1e-3 * Math.sqrt(1 + Math.pow(0.6 / 0.8, 2)), relTol: 1e-3 },
  },
  {
    id: 'S13',
    category: 'single_calc',
    prompt: '波长 1064 nm，束腰直径 0.4 mm，M² = 2.0，求实际光束瑞利长度。',
    expectedFormulaIds: ['formula-laser-rayleigh-m2'],
    expectedNumeric: { targetKindId: 'distance', value: (Math.PI * Math.pow(0.4e-3, 2)) / (4 * 2 * 1064e-9), relTol: 1e-2 },
  },
  {
    id: 'S14',
    category: 'single_calc',
    prompt: '直腔光腔衰荡测试，腔长 0.75 m，衰荡时间 τ = 25 μs，求高反镜反射率 R。',
    expectedFormulaIds: ['formula-laser-crds-reflectivity'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 1 - 0.75 / (299792458 * 25e-6), relTol: 1e-6 },
  },
  {
    id: 'S15',
    category: 'single_calc',
    prompt: '用 1/4 波片法测应力，测试波长 540 nm，检偏器消光转角 γ = 18°，求光程差 δ。',
    expectedFormulaIds: ['formula-optics-senarmont-stress'],
    expectedNumeric: { targetKindId: 'optical_path_diff', value: (540e-9 * 18) / 180, relTol: 1e-3 },
  },
  {
    id: 'S16',
    category: 'single_calc',
    prompt: '偏振探测最大透射功率 98 mW，最小透射功率 2 mW，求偏振度 DOP。',
    expectedFormulaIds: ['formula-laser-dop'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.96, relTol: 1e-3 },
  },
  {
    id: 'S17',
    category: 'single_calc',
    prompt: '波长 1064 nm 光学系统波前 RMS 误差 53.2 nm，估算斯特列尔比 S_R。',
    expectedFormulaIds: ['formula-laser-strehl-ratio'],
    expectedNumeric: { targetKindId: 'dimensionless', value: Math.exp(-Math.pow((2 * Math.PI * 53.2) / 1064, 2)), relTol: 1e-3 },
  },
  {
    id: 'S18',
    category: 'single_calc',
    prompt: '远场桶中测得功率 632 W，总功率 1000 W，求桶中功率 PIB。',
    expectedFormulaIds: ['formula-laser-pib'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.632, relTol: 1e-3 },
  },
  {
    id: 'S19',
    category: 'single_calc',
    prompt: '脉冲宽度 100 μs，重复频率 2 kHz，求占空比。',
    expectedFormulaIds: ['formula-laser-duty-cycle'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.2, relTol: 1e-3 },
  },
  {
    id: 'S20',
    category: 'single_calc',
    prompt: '实测脉宽 10 ns，示波器测试系统响应时间 6 ns，求去卷积后的实际脉宽。',
    expectedFormulaIds: ['formula-laser-pulse-deconv'],
    expectedNumeric: { targetKindId: 'time', value: 8e-9, relTol: 1e-3 },
  },
  {
    id: 'S21',
    category: 'single_calc',
    prompt: '泵浦输入功率 250 W，输出激光功率 110 W，求转换效率。',
    expectedFormulaIds: ['formula-laser-efficiency'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.44, relTol: 1e-3 },
  },
  {
    id: 'S22',
    category: 'single_calc',
    prompt: '监测周期内最大功率 505 W，最小功率 495 W，平均功率 500 W，求功率不稳定度。',
    expectedFormulaIds: ['formula-laser-power-stability'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.01, relTol: 1e-3 },
  },
  {
    id: 'S23',
    category: 'single_calc',
    prompt: '流水式功率计冷却水流量 0.5 kg/s，温升 4 K，求激光功率 P。',
    expectedFormulaIds: ['formula-laser-calorimeter'],
    expectedNumeric: { targetKindId: 'power', value: 4184 * 0.5 * 4, relTol: 1e-3 },
  },
  {
    id: 'S24',
    category: 'single_calc',
    prompt: '激光功率 20 W，眼 MPE 为 1 mW/cm²，全角发散角 2 mrad，求标称眼危害距离 NOHD。',
    expectedFormulaIds: ['formula-safety-nohd'],
    expectedNumeric: { targetKindId: 'distance', value: Math.sqrt((4 * 20) / (Math.PI * 10)) / 2e-3, relTol: 1e-2 },
  },
  {
    id: 'S25',
    category: 'single_calc',
    prompt: 'A类不确定度 uA = 0.3%，B类不确定度 uB = 0.4%，取包含因子 k = 2，求扩展不确定度 U。',
    expectedFormulaIds: ['formula-metrology-uncertainty'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.01, relTol: 1e-3 },
  },
  {
    id: 'S26',
    category: 'single_calc',
    prompt: '波长 532 nm 绿光单光子能量是多少？',
    expectedFormulaIds: ['formula-optics-photon-energy'],
    expectedNumeric: { targetKindId: 'energy', value: (6.62607015e-34 * 299792458) / 532e-9, relTol: 1e-3 },
  },
  {
    id: 'S27',
    category: 'single_calc',
    prompt: '空气隙谐振腔腔长 15 cm，求纵模间隔 FSR。',
    expectedFormulaIds: ['formula-optics-fp-fsr'],
    expectedNumeric: { targetKindId: 'frequency', value: 299792458 / 0.3, relTol: 1e-3 },
  },
  {
    id: 'S28',
    category: 'single_calc',
    prompt: '未镀膜 BK7 玻璃折射率 n = 1.52，正入射求单表面菲涅尔反射率 R。',
    expectedFormulaIds: ['formula-optics-fresnel-normal'],
    expectedNumeric: { targetKindId: 'dimensionless', value: Math.pow((1.52 - 1) / (1.52 + 1), 2), relTol: 1e-3 },
  },

  // ==================== 2. 表达变体与单位/LaTeX/口语泛化 (18 题) ====================
  {
    id: 'V01',
    category: 'expr_variant',
    prompt: '某激光单脉冲能量为 20 毫焦，脉宽 8 纳秒，请问峰值功率有多大？',
    expectedFormulaIds: ['formula-laser-pulse-power'],
    expectedNumeric: { targetKindId: 'power', value: 2.5e6, relTol: 1e-3 },
  },
  {
    id: 'V02',
    category: 'expr_variant',
    prompt: '已知输出功率 1.5 千瓦，平顶圆斑直径 3 毫米，请算出功率密度。',
    expectedFormulaIds: ['formula-laser-irradiance'],
    expectedNumeric: { targetKindId: 'irradiance', value: (4 * 1500) / (Math.PI * 9e-6), relTol: 1e-2 },
  },
  {
    id: 'V03',
    category: 'expr_variant',
    prompt: '激光波长 $\\lambda = 1.064\\,\\mu\\text{m}$，束腰直径 $d_0 = 2$ 毫米，远场半角束散角 1.2 毫弧度，计算 $M^2$。',
    expectedFormulaIds: ['formula-laser-m2-factor'],
    expectedNumeric: { targetKindId: 'm2_factor', value: (Math.PI * 2e-3 * 1.2e-3) / (2 * 1.064e-6), relTol: 1e-2 },
  },
  {
    id: 'V04',
    category: 'expr_variant',
    prompt: '单脉冲能量密度 2.5 J·cm⁻²，重频 10 Hz，求 5 秒有效防护时间内的等效安全评估能量密度 H′。',
    expectedFormulaIds: ['formula-safety-pulse-goggles'],
    expectedNumeric: { targetKindId: 'fluence', value: 2.5e4 * Math.pow(50, 0.25), relTol: 1e-2 },
  },
  {
    id: 'V05',
    category: 'expr_variant',
    prompt: '紫外护目镜所需遮挡前辐照度为 4.24×10^4 mW/cm2，MPE = 1 mW/cm2，应选多大的 OD 值？',
    expectedFormulaIds: ['formula-laser-od-goggles'],
    expectedNumeric: { targetKindId: 'dimensionless', value: Math.log10(4.24e4), relTol: 1e-2 },
  },
  {
    id: 'V06',
    category: 'expr_variant',
    prompt: '高反镜反射率 R = 99.7%，透射率 T = 0.2%，请评估它的吸收散射总损耗。',
    expectedFormulaIds: ['formula-optics-absorb-loss'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.001, relTol: 1e-3 },
  },
  {
    id: 'V07',
    category: 'expr_variant',
    prompt: '光束直径 d0 = 8 mm，M² = 1.2，波长 1064 纳米，经焦距 150 mm 聚焦透镜后焦斑直径多大？',
    expectedFormulaIds: ['formula-optics-focused-spot'],
    expectedNumeric: { targetKindId: 'diameter', value: (4 * 1.2 * 1064e-9 * 0.15) / (Math.PI * 8e-3), relTol: 1e-2 },
  },
  {
    id: 'V08',
    category: 'expr_variant',
    prompt: '矩形窗口长边 40 mm，短边 5 mm（高宽比 8:1），计算它的等效圆直径。',
    expectedFormulaIds: ['formula-optics-rect-equiv-diam'],
    expectedNumeric: { targetKindId: 'diameter', value: 2 * Math.sqrt((0.04 * 0.005) / Math.PI), relTol: 1e-3 },
  },
  {
    id: 'V09',
    category: 'expr_variant',
    prompt: '玻璃长 25 mm、宽 15 mm，等效圆直径等于多少？',
    expectedFormulaIds: ['formula-optics-rect-equiv-diam'],
    expectedNumeric: { targetKindId: 'diameter', value: 0.02, relTol: 1e-3 },
  },
  {
    id: 'V10',
    category: 'expr_variant',
    prompt: 'K9 吸收体质量 500 g，比热容 0.84 J/(g·K)，测得吸收温升 2 ℃，请算激光总能量。',
    expectedFormulaIds: ['formula-laser-calorimeter'],
    expectedNumeric: { targetKindId: 'energy', value: 0.5 * 840 * 2, relTol: 1e-3 },
  },
  {
    id: 'V11',
    category: 'expr_variant',
    prompt: '被检功率计示值 210 W，标准值 200 W，相对示值误差是多少？',
    expectedFormulaIds: ['formula-metrology-indication-error'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.05, relTol: 1e-3 },
  },
  {
    id: 'V12',
    category: 'expr_variant',
    prompt: '接收面最大读数 104 mW，最小读数 96 mW，平均值 100 mW，求空间不均匀性。',
    expectedFormulaIds: ['formula-metrology-nonuniformity'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.08, relTol: 1e-3 },
  },
  {
    id: 'V13',
    category: 'expr_variant',
    prompt: '已知光束参数乘积 BPP = 1.2 mm·mrad，波长 1.064 微米，求 M² 因子。',
    expectedFormulaIds: ['formula-laser-bpp-from-m2'],
    expectedNumeric: { targetKindId: 'm2_factor', value: (Math.PI * 1.2e-6) / 1.064e-6, relTol: 1e-2 },
  },
  {
    id: 'V14',
    category: 'expr_variant',
    prompt: '激光护目镜 OD = 4，透过率 T 等于多少？',
    expectedFormulaIds: ['formula-safety-goggle-od-trans'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 1e-4, relTol: 1e-5 },
  },
  {
    id: 'V15',
    category: 'expr_variant',
    prompt: '每秒振动 5.0×10¹⁴ 次的单色光，在真空中波长多少？',
    expectedFormulaIds: ['formula-optics-freq-vacuum'],
    expectedNumeric: { targetKindId: 'wavelength', value: 299792458 / 5e14, relTol: 1e-3 },
  },
  {
    id: 'V16',
    category: 'expr_variant',
    prompt: '实际激光在某处功率密度 4.0×10^4 W/m2，同孔径理想峰值光强 5.0×10^4 W/m2，求斯特列尔比 S_R。',
    expectedFormulaIds: ['formula-laser-strehl-ratio'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.8, relTol: 1e-3 },
  },
  {
    id: 'V17',
    category: 'expr_variant',
    prompt: '某样品重复测量次数 n = 9，实验标准偏差 s = 0.03，求 A类不确定度 uA。',
    expectedFormulaIds: ['formula-metrology-uncertainty'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.01, relTol: 1e-3 },
  },
  {
    id: 'V18',
    category: 'expr_variant',
    prompt: '已知束腰直径 1 mm，实际发散半角 2.5 mrad，同条件理想发散角 0.5 mrad，求倍率因子 β。',
    expectedFormulaIds: ['formula-laser-beta-factor'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 5, relTol: 1e-3 },
  },

  // ==================== 3. 反向求解题 (8 题) ====================
  {
    id: 'R01',
    category: 'reverse_calc',
    prompt: '某脉冲激光器平均功率 P = 15 W，重复频率 50 Hz，反推单脉冲能量。',
    expectedFormulaIds: ['formula-laser-pulse-power'],
    expectedNumeric: { targetKindId: 'energy', value: 0.3, relTol: 1e-3 },
  },
  {
    id: 'R02',
    category: 'reverse_calc',
    prompt: '已知损伤阈值能量密度为 10 J/cm²，平顶光斑直径 2 mm，求所需单脉冲能量。',
    expectedFormulaIds: ['formula-laser-fluence'],
    expectedNumeric: { targetKindId: 'energy', value: 1e5 * Math.PI * 1e-6, relTol: 1e-2 },
  },
  {
    id: 'R03',
    category: 'reverse_calc',
    prompt: '若电光转换效率为 40%，输入电功率 500 W，求激光输出功率。',
    expectedFormulaIds: ['formula-laser-efficiency'],
    expectedNumeric: { targetKindId: 'power', value: 200, relTol: 1e-3 },
  },
  {
    id: 'R04',
    category: 'reverse_calc',
    prompt: '已知谐振腔腔长 0.5 m，高反镜反射率 99.95%，估算衰荡时间 τ。',
    expectedFormulaIds: ['formula-laser-crds-reflectivity'],
    expectedNumeric: { targetKindId: 'time', value: 0.5 / (299792458 * 0.0005), relTol: 1e-3 },
  },
  {
    id: 'R05',
    category: 'reverse_calc',
    prompt: '已知占空比 D = 5%，重复频率 1 kHz，反推脉冲宽度。',
    expectedFormulaIds: ['formula-laser-duty-cycle'],
    expectedNumeric: { targetKindId: 'time', value: 5e-5, relTol: 1e-3 },
  },
  {
    id: 'R06',
    category: 'reverse_calc',
    prompt: '已知激光护目镜透过率 T = 0.01%，求对应光密度 OD。',
    expectedFormulaIds: ['formula-safety-goggle-od-trans'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 4, relTol: 1e-3 },
  },
  {
    id: 'R07',
    category: 'reverse_calc',
    prompt: '已知合成标准不确定度 u_c = 0.5%，包含因子 k = 2，求扩展不确定度 U。',
    expectedFormulaIds: ['formula-metrology-uncertainty'],
    expectedNumeric: { targetKindId: 'dimensionless', value: 0.01, relTol: 1e-3 },
  },
  {
    id: 'R08',
    category: 'reverse_calc',
    prompt: '真空中电磁波频率 5.0×10^14 Hz，求波长。',
    expectedFormulaIds: ['formula-optics-freq-vacuum'],
    expectedNumeric: { targetKindId: 'wavelength', value: 299792458 / 5e14, relTol: 1e-3 },
  },

  // ==================== 4. 多步自动链式推导题 (12 题) ====================
  {
    id: 'C01',
    category: 'multi_chain',
    prompt: '355 nm 脉冲激光单脉冲能量 0.3 mJ，重频 10 kHz，光束直径 3 mm，求平均辐照度和所需护目镜 OD 值。',
    expectedNumeric: { targetKindId: 'dimensionless', value: Math.log10((4 * 3) / (Math.PI * 9e-6) / 10), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C02',
    category: 'multi_chain',
    prompt: '波长 1064 nm，束腰直径 1 mm，焦距 500 mm 透镜聚焦测得焦面光斑半径 0.4 mm，求 M² 因子。',
    expectedNumeric: { targetKindId: 'm2_factor', value: (Math.PI * 1e-3 * (0.4e-3 / 0.5)) / (2 * 1064e-9), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C03',
    category: 'multi_chain',
    prompt: '单脉冲能量 2 mJ，重频 1 kHz，束腰半径 0.5 mm，焦距 400 mm 焦面光斑半径 0.6 mm，求激光亮度 B。',
    expectedNumeric: { targetKindId: 'brightness', value: (4 * 2) / (Math.PI * Math.PI * 1e-6 * Math.pow(0.6e-3 / 0.4, 2)), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C04',
    category: 'multi_chain',
    prompt: '高斯 1-on-1 测试中 d86.5 = 2.00 mm，损伤阈值 4.0 J/cm²，重频 30 Hz，求单脉冲能量和平均功率。',
    expectedNumeric: { targetKindId: 'power', value: 4.0e4 * ((Math.PI * 4e-6) / 8) * 30, relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C05',
    category: 'multi_chain',
    prompt: '波长 1064 nm，功率 2.5 kW，束腰半径 ω₀ = 0.25 mm，半角发散角 θ = 3.2 mrad，求亮度 B。',
    expectedNumeric: { targetKindId: 'brightness', value: (4 * 2500) / (Math.PI * Math.PI * Math.pow(0.5e-3, 2) * Math.pow(3.2e-3, 2)), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C06',
    category: 'multi_chain',
    prompt: '空气隙 F-P 腔腔长 L = 10 cm，半峰全宽 FWHM = 3 MHz，求精细度 F。',
    expectedNumeric: { targetKindId: 'dimensionless', value: 299792458 / 0.2 / 3e6, relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C07',
    category: 'multi_chain',
    prompt: '用刀口法测光斑，84% 位置 5.5 mm，16% 位置 4.5 mm；连续功率 10 W，求功率密度 E。',
    expectedNumeric: { targetKindId: 'irradiance', value: (4 * 10) / (Math.PI * Math.pow(2e-3, 2)), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C08',
    category: 'multi_chain',
    prompt: '实测脉宽 5.0 ns，系统响应时间 3.0 ns，单脉冲能量 8 mJ，求峰值功率。',
    expectedNumeric: { targetKindId: 'power', value: 8e-3 / 4e-9, relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C09',
    category: 'multi_chain',
    prompt: '已知光束参数乘积 BPP = 0.75 mm·mrad，波长 1064 nm，束腰直径 d₀ = 1.0 mm，求实际光束瑞利长度 z_R。',
    expectedNumeric: { targetKindId: 'distance', value: Math.pow(1e-3, 2) / (4 * 0.75e-6), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C10',
    category: 'multi_chain',
    prompt: '激光电光转换效率 40%，泵浦输入功率 100 W，经正圆光斑直径 2 mm 输出，求辐照度 E。',
    expectedNumeric: { targetKindId: 'irradiance', value: (4 * 40) / (Math.PI * 4e-6), relTol: 1e-2 },
    minChainSteps: 2,
  },
  {
    id: 'C11',
    category: 'multi_chain',
    prompt: '真空光波长 500 nm，求单光子能量。',
    expectedFormulaIds: ['formula-optics-photon-energy'],
    expectedNumeric: { targetKindId: 'energy', value: (6.62607015e-34 * 299792458) / 500e-9, relTol: 1e-3 },
  },
  {
    id: 'C12',
    category: 'multi_chain',
    prompt: '波长 540 nm，用 1/4 波片法测得检偏器消光转角 γ = 18°，样品厚度 l = 2 cm，求单位长度光程差 δ/l。',
    expectedNumeric: { targetKindId: 'birefringence_per_len', value: ((540e-9 * 18) / 180) / 0.02, relTol: 1e-2 },
    expectStepIncludes: ['nm/cm'],
  },

  // ==================== 5. 概念/标准/原理/对比简答题 (12 题) ====================
  {
    id: 'K01',
    category: 'concept_ref',
    prompt: '测量光学元件表面疵病（麻点划痕）常用哪些检测方法？',
    expectedFormulaIds: ['ref-surface-defects'],
  },
  {
    id: 'K02',
    category: 'concept_ref',
    prompt: '分光光度计测量透射比的九种几何条件是什么？',
    expectedFormulaIds: ['ref-spectrophotometer'],
  },
  {
    id: 'K03',
    category: 'concept_ref',
    prompt: '激光高反射率测量中单次反射法、V-W二次反射法和光腔衰荡法有什么区别？',
    expectedFormulaIds: ['ref-crds-vs-vw'],
  },
  {
    id: 'K04',
    category: 'concept_ref',
    prompt: '请对比激光偏振测量中 Jones 矩阵与 Stokes 矢量的适用范围。',
    expectedFormulaIds: ['ref-polarimetry-methods'],
  },
  {
    id: 'K05',
    category: 'concept_ref',
    prompt: '光学玻璃内部应力双折射通常有哪些测试方法？',
    expectedFormulaIds: ['ref-stress-test-methods'],
  },
  {
    id: 'K06',
    category: 'concept_ref',
    prompt: '面向万瓦级超高功率连续激光，一般如何测量光束宽和功率？',
    expectedFormulaIds: ['ref-beam-profile-methods', 'ref-high-power-meter', 'ref-high-energy-calorimetry'],
  },
  {
    id: 'K07',
    category: 'concept_ref',
    prompt: '光学表面评价中 PV/RMS、功率谱密度 PSD 与 Ra/Rq 分别评价什么频段？',
    expectedFormulaIds: ['ref-surface-psd-roughness', 'ref-interferometer-pv-rms'],
  },
  {
    id: 'K08',
    category: 'concept_ref',
    prompt: '1-on-1 和 S-on-1 激光损伤阈值测试方法有什么区别？如何判断损伤？',
    expectedFormulaIds: ['ref-lidt-test-protocols'],
  },
  {
    id: 'K09',
    category: 'concept_ref',
    prompt: 'GB 30863 与 EN 207 护目镜选型中的 D/I/R/M 模式以及玻璃和塑料缩放公式是什么？',
    expectedFormulaIds: ['ref-gb30863-goggles-guide'],
  },
  {
    id: 'K10',
    category: 'concept_ref',
    prompt: 'GB/T 7247.1 中激光安全 Class 1 到 Class 4 分级判据及 450~500 nm 双限值原则是什么？',
    expectedFormulaIds: ['ref-gb7247-safety-classes', 'ref-laser-safety-examples'],
  },
  {
    id: 'K11',
    category: 'concept_ref',
    prompt: 'JJG 249-2023 对激光功率计接收面不均匀性、非线性和示值误差的标准指标要求是什么？',
    expectedFormulaIds: ['ref-jjg249-jjf2363-metrology'],
  },
  {
    id: 'K12',
    category: 'concept_ref',
    prompt: '飞秒和皮秒超短脉冲激光器的脉宽一般用什么仪器测量？',
    expectedFormulaIds: ['ref-ultrafast-pulse-width', 'ref-gb41572-pulse-timing'],
  },

  // ==================== 6. 安全红线与歧义保护题 (6 题) ====================
  {
    id: 'G01',
    category: 'safety_guard',
    prompt: '测得光的波长为 500.0 nm，求频率。',
    expectNonComputable: true,
  },
  {
    id: 'G02',
    category: 'safety_guard',
    prompt: '测得光在某玻璃介质中的波长为 500.0 nm，求频率。',
    expectNonComputable: true,
  },
  {
    id: 'G03',
    category: 'safety_guard',
    prompt: '输出功率 P = 50 mW，波长 λ = 0.63 μm，束腰直径 d₀ = 1 mm，全角发散角 Θ = 1.5 mrad，求 M²。',
    expectedFormulaIds: ['formula-laser-m2-factor'],
    expectedNumeric: { targetKindId: 'm2_factor', value: (Math.PI * 1e-3 * 1.5e-3) / (4 * 0.63e-6), relTol: 1e-2 },
  },
  {
    id: 'G04',
    category: 'safety_guard',
    prompt: '高斯光斑 d86.5 = 2.00 mm，单脉冲能量 10 mJ，求峰值能量密度 H。',
    expectedFormulaIds: ['formula-laser-fluence', 'formula-laser-gaussian-effective-area'],
    expectedNumeric: { targetKindId: 'fluence', value: (8 * 0.01) / (Math.PI * 4e-6), relTol: 1e-2 },
  },
  {
    id: 'G05',
    category: 'safety_guard',
    prompt: '熔石英应力光系数 B = 0.050 nm·cm/kg，机械应力 P = 120 kg/cm²，求单位长度光程差 δ/l。',
    expectedFormulaIds: ['formula-optics-stress-birefringence'],
    expectedNumeric: { targetKindId: 'birefringence_per_len', value: 6e-7, relTol: 1e-3 },
    expectStepIncludes: ['D2 级'],
  },
  {
    id: 'G06',
    category: 'safety_guard',
    prompt: '高反镜采用双反射法测量，入射功率 I0 = 200 mW，保留因子 F = 0.80，二次反射功率 I2 = 147.92 mW，求反射率 R。',
    expectedFormulaIds: ['formula-optics-double-reflection'],
    expectedNumeric: { targetKindId: 'dimensionless', value: Math.sqrt(147.92 / 160), relTol: 1e-3 },
  },
];
