/**
 * 黑板板书 18 大核心重点专项评测题库（共 40 题：28 概念/选型/设备简答检索题 + 12 关联计算题）
 * 严格对应课程总复习黑板第 1~18 节点及镜片/晶体/SESAM 专项重点：
 * - 概念/选型题断言目标核心卡片命中 Top-1 或 Top-2（重点加权生效验证）+ 离线简答关键词覆蓋；
 * - 计算题断言精确数值命中，包含新增的「远场指向稳定性」与「激光雷达飞行时间测距」正逆算。
 */

export interface BoardFocusConceptCase {
  id: string;
  nodeTag: string;
  kind: 'concept';
  title: string;
  prompt: string;
  expectedTopFormulaIds: string[];
  /** 离线简答（Top-2 卡片合成）内须覆盖的核心要点词，至少命中其中 minNoteHits 个 */
  expectedNoteTerms: string[];
  minNoteHits?: number;
  /** 是否要求重点卡片排进 Top-1（核心加权检验） */
  requireTop1?: boolean;
}

export interface BoardFocusCalcCase {
  id: string;
  nodeTag: string;
  kind: 'calc';
  title: string;
  prompt: string;
  numericTargets: Array<{ label: string; expected: number; relTol?: number }>;
}

export type BoardFocusCase = BoardFocusConceptCase | BoardFocusCalcCase;

const C_VAC = 299792458;
const H_PLANCK = 6.62607015e-34;

export const BOARD_FOCUS_BANK: BoardFocusCase[] = [
  // ==================== 1. 镜片材料与镀膜/微观表征 ====================
  {
    id: 'BF01',
    nodeTag: '重点1·镜片材料',
    kind: 'concept',
    title: '熔融石英牌号 (国产 JGS1 / 进口 7980, 7979) 与镜片基底对比',
    prompt: '请对比激光光学镜片常用基底材料：熔融石英（国产 JGS1、进口康宁 7980/7979）、K9、BK7、SiC 与 Si 单晶的特点及适用波段。',
    expectedTopFormulaIds: ['ref-board-mirror-substrates'],
    expectedNoteTerms: ['JGS1', '7980', '7979', 'K9', 'BK7', 'SiC', '单晶'],
    minNoteHits: 5,
    requireTop1: true,
  },
  {
    id: 'BF02',
    nodeTag: '重点2·加工镀膜',
    kind: 'concept',
    title: '光学镜片加工流程与增透/反射膜分类（偏振/角度/波段）',
    prompt: '激光镜片加工的抛光、研磨、钝化流程，以及增透膜（部分透/全透）与反射膜（0°、45°、平行/垂直偏振、窄带、宽带 30 nm、单点）的主要区别是什么？',
    expectedTopFormulaIds: ['ref-board-coating-micro-analysis'],
    expectedNoteTerms: ['抛光', '研磨', '钝化', '增透膜', '反射膜', '45°', '窄带', '宽带'],
    minNoteHits: 5,
    requireTop1: true,
  },
  {
    id: 'BF03',
    nodeTag: '重点2·微观表征设备',
    kind: 'concept',
    title: '纳米级形貌/元素/分子成分四大微观表征仪器对应关系',
    prompt: '简述扫描电镜（SEM）、质谱仪、拉曼光谱仪和原子力显微镜（AFM）在激光器件表征中的主要测试对象与分辨率量级。',
    expectedTopFormulaIds: ['ref-board-coating-micro-analysis'],
    expectedNoteTerms: ['扫描电镜', '质谱仪', '拉曼光谱仪', '原子力显微镜'],
    minNoteHits: 3,
    requireTop1: true,
  },
  // ==================== 晶体、全固态集成与 SESAM 锁模 ====================
  {
    id: 'BF04',
    nodeTag: '重点·晶体与全固态集成',
    kind: 'concept',
    title: '常用激光增益介质与非线性晶体分类列举',
    prompt: '列举常用的激光增益介质（如 Nd:YVO4、Nd:GdVO4、Nd:YAG、Nd:YLF、钕玻璃、Yb、Ho）与非线性晶体（KBBF、LBO、BBO、CLBO、BiBO、KDP、KTP、RTP、LiNbO3）。',
    expectedTopFormulaIds: ['ref-board-laser-crystals'],
    expectedNoteTerms: ['Nd:GdVO4', 'Nd:YVO4', 'Nd:YAG', 'KBBF', 'LBO', 'BBO', 'KTP', 'LiNbO3'],
    minNoteHits: 6,
    requireTop1: true,
  },
  {
    id: 'BF05',
    nodeTag: '重点10·全固态集成光路',
    kind: 'concept',
    title: '808 nm 泵浦 Nd:YVO4 输出 1064 nm 全固态激光器系统集成光路',
    prompt: '说明以 808 nm 泵浦源经过耦合聚焦入射 Nd:YVO4 晶体并经输出镜形成 1064 nm 激光的系统集成结构与各部分功能。',
    expectedTopFormulaIds: ['ref-board-laser-crystals'],
    expectedNoteTerms: ['808 nm', 'Nd:YVO4', '1064 nm', '输出镜'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF06',
    nodeTag: '重点·锁模与SESAM',
    kind: 'concept',
    title: '皮秒/飞秒被动锁模 SESAM 四大关键参数',
    prompt: '用于皮秒、飞秒激光器锁模的半导体可饱和吸收镜（SESAM）需要重点考核哪四个关键物理参数？',
    expectedTopFormulaIds: ['ref-board-modelocking-sesam'],
    expectedNoteTerms: ['SESAM', '弛豫时间', '调制深度', '非饱和损耗', '饱和通量'],
    minNoteHits: 4,
    requireTop1: true,
  },
  // ==================== 3. 表面疵病 ====================
  {
    id: 'BF07',
    nodeTag: '重点3·表面疵病',
    kind: 'concept',
    title: '表面疵病（麻点/划痕）显微镜参数评估与检验方法',
    prompt: '光学元件表面疵病检验如何通过显微镜观测麻点与划痕参数？常用的检测方法有哪些？',
    expectedTopFormulaIds: ['ref-surface-defects', 'ref-scratch-rating-rules'],
    expectedNoteTerms: ['麻点', '划痕', '显微镜', '目视法'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF08',
    nodeTag: '重点3·疵病等效计算',
    kind: 'calc',
    title: '矩形光学零件高宽比 < 5:1 等效圆直径计算',
    prompt: '矩形光学窗口长边 a = 30 mm，短边 b = 10 mm，按表面疵病规则求等效圆直径 D。',
    numericTargets: [{ label: 'D', expected: 0.02 }],
  },
  // ==================== 4 & 5. 面形与粗糙度 ====================
  {
    id: 'BF09',
    nodeTag: '重点4·面形误差',
    kind: 'concept',
    title: '低频宏观起伏（面形）评价参数 PV/RMS/PSD 与对波前畸变的影响',
    prompt: '为什么元件表面低频宏观起伏（面形误差）需用干涉仪（PV、RMS、PSD）或轮廓仪检测，它对激光波前畸变与光束质量有何影响？',
    expectedTopFormulaIds: ['ref-interferometer-pv-rms', 'ref-surface-psd-roughness'],
    expectedNoteTerms: ['PV', 'RMS', '干涉仪', '波前'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF10',
    nodeTag: '重点5·粗糙度',
    kind: 'concept',
    title: '微米级起伏（表面粗糙度 Ra/Rq）用白光干涉仪测量',
    prompt: '测量光学元件表面微米级起伏（粗糙度 Ra、Rq）通常使用什么仪器？评价高频粗糙度需确定哪几个要素？',
    expectedTopFormulaIds: ['ref-surface-psd-roughness', 'ref-interferometer-pv-rms'],
    expectedNoteTerms: ['白光干涉仪', 'Ra', 'Rq', '评定基准线'],
    minNoteHits: 3,
  },
  {
    id: 'BF11',
    nodeTag: '重点4·波前误差计算',
    kind: 'calc',
    title: '表面面形误差 Δh 折算正入射反射波前畸变 ΔW',
    prompt: '干涉仪测得反射镜表面面形误差 RMS 为 Δh = 30 nm，求正入射引入的反射波前畸变 ΔW。',
    numericTargets: [{ label: 'dW', expected: 60e-9 }],
  },
  // ==================== 6. 应力测量 ====================
  {
    id: 'BF12',
    nodeTag: '重点6·应力仪',
    kind: 'concept',
    title: '应力仪（偏光仪）测定光学玻璃内部残余应力方法',
    prompt: '光学元件残余内应力常采用应力仪测量，简述四大常用应力双折射测试方法。',
    expectedTopFormulaIds: ['ref-stress-test-methods'],
    expectedNoteTerms: ['干涉色法', '四分之一波片法', '读数偏光仪', '半影检偏器'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF13',
    nodeTag: '重点6·应力双折射计算',
    kind: 'calc',
    title: '1/4 波片法计算双折射光程差 δ',
    prompt: '用读数偏光仪（1/4 波片法）在波长 λ = 546 nm 下测得消光补偿转角 γ = 1.8°，求光学玻璃双折射光程差 δ。',
    numericTargets: [{ label: 'delta', expected: 5.46e-9 }],
  },
  // ==================== 7. 透反射率 ====================
  {
    id: 'BF14',
    nodeTag: '重点7·透反射率',
    kind: 'concept',
    title: '透反射率三大测定手段（分光光度计、双反射法、光腔衰荡法）对比',
    prompt: '光学膜层透反射率（透射率/高反射率）测试时，分光光度计、双反射法与光腔衰荡法（CRDS）各自的适用反射率区间和原理差异是什么？',
    expectedTopFormulaIds: ['ref-crds-vs-vw', 'ref-spectrophotometer'],
    expectedNoteTerms: ['分光光度计', '双反射法', '光腔衰荡法', 'CRDS'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF15',
    nodeTag: '重点7·CRDS高反计算',
    kind: 'calc',
    title: '光腔衰荡法（CRDS）测定超高反射率腔镜',
    prompt: '空气中谐振腔腔长 L = 0.50 m，CRDS 测得衰荡时间 τ = 25 μs，求高反腔镜平均反射率 R。',
    numericTargets: [{ label: 'R', expected: 1 - 0.5 / (C_VAC * 25e-6) }],
  },
  // ==================== 8. 偏振特性与光学系统指标 ====================
  {
    id: 'BF16',
    nodeTag: '重点8·偏振特性',
    kind: 'concept',
    title: '偏振度/消光比、PBS 与全斯托克斯偏振检测仪测量',
    prompt: '激光偏振特性测试中如何用偏振检测仪（全斯托克斯）、PBS（偏振分光棱镜）和 45° 偏振片测量偏振度与消光比？',
    expectedTopFormulaIds: ['ref-polarimetry-methods', 'ref-board-optics-system-params'],
    expectedNoteTerms: ['全斯托克斯', 'PBS', '偏振度', '消光比'],
    minNoteHits: 3,
  },
  {
    id: 'BF17',
    nodeTag: '重点8·光学系统核心参数',
    kind: 'concept',
    title: '光学元件焦距、中心偏、平行差、磁光隔离器与波片光程差',
    prompt: '黑板梳理的光学元件与系统指标中，焦距、曲率半径、中心偏、平行差、磁光隔离器、分辨力、散射损耗以及 λ/2、λ/4 波片光程差分别表征什么？',
    expectedTopFormulaIds: ['ref-board-optics-system-params'],
    expectedNoteTerms: ['中心偏', '平行差', '磁光隔离器', '分辨力', '散射损耗'],
    minNoteHits: 4,
    requireTop1: true,
  },
  {
    id: 'BF18',
    nodeTag: '重点8·偏振消光比计算',
    kind: 'calc',
    title: '正交检偏法计算偏振消光比 PER (dB)',
    prompt: '用偏振片测得主偏振方向最大透射功率 P_max = 100 mW，正交方向最小透射功率 P_min = 0.1 mW，求偏振消光比 PER。',
    numericTargets: [{ label: 'PER', expected: 30 }],
  },
  // ==================== 9. 损伤阈值 ====================
  {
    id: 'BF19',
    nodeTag: '重点9·损伤阈值',
    kind: 'concept',
    title: '激光损伤阈值 LIDT 的 1-on-1 / S-on-1 测试规范与在线探测方法',
    prompt: '激光损伤阈值测试中 1-on-1 与 S-on-1 有何差异？在线检测与离线 100×~200× Nomarski 显微镜判定依据是什么？',
    expectedTopFormulaIds: ['ref-lidt-test-protocols', 'ref-lidt-online-comparison'],
    expectedNoteTerms: ['1-on-1', 'S-on-1', 'Nomarski', '永久性形貌'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF20',
    nodeTag: '重点9·损伤能量密度计算',
    kind: 'calc',
    title: '高斯光斑 d86.5 计算峰值损伤能量密度 H',
    prompt: '1-on-1 损伤阈值实验中，高斯 1/e² 光斑直径 d86.5 = 0.4 mm，临界单脉冲能量 E_p = 1.6 mJ，求峰值损伤能量密度 H。',
    numericTargets: [{ label: 'H', expected: 1.6e-3 / ((Math.PI * Math.pow(0.4e-3, 2)) / 8) }],
  },
  // ==================== 11 & 12. 功率计与能量计（探测器类型 + 响应时间） ====================
  {
    id: 'BF21',
    nodeTag: '重点11·功率计5类',
    kind: 'concept',
    title: '五大激光功率计量程与响应时间对照（光电/热释电/吸收体/热电堆/光压）',
    prompt: '黑板列举的五类激光功率计（光电型 nW~mW/ns、热释电型 μs、吸收体水冷 s、热电堆型 s、光压型 ms）各自的量程与响应时间特点是什么？',
    expectedTopFormulaIds: ['ref-high-power-meter'],
    expectedNoteTerms: ['光电型', '热释电', '流水式', '热电堆', '光压'],
    minNoteHits: 4,
    requireTop1: true,
  },
  {
    id: 'BF22',
    nodeTag: '重点12·能量计2类',
    kind: 'concept',
    title: '脉冲激光能量计两大类型（光电型 ns / 热释电型 μs）选型',
    prompt: '脉冲激光能量测量常用的光电型（ns 级响应）与热释电型（μs 级响应）能量计分别适用于什么脉冲测试场景？',
    expectedTopFormulaIds: ['ref-high-power-meter'],
    expectedNoteTerms: ['光电型', '热释电'],
    minNoteHits: 2,
    requireTop1: true,
  },
  {
    id: 'BF23',
    nodeTag: '重点11·流水量热计计算',
    kind: 'calc',
    title: '高能吸收体（水冷）功率计计算激光平均功率 P',
    prompt: '水冷流水式激光功率计水流量 ṁ = 0.2 kg/s，稳态水温升 ΔT = 5.0 K（水比热容 4184 J/(kg·K)），求激光平均功率 P。',
    numericTargets: [{ label: 'P', expected: 4184 }],
  },
  // ==================== 13. 光谱、波长与线宽 ====================
  {
    id: 'BF24',
    nodeTag: '重点13·光谱波长精度',
    kind: 'concept',
    title: '波长计 (pm级) vs 光谱仪 (nm级) 精度差异与 F-P/迈克尔逊/拍频外差测线宽',
    prompt: '激光波长与线宽测量中，波长计（pm 级）和光谱仪（nm 级）精度有何不同？光栅、F-P 法布里-珀罗干涉仪、迈克尔逊干涉仪及拍频外差四种方式分别用于什么测量？',
    expectedTopFormulaIds: ['ref-board-spectrum-wavelength-linewidth'],
    expectedNoteTerms: ['波长计', '光谱仪', '光栅', 'F-P', '迈克尔逊', '拍频外差'],
    minNoteHits: 5,
    requireTop1: true,
  },
  {
    id: 'BF25',
    nodeTag: '重点13·F-P精细度与线宽',
    kind: 'calc',
    title: 'F-P 标准具自由光谱区 FSR 与半峰全宽求精细度',
    prompt: '用 F-P 干涉仪测得单频激光透射峰自由光谱区 FSR = 1.5 GHz，半峰全宽 FWHM = 5.0 MHz，求 F-P 腔精细度 F。',
    numericTargets: [{ label: 'F', expected: 300 }],
  },
  // ==================== 14. 频率、相位噪声与脉宽 ====================
  {
    id: 'BF26',
    nodeTag: '重点14·频率与相位噪声',
    kind: 'concept',
    title: '激光脉冲频率与相位噪声测量仪器（示波器50Ω / 频谱仪 / 光电探测器）',
    prompt: '黑板第14点中，测量激光脉冲重复频率及相位噪声常使用示波器（50 Ω 阻抗匹配）、频谱仪与光电探测器，它们的作用分别是什么？',
    expectedTopFormulaIds: ['ref-gb41572-pulse-timing'],
    expectedNoteTerms: ['50 Ω', '频谱仪', '光电探测器', '相位噪声'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF27',
    nodeTag: '重点14·脉宽4档分级测量',
    kind: 'concept',
    title: 'CW / ms~μs / ns~ps / fs~as 四档脉宽对应测量设备 (光电/自相关仪/SPIDER/FROG)',
    prompt: '对于 CW 连续光、ms~μs 脉冲、ns~ps 脉冲、fs~as 超短脉冲四档脉宽，如何选用光电探测器、自相关仪、SPIDER 和 FROG？',
    expectedTopFormulaIds: ['ref-ultrafast-pulse-width', 'ref-gb41572-pulse-timing'],
    expectedNoteTerms: ['光电探测器', '自相关仪', 'SPIDER', 'FROG'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF28',
    nodeTag: '重点14·sech²去卷积与TBP',
    kind: 'calc',
    title: 'sech² 飞秒锁模脉宽自相关去卷积与变换极限光谱带宽',
    prompt: '二阶自相关仪测得 SESAM 锁模飞秒脉冲（sech² 波形）自相关宽度 τ_ac = 100 fs，求真实脉宽 τ_p 与变换极限频率带宽 Δν。',
    numericTargets: [
      { label: 'tauP', expected: 0.6482 * 100e-15 },
      { label: 'dNu', expected: 0.315 / (0.6482 * 100e-15) },
    ],
  },
  // ==================== 15. 光束质量（近场/远场） ====================
  {
    id: 'BF29',
    nodeTag: '重点15·光束质量近远场',
    kind: 'concept',
    title: '近场光斑均匀性（CCD/光束质量分析仪/套孔法）与远场评价（M²/β/发散角）',
    prompt: '黑板第15点中，激光近场（均匀性、分布、光束对称性）常用 CCD、光束质量分析仪、红外相机和套孔法，远场采用 M²、β 与散射探针法分别怎么测试？',
    expectedTopFormulaIds: ['ref-beam-profile-methods', 'ref-far-field-beam-quality'],
    expectedNoteTerms: ['CCD', '光束质量分析仪', '套孔法', 'M²', 'β'],
    minNoteHits: 4,
  },
  {
    id: 'BF30',
    nodeTag: '重点15·近场红外相机',
    kind: 'concept',
    title: '中红外与近场光强分布测量设备（红外相机/空心探针）',
    prompt: '测试近场光斑分布和功率密度均匀性时，可见波段与高功率/红外波段分别如何选用光束质量分析仪、红外相机或空心探针？',
    expectedTopFormulaIds: ['ref-beam-profile-methods'],
    expectedNoteTerms: ['光束质量分析仪', '红外相机', '空心探针', 'CCD'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF31',
    nodeTag: '重点15·M²因子计算',
    kind: 'calc',
    title: '已知束腰直径 d₀ 与半角发散角 θ 计算光束质量因子 M²',
    prompt: '波长 λ = 1064 nm 固体激光器束腰直径 d₀ = 2.0 mm，远场半角发散角 θ = 1.0 mrad，求光束质量因子 M²。',
    numericTargets: [{ label: 'M2', expected: (Math.PI * 2e-3 * 1e-3) / (2 * 1064e-9) }],
  },
  // ==================== 16. 传输特性与指向稳定性（含新增计算公式） ====================
  {
    id: 'BF32',
    nodeTag: '重点16·传输特性',
    kind: 'concept',
    title: '远场传输特性三大核心指标：桶中功率 PIB、斯特列尔比 SR、远场指向稳定性',
    prompt: '强激光远场传输特性主要考核哪三项核心指标？说明桶中功率、斯特列尔比与远场指向稳定性（10~100 μrad / 1.5 mrad）的含义。',
    expectedTopFormulaIds: ['ref-far-field-beam-quality'],
    expectedNoteTerms: ['桶中功率', '斯特列尔比', '远场指向稳定性', '10~100 μrad'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF33',
    nodeTag: '重点16·指向稳定性正算',
    kind: 'calc',
    title: '焦面质心漂移 Δx 与透镜焦距 f 求远场指向漂移角 θ_drift',
    prompt: '在远场指向稳定性测试中，采用焦距 f = 500 mm 长焦距透镜，CCD 测得焦平面光斑质心漂移量 Δx = 25 μm，求远场指向漂移角 θ_drift。',
    numericTargets: [{ label: 'thetaDrift', expected: 25e-6 / 0.5 }],
  },
  {
    id: 'BF34',
    nodeTag: '重点16·指向稳定性逆算',
    kind: 'calc',
    title: '由远场指向稳定性指标 θ_drift 与焦距 f 反求焦面质心允许漂移 Δx',
    prompt: '要求某激光系统远场指向稳定性（指向漂移角）优于 θ_drift = 50 μrad，在焦距 f = 800 mm 的聚焦光路焦面上，反求允许的光斑质心漂移 Δx。',
    numericTargets: [{ label: 'dx', expected: 50e-6 * 0.8 }],
  },
  {
    id: 'BF35',
    nodeTag: '重点16·桶中功率计算',
    kind: 'calc',
    title: '计算远场桶中功率占比 PIB',
    prompt: '远场激光传输特性测试中，目标圆桶内接收功率 P_bucket = 865 W，激光总输出功率 P_total = 1000 W，求桶中功率 PIB。',
    numericTargets: [{ label: 'PIB', expected: 0.865 }],
  },
  // ==================== 17. 激光雷达与三维成像（含新增计算公式） ====================
  {
    id: 'BF36',
    nodeTag: '重点17·激光雷达指标',
    kind: 'concept',
    title: '激光雷达与激光三维成像仪核心技术指标（探测距离/视场角/点频/帧频）',
    prompt: '黑板第17点中，激光雷达与激光三维成像仪主要考核哪四大核心性能参数（探测距离、视场角、点频、帧频）？',
    expectedTopFormulaIds: ['ref-board-lidar-3d-imaging'],
    expectedNoteTerms: ['探测距离', '视场角', '点频', '帧频'],
    minNoteHits: 4,
    requireTop1: true,
  },
  {
    id: 'BF37',
    nodeTag: '重点17·激光雷达测距正算',
    kind: 'calc',
    title: '飞行时间（ToF）激光雷达由往返时间 Δt 计算探测距离 R',
    prompt: '脉冲飞行时间激光雷达（LiDAR）测得目标回波激光往返飞行时间 Δt = 4.0 μs，求目标探测距离 R。',
    numericTargets: [{ label: 'R', expected: (C_VAC * 4e-6) / 2 }],
  },
  {
    id: 'BF38',
    nodeTag: '重点17·激光雷达测距逆算',
    kind: 'calc',
    title: '已知目标探测距离 R 反算激光雷达回波往返飞行时间 Δt',
    prompt: '远距离激光雷达对 R = 15 km 远处无人机目标进行测距，反求脉冲激光回波的往返飞行时间 Δt。',
    numericTargets: [{ label: 'dt', expected: (2 * 15000) / C_VAC }],
  },
  // ==================== 18. 激光辐射安全（人眼/皮肤与护目镜） ====================
  {
    id: 'BF39',
    nodeTag: '重点18·辐射安全分级',
    kind: 'concept',
    title: '激光辐射安全 1/2/3/4 类分级及波段对眼与皮肤的危害差异',
    prompt: '激光辐射安全 1、2、3R/3B、4 类安全等级的划分依据是什么？各波段激光对人眼和皮肤分别造成何种损伤？',
    expectedTopFormulaIds: ['ref-gb7247-safety-classes', 'ref-uv-laser-hazard', 'ref-vis-nir-laser-hazard', 'ref-ir-laser-hazard'],
    expectedNoteTerms: ['Class 1', 'Class 3B', 'Class 4', '漫反射'],
    minNoteHits: 3,
    requireTop1: true,
  },
  {
    id: 'BF40',
    nodeTag: '重点18·护目镜OD安全计算',
    kind: 'calc',
    title: '355 nm 连续激光安全防护护目镜最小 OD 值计算',
    prompt: '355 nm 连续紫外激光光束直径 d = 3 mm，平均功率 P = 3 W（UVA 连续长期人眼 MPE = 10 W/m²），求防护护目镜所需最小光密度 OD。',
    numericTargets: [{ label: 'OD', expected: Math.log10((4 * 3) / (Math.PI * 9e-6 * 10)) }],
  },
];
