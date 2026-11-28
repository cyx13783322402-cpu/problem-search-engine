/**
 * 5 套仿真试卷严格评测基准（P0 基线）
 * 全部使用试卷原题原文，不注入任何额外提示词。
 */

export interface StrictNumericTarget {
  label: string;
  expected: number;
  relTol?: number;
  absTol?: number;
}

export interface StrictLidtTableCase {
  points: Array<{ fluence: number; probability: number }>;
  expectedThreshold: number;
  expectedR2: number;
}

export interface StrictExamQuestion {
  id: string;
  examIndex: 1 | 2 | 3 | 4 | 5;
  section: 'fill' | 'choice' | 'short' | 'calc';
  maxScore: number;
  /** 原题原文 */
  prompt: string;
  /** 知识类评分要点（每组内任一关键词命中即算该要点命中） */
  knowledgePoints?: string[][];
  /** 知识点满分权重（对复合题有效，如简答3前半问7分） */
  knowledgeMaxScore?: number;
  /** 数值类目标量 */
  numericTargets?: StrictNumericTarget[];
  /** 数值满分权重（对复合题有效，如简答3后半问8分） */
  numericMaxScore?: number;
  /** LIDT 表格拟合专用 */
  lidtTable?: StrictLidtTableCase;
}

export const STRICT_MOCK_EXAM_CASES: StrictExamQuestion[] = [
  // ==================== 仿真卷（一） ====================
  {
    id: 'E1-F1', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '1、国家标准或工程中对光学元件表面疵病进行分类时，通常以长宽比（　　　）为界限，大于该比值的称为（　　　），小于该比值的称为麻点。',
    knowledgePoints: [['4:1', '4：1'], ['划痕']],
  },
  {
    id: 'E1-F2', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '2、在分光光度计中，配置（　　　）或（　　　）绝对反射测量附件后，无需标准反射镜即可实现高准确度反射比测量，其测量不确定度可达约 0.1%。',
    knowledgePoints: [['VW', 'V-W'], ['VN', 'V-N']],
  },
  {
    id: 'E1-F3', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '3、对于实际工程中的部分偏振光与非偏振光，常采用四参量（　　　）矢量 (S0, S1, S2, S3) 进行描述，其偏振度 DOP 的表达式为（　　　）。',
    knowledgePoints: [['Stokes', '斯托克斯'], ['√(S₁²+S₂²+S₃²)/S₀', '√(S1^2', 'DOP =']],
  },
  {
    id: 'E1-F4', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '4、光学玻璃内部应力双折射常用的四大测量方法包括：干涉色法、（　　　）、（　　　）和补偿式玻璃应力测试法。',
    knowledgePoints: [['四分之一波片法', '1/4波片法'], ['半影检偏器法']],
  },
  {
    id: 'E1-F5', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '5、现代强激光光学元件表面轮廓按空间频率可分为三段：低频面形误差、中频波纹度和（　　　），其中低频面形主要用 PV 值和 RMS 值评价，而高频部分主要用（　　　）和 Rq 评价。',
    knowledgePoints: [['高频粗糙度'], ['算术平均偏差 Ra', 'Ra']],
  },
  {
    id: 'E1-C1', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '1、下列关于激光器谐振腔的说法中，正确的有（　　）。A. 谐振腔提供正反馈并决定激光的空间模式与频率特性 B. 普通全反射镜具有较强的纵模选择能力 C. 腔内插入 F-P 标准具可用于单纵模选择 D. 谐振腔总损耗包括透射输出损耗、散射损耗与吸收损耗等',
    knowledgePoints: [['F-P 标准具', '纵模选择'], ['普通全反镜无选频', '不选模']],
  },
  {
    id: 'E1-C2', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '2、测量高反射镜（R > 99.99%）的反射率时，最适宜采用的方法是（　　）。A. 单次反射法 B. V-W 二次反射法 C. 光腔衰荡法（CRDS） D. 目视比较法',
    knowledgePoints: [['光腔衰荡法', 'CRDS']],
  },
  {
    id: 'E1-C3', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '3、下列仪器中，可用于测量纳秒级脉冲激光波形及脉冲宽度的有（　　）。A. 高速光电探测器 + 宽带示波器 B. 二阶强度自相关仪 C. 频率分辨光学开关（FROG） D. 流水式功率计',
    knowledgePoints: [['光电二极管', '光电探测器', '示波器']],
  },
  {
    id: 'E1-C4', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '4、关于光束参数乘积 BPP 与光束质量因子 M²，下列说法正确的有（　　）。A. 理想基模高斯光束的 M² = 1 B. BPP 定义为束腰半径 ω0 与远场发散半角 θ 的乘积 C. BPP 越小，说明光束质量越好、越容易聚焦 D. 光束经过理想无像差薄透镜变换后，M² 保持不变',
    knowledgePoints: [['BPP'], ['M²', 'M^2']],
  },
  {
    id: 'E1-C5', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '5、在光学元件表面质量检验中，下列属于激光损伤阈值（LIDT）常用测试方法的是（　　）。A. 1-on-1 测试法 B. S-on-1 测试法 C. R-on-1 测试法 D. 掠射法',
    knowledgePoints: [['1-on-1'], ['S-on-1'], ['R-on-1']],
  },
  {
    id: 'E1-C6', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '6、某波长 λ = 1064 nm 的准直激光束，经焦距 f\' = 100 mm、入瞳通光口径 D = 10 mm 的理想透镜聚焦，其焦平面处衍射极限艾里斑直径（d_Airy = 2.44 λ f\' / D）约为（　　）。',
    numericTargets: [{ label: 'd_Airy', expected: 25.9616e-6 }],
  },
  {
    id: 'E1-C7', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '7、依据 JJG 249-2023《0.1 mW～200 W 激光功率计检定规程》，功率计检定的主要计量性能指标包括（　　）。A. 接收面空间不均匀性 B. 量程内非线性误差 C. 相对示值误差 D. 半小时稳定性',
    knowledgePoints: [['空间不均匀性'], ['非线性误差'], ['相对示值误差']],
  },
  {
    id: 'E1-C8', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '8、针对万瓦级高功率连续工业激光器的光斑轮廓测量，下列方法中适用的是（　　）。A. CCD 相机直接照射法 B. 空心旋转探针法 C. 实心探针法 D. 辐带轮法',
    knowledgePoints: [['空心旋转探针法', '空心探针'], ['实心探针法', '辐带轮法']],
  },
  {
    id: 'E1-C9', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '9、评价远场高能激光光束质量的常用指标包括（　　）。A. 桶中功率（PIB） B. 桶中功率比（BQ） C. 斯特列尔比（S_R） D. 衍射极限倍率 β 因子',
    knowledgePoints: [['PIB', '桶中功率'], ['BQ'], ['斯特列尔比'], ['β']],
  },
  {
    id: 'E1-C10', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '10、根据 GB/T 7247.1-2024，下列关于激光产品安全分级的说法正确的有（　　）。A. Class 1 激光器在可预见的工作条件下均安全 B. Class 2 仅适用于 400 nm ~ 700 nm 可见光波段 C. Class 3B 激光器的漫反射光通常具有严重火灾和伤眼风险 D. Class 4 激光器必须设置联锁装置、安全挡板及防护隔离措施',
    knowledgePoints: [['Class 1', '1 类'], ['Class 2', '2 类'], ['Class 4', '4 类']],
  },
  {
    id: 'E1-S1', examIndex: 1, section: 'short', maxScore: 5,
    prompt: '1、简述 V-W 双反射法测量光学元件反射比的基本原理及相比单次反射法的主要优势（5分）。',
    knowledgePoints: [['V-W', '二次反射'], ['R²', '消除标定偏差', '标定误差']],
  },
  {
    id: 'E1-S2', examIndex: 1, section: 'short', maxScore: 10,
    prompt: '2、简述强激光光学元件表面中频波纹度（周期约 0.12 mm ~ 数十 mm）的主要物理危害及常用评价参数（10分）。',
    knowledgePoints: [['自聚焦'], ['PSD', '功率谱密度'], ['GRMS', '梯度均方根']],
  },
  {
    id: 'E1-S3', examIndex: 1, section: 'short', maxScore: 15,
    prompt: '3、简述可见光与近红外波段（400 nm ~ 1400 nm）激光对人眼造成的危害特点（7分）；某实验室研制的 1064 nm 连续激光器输出功率 5 W、光束直径 2 mm，已知该条件下人眼最大允许照射量 MPE = 5 mW/cm²，请计算所需护目镜的最小光密度（OD）值并给出选型建议（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['视网膜'], ['1400', '不可见', '屈光']],
    numericMaxScore: 8,
    numericTargets: [{ label: 'OD', expected: 4.50285 }],
  },
  {
    id: 'E1-Q1', examIndex: 1, section: 'calc', maxScore: 10,
    prompt: '1、已知某波长 λ = 1064 nm 的激光器输出连续功率 P = 20 W，测得其束腰半径 ω₀ = 0.5 mm，远场发散半角 θ = 1.2 mrad。试计算该光束的光束质量因子 M²、瑞利长度 z_R 以及光束亮度 B（10分）。',
    numericTargets: [
      { label: 'M2', expected: 1.77157 },
      { label: 'zR', expected: 0.41667 },
      { label: 'B', expected: 5.62895e12 },
    ],
  },
  {
    id: 'E1-Q2', examIndex: 1, section: 'calc', maxScore: 20,
    prompt: '2、采用光腔衰荡法（CRDS）测量某超高反射率腔镜的反射率：（1）已知谐振腔腔长为 L，腔内真空光速为 c，试推导出单镜反射率 R 与腔内光强衰荡时间 τ 之间的近似数学关系式，并说明该方法的抗干扰优势（10分）；（2）在腔长 L = 0.5 m 的条件下，测得 8 组衰荡时间数据为 24.8, 25.1, 24.9, 25.2, 25.0, 24.7, 25.3, 25.0 μs（c = 3.0 × 10⁸ m/s），计算平均反射率 R 及单镜总损耗（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['CRDS', '光腔衰荡'], ['不受光源功率起伏', '衰荡时间']],
    numericMaxScore: 10,
    numericTargets: [
      { label: 'R', expected: 0.9999333, relTol: 1e-4 },
      { label: 'loss', expected: 66.667e-6, relTol: 0.02 },
    ],
  },

  // ==================== 仿真卷（二） ====================
  {
    id: 'E2-F1', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '1、激光功率计按探测原理主要分为五大类：光电型、热释电型、光辐射计型、（　　　）和（　　　）。',
    knowledgePoints: [['体吸收型'], ['流水式']],
  },
  {
    id: 'E2-F2', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '2、依据 JJG 249-2023 激光功率计检定规程，合格功率计的接收面空间不均匀性一般应不大于（　　　），量程内非线性误差一般不超过（　　　）。',
    knowledgePoints: [['≤ 5%', '5%'], ['≤ ±5%', '±5%']],
  },
  {
    id: 'E2-F3', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '3、依据 GB/T 41572-2022，表征脉冲激光时域波形的基本参数中，半高全宽简称为（　　　），脉冲上升时间通常定义为脉冲前沿从峰值的（　　　）上升至 90% 所需的时间。',
    knowledgePoints: [['FWHM'], ['10%~90%', '10%']],
  },
  {
    id: 'E2-F4', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '4、根据 GJB 7367-2011 与 GB/T 32831-2016，高能激光光束质量评价常采用（　　　）（简称 PIB）和衍射极限倍率（　　　）因子。',
    knowledgePoints: [['桶中功率'], ['β 因子', 'β因子']],
  },
  {
    id: 'E2-F5', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '5、光学元件表面质量标注为 60/40 时，数字 60 表示最大容许麻点直径为（　　　）mm；在判定划痕时，同一零件上长划痕累计总长度一般不得超过等效直径 D 的（　　　）。',
    knowledgePoints: [['0.60 mm', '0.60'], ['D/4']],
  },
  {
    id: 'E2-C1', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '1、面对千瓦至数十千瓦级高能激光功率测量，工程上常用的量热计探测体制包括（　　）。A. 被动吸收体热容型 B. 主动水冷盘/腔型 C. 水流直接吸收体积吸收型 D. 半导体光电二极管型',
    knowledgePoints: [['被动吸收体'], ['主动冷却', '水冷'], ['水流直接吸收']],
  },
  {
    id: 'E2-C2', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '2、下列参量中，属于脉冲激光器独有的时域/能量表征参量的有（　　）。A. 单脉冲能量 B. 脉冲峰值功率 C. 重复频率 D. 占空比',
    knowledgePoints: [['脉冲能量', '峰值功率'], ['占空比']],
  },
  {
    id: 'E2-C3', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '3、使用二阶强度自相关仪测量超短脉冲宽度时，若假定脉冲为双曲正割（sech²）波形，其由自相关曲线半高宽换算实际脉宽的反卷积系数约为（　　）。',
    knowledgePoints: [['0.648']],
  },
  {
    id: 'E2-C4', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '4、下列方法中，可用于激光器输出光束偏振态全面测量（获取全部 4 个 Stokes 参量）的是（　　）。A. 旋转 1/4 波片 + 固定检偏器法 B. 单块布儒斯特片法 C. 光电二极管直接探测法 D. 刀口扫描法',
    knowledgePoints: [['旋转 1/4 波片']],
  },
  {
    id: 'E2-C5', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '5、评价光学表面高频微观轮廓粗糙度时，最常用的两个幅度参数是（　　）。A. 峰谷值 PV B. 轮廓算术平均偏差 Ra C. 轮廓均方根偏差 Rq D. 功率谱密度 PSD',
    knowledgePoints: [['Ra'], ['Rq']],
  },
  {
    id: 'E2-C6', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '6、某波长 λ = 532 nm 的绿光激光器，其单个光子的能量约为（已知 h = 6.626 × 10⁻³⁴ J·s，c = 3.0 × 10⁸ m/s，1 eV = 1.602 × 10⁻¹⁹ J）（　　）。',
    numericTargets: [{ label: 'E_photon_J', expected: 3.7364e-19 }],
  },
  {
    id: 'E2-C7', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '7、依据 GB/T 16601 系列标准，激光损伤阈值测试中用于判断样品是否发生永久性损伤的常用手段包括（　　）。A. 在线激光散射突变探测 B. 等离子体闪光光电探测 C. 离线 100× ~ 200× Nomarski 显微镜检查 D. 红外热像仪粗测',
    knowledgePoints: [['散射突变'], ['等离子体闪光'], ['Nomarski']],
  },
  {
    id: 'E2-C8', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '8、根据 GB/T 30863 及激光护目镜选型规范，护目镜工作模式代号中，对应巨脉冲（调 Q 脉冲，1 ns ~ 1 μs）和锁模超短脉冲（< 1 ns）的代号分别是（　　）。',
    knowledgePoints: [['R（巨脉冲', '巨脉冲'], ['M（锁模', '锁模']],
  },
  {
    id: 'E2-C9', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '9、下列关于万瓦级激光功率计三级量值传递定标体系的说法，正确的有（　　）。A. 通常由百瓦级基准功率计逐级传递至千瓦分束器、万瓦分束器 B. 采用大口径分束定标可解决无直接万瓦绝对基准的难题 C. 系统的扩展不确定度（k=2）通常在 8% ~ 9% 量级 D. 可直接用毫瓦级光电探头测量万瓦激光',
    knowledgePoints: [['三级量值传递'], ['(8~9)%', '8%~9%']],
  },
  {
    id: 'E2-C10', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '10、下列属于激光四大基本特性的是（　　）。A. 单色性好 B. 相干性好 C. 方向性好 D. 高亮度',
    knowledgePoints: [['单色性'], ['相干性'], ['方向性'], ['高亮度']],
  },
  {
    id: 'E2-S1', examIndex: 2, section: 'short', maxScore: 5,
    prompt: '1、简述移动刀口法测量激光光斑直径的基本原理（5分）。',
    knowledgePoints: [['移动刀口法'], ['84%/16%']],
  },
  {
    id: 'E2-S2', examIndex: 2, section: 'short', maxScore: 10,
    prompt: '2、简述千瓦至万瓦级超高功率激光功率计的常见探测体制，并说明万瓦激光功率计三级量值传递的定标思路（10分）。',
    knowledgePoints: [['被动吸收体'], ['主动冷却', '水冷'], ['三级量值传递']],
  },
  {
    id: 'E2-S3', examIndex: 2, section: 'short', maxScore: 15,
    prompt: '3、简述脉冲激光器相比连续激光器在激光安全分级（GB/T 7247.1）判据上的特殊要求（7分）；某 532 nm 调 Q 纳秒脉冲激光器，单脉冲能量 E = 10 mJ、脉冲宽度 τ = 10 ns、光斑直径 d = 2 mm，已知该条件下单脉冲最大允许照射量 MPE = 5 × 10⁻⁷ J/cm²，请计算所需护目镜最小 OD 值并指出应选用的工作模式代号（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['单脉冲'], ['平均功率']],
    numericMaxScore: 8,
    numericTargets: [{ label: 'OD', expected: 5.80388 }],
  },
  {
    id: 'E2-Q1', examIndex: 2, section: 'calc', maxScore: 10,
    prompt: '1、用高速光电探测器与宽带示波器测量某脉冲激光器的时域参数，测得脉冲宽度（FWHM）τ_meas = 12 ns，已知测试系统的响应时间 τ_sys = 5 ns，激光器重复频率 f_rep = 20 Hz，单脉冲能量 E = 20 mJ。试计算修正后的实际激光脉宽 τ_actual、脉冲峰值功率 P_peak、平均功率 P_avg 以及脉冲占空比 D（10分）。',
    numericTargets: [
      { label: 'tau_actual', expected: 10.9087e-9 },
      { label: 'P_peak', expected: 1.8334e6 },
      { label: 'P_avg', expected: 0.40 },
      { label: 'duty_cycle', expected: 2.1817e-7 },
    ],
  },
  {
    id: 'E2-Q2', examIndex: 2, section: 'calc', maxScore: 20,
    prompt: '2、依据 JJF 1059.1-2012《测量不确定度评定与表示》对某 100 W 级激光功率计进行示值校准：（1）写出 A 类标准不确定度 u_A、合成标准不确定度 u_c、扩展不确定度 U（k=2）以及相对示值误差 δ 的计算公式（10分）；（2）在标准功率值 P_ref = 100.0 W 下测得 8 次读数：101.2, 100.8, 101.5, 101.0, 100.9, 101.4, 101.1, 100.9 W，已知 B 类标准不确定度 u_B = 0.50 W，计算平均值 P̄、相对示值误差 δ、A 类不确定度 u_A 及扩展不确定度 U（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['s/√n', 'A 类'], ['u_c'], ['示值误差']],
    numericMaxScore: 10,
    numericTargets: [
      { label: 'mean_P', expected: 101.1 },
      { label: 'rel_err_pct', expected: 0.011 },
      { label: 'u_A', expected: 0.08864 },
      { label: 'U', expected: 1.0156 },
    ],
  },

  // ==================== 仿真卷（三） ====================
  {
    id: 'E3-F1', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '1、根据 GB/T 16601-2017，激光损伤阈值测试中，（　　　）方法用于测量样品的本征单发损伤阈值，而（　　　）方法用于揭示多脉冲辐照下的累积损伤与热疲劳效应。',
    knowledgePoints: [['1-on-1'], ['S-on-1']],
  },
  {
    id: 'E3-F2', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '2、在激光损伤测试后的离线形貌检查中，常采用放大倍数为 100× ~ 200× 的（　　　）微分干涉相衬显微镜来确认样品表面是否产生（　　　）变化。',
    knowledgePoints: [['Nomarski'], ['永久性形貌']],
  },
  {
    id: 'E3-F3', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '3、对于光学元件消光比性能的测量，偏振消光比 PER 的分贝定义式为 PER(dB) =（　　　）；当待测器件工作在 400 nm ~ 700 nm 波段时，利用人眼 0.25 s 眨眼反射保护的激光安全等级为（　　　）类，其功率上限为 1 mW。',
    knowledgePoints: [['10·log₁₀', '10 * log10', '10·log10'], ['Class 2', '2类', '2 类']],
  },
  {
    id: 'E3-F4', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '4、使用 Senarmont（四分之一波片）法测量光学元件内部应力双折射时，若入射光波长为 λ，检偏器旋转消光角为 γ（弧度），则测得的光程差 δ =（　　　）；若材料厚度为 d、应力光系数为 B，则内部机械应力 σ =（　　　）。',
    knowledgePoints: [['λγ/π', 'λ·γ / π'], ['δ / (B · P', 'B·P·l', 'B · l']],
  },
  {
    id: 'E3-F5', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '5、光学元件表面涂镀多层高反膜后，当反射率处于 90% ~ 99.5% 之间时，常采用（　　　）反射法消除探测器标定误差；而当反射率 R > 99.99% 甚至损耗达 ppm 量级时，必须采用（　　　）法。',
    knowledgePoints: [['V-W', '双反射'], ['CRDS', '光腔衰荡']],
  },
  {
    id: 'E3-C1', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '1、下列关于激光损伤在线探测方法中"散射光探测法"与"等离子体闪光法"的说法，正确的有（　　）。A. 散射光法通过监测探测光束在辐照点处散射强度的突变来判定损伤 B. 等离子体闪光法响应速度极快，适合纳秒脉冲激光损伤在线触发 C. 两种方法均无需在实验后使用离线显微镜进行复核确认 D. 两者均可用于 1-on-1 和 S-on-1 自动化测试系统',
    knowledgePoints: [['散射突变'], ['等离子体闪光']],
  },
  {
    id: 'E3-C2', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '2、光学薄膜的吸收损耗主要来源于材料本征吸收、杂质吸收与界面吸收，工程上常采用哪些高精度方法测量薄膜的弱吸收（　　）。A. 激光量热计法 B. 光热偏转/光热共路干涉法 C. 普通透射法直接相减 D. 腔衰荡损耗差分法',
    knowledgePoints: [['吸收', 'CRDS']],
  },
  {
    id: 'E3-C3', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '3、拉曼散射与瑞利散射的本质区别在于（　　）。A. 瑞利散射是弹性散射，散射光频率不变 B. 拉曼散射是非弹性散射，伴随分子振动/转动能级跃迁 C. 拉曼散射会产生频率红移的斯托克斯线和频率蓝移的反斯托克斯线 D. 常温下反斯托克斯线的强度通常远强于斯托克斯线',
    knowledgePoints: [['非弹性散射'], ['斯托克斯']],
  },
  {
    id: 'E3-C4', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '4、下列关于高能激光器冷却系统的说法，正确的有（　　）。A. 冷却系统主要用于带走泵浦产热，抑制热透镜效应与热致双折射 B. 冷却不良会导致谐振腔失调、光束质量 M² 急剧恶化 C. 冷却系统不属于高能激光器的基本组成部分 D. 固体板条或光纤激光器常采用水冷或相变冷却',
    knowledgePoints: [['冷却系统']],
  },
  {
    id: 'E3-C5', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '5、依据 GB/T 27666《制造用激光光束质量评价方法》，工业加工激光重点测试的指标包括（　　）。A. 聚焦光斑直径 B. 焦点位置稳定性（热焦移） C. 瑞利长度（焦深） D. 光斑对称性',
    knowledgePoints: [['焦斑直径', '聚焦光斑'], ['焦移']],
  },
  {
    id: 'E3-C6', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '6、某未镀膜的折射率 n = 1.50 的光学玻璃片置于空气（n₀ = 1.00）中，激光正入射时单面的菲涅耳功率反射率 R 为（　　）。',
    numericTargets: [{ label: 'R', expected: 0.04 }],
  },
  {
    id: 'E3-C7', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '7、测量超短飞秒激光脉冲时，FROG 仪相比传统二阶强度自相关仪的突出优势在于（　　）。A. 无需预先假设脉冲波形（如高斯或 sech²） B. 可同时反演脉冲的时域强度包络与相位（啁啾）信息',
    knowledgePoints: [['FROG']],
  },
  {
    id: 'E3-C8', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '8、下列属于光学玻璃应力双折射"定性或半定量"快速测量方法的是（　　）。A. 干涉色法（简式偏光仪） B. Senarmont 法 C. 补偿式玻璃应力法 D. 半影检偏器法',
    knowledgePoints: [['干涉色法']],
  },
  {
    id: 'E3-C9', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '9、若某激光产品标注为 Class 3R（可见波段），则其连续输出功率上限为（　　）。',
    knowledgePoints: [['Class 3R', '5 mW']],
  },
  {
    id: 'E3-C10', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '10、计算高斯光束通过光学系统后的远场特性时，通常需要测量的基本物理量包括（　　）。A. 激光波长 λ B. 束腰直径 d₀ C. 远场发散角 Θ D. 元件表面粗糙度 Ra',
    knowledgePoints: [['远场发散角', 'M²']],
  },
  {
    id: 'E3-S1', examIndex: 3, section: 'short', maxScore: 5,
    prompt: '1、简述 S-on-1 激光损伤阈值测试方法的操作流程及其揭示的物理效应（5分）。',
    knowledgePoints: [['S-on-1'], ['累积损伤', '孵化效应']],
  },
  {
    id: 'E3-S2', examIndex: 3, section: 'short', maxScore: 10,
    prompt: '2、简述四分之一波片法（Senarmont 法）测量光学玻璃应力双折射的实验光路布置与测量原理（10分）。',
    knowledgePoints: [['Senarmont'], ['λγ/π']],
  },
  {
    id: 'E3-S3', examIndex: 3, section: 'short', maxScore: 15,
    prompt: '3、简述 GB/T 7247.1 中激光产品 Class 1、Class 2、Class 3B 和 Class 4 的安全划分依据与核心防护要求（7分）；某 1064 nm 连续激光器输出功率 P = 10 W，出口光束直径 d₀ = 2 mm，远场发散全角 Θ = 2 mrad，已知该波段人眼安全阈值 MPE = 50 W/m²，请计算其标称眼危害距离（NOHD）（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['Class 1'], ['Class 2'], ['Class 3B'], ['Class 4']],
    numericMaxScore: 8,
    numericTargets: [{ label: 'NOHD', expected: 251.313 }],
  },
  {
    id: 'E3-Q1', examIndex: 3, section: 'calc', maxScore: 10,
    prompt: '1、利用 Senarmont（四分之一波片）法测量一块厚度 d = 10 mm 的光学玻璃样品内部应力双折射，测试光源为波长 λ = 632.8 nm 的 He-Ne 激光，测得检偏器消光旋转角 γ = 18°，已知该玻璃的应力光系数 B = 2.8 × 10⁻¹² m²/N。试计算该处光程差 δ 及内部机械应力 σ（10分）。',
    numericTargets: [
      { label: 'delta', expected: 63.28e-9 },
      { label: 'sigma', expected: 2.26e6 },
    ],
  },
  {
    id: 'E3-Q2', examIndex: 3, section: 'calc', maxScore: 20,
    prompt: '2、按国标 GB/T 16601 1-on-1 方法对某 532 nm 增透膜样品进行激光损伤阈值测试：（1）简述如何由实测脉冲总能量 Q_i 和光斑能量分布计算有效光斑面积 A_eff 与峰值能量密度 H_i，并写出 1-on-1 线性最小二乘拟合求解损伤阈值 H_th 的完整数学公式（10分）；（2）实测 8 组数据计算 H_th 与决定系数 R²（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['1-on-1'], ['最小二乘']],
    numericMaxScore: 10,
    lidtTable: {
      points: [
        { fluence: 10.2, probability: 0 },
        { fluence: 11.5, probability: 10 },
        { fluence: 12.8, probability: 20 },
        { fluence: 13.6, probability: 30 },
        { fluence: 14.9, probability: 50 },
        { fluence: 15.8, probability: 60 },
        { fluence: 17.1, probability: 80 },
        { fluence: 18.5, probability: 100 },
      ],
      expectedThreshold: 10.75657,
      expectedR2: 0.98487,
    },
  },

  // ==================== 仿真卷（四） ====================
  {
    id: 'E4-F1', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '1、表面疵病检测方法中的（　　　）法通过接收表面缺陷产生的散射光能量来定量反演缺陷尺寸；而（　　　）法利用图像传感器与数字图像处理算法实现自动识别与评级。',
    knowledgePoints: [['散射能量分析法'], ['机器视觉法']],
  },
  {
    id: 'E4-F2', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '2、在偏振光学分析中，描述完全偏振相干光叠加通常使用 2 分量的（　　　）矢量；若光束为部分偏振光，其中 S0 表示总光强，则 S3 表示（　　　）偏振分量之差。',
    knowledgePoints: [['Jones'], ['圆偏振', '右旋与左旋圆']],
  },
  {
    id: 'E4-F3', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '3、激光器谐振腔内常选用窄带介质膜、（　　　）或（　　　）等色散/滤波元件来选择纵模。',
    knowledgePoints: [['光栅'], ['棱镜']],
  },
  {
    id: 'E4-F4', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '4、使用 CCD 相机配合光束分析仪测量中小功率光斑直径时，国标推荐采用二阶矩定义，即取 4σ 宽度；而对于功率极低的微瓦至毫瓦级激光，还可选用（　　　）法或（　　　）法测量光束轮廓。',
    knowledgePoints: [['小孔扫描法'], ['可变孔径光阑法']],
  },
  {
    id: 'E4-F5', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '5、光束质量因子 M² 的物理意义是实际光束的束腰宽度与远场发散角乘积相对于（　　　）的倍数；而高能激光常用的衍射极限倍率 β 因子则定义为实际远场发散角（或焦斑）与（　　　）的比值。',
    knowledgePoints: [['理想基模高斯光束', '衍射极限'], ['衍射极限']],
  },
  {
    id: 'E4-C1', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '1、关于工业制造用激光器光束质量评价（GB/T 27666），下列说法正确的有（　　）。A. 需关注聚焦光斑直径与瑞利长度（焦深） B. 热透镜效应引起的焦点位置漂移是关键评价项 C. 远场发散角可通过聚焦透镜焦平面处的光斑直径除以焦距求得 D. 工业切割焊接激光不需要测试功率稳定性',
    knowledgePoints: [['焦斑直径', '聚焦光斑'], ['焦移']],
  },
  {
    id: 'E4-C2', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '2、使用数字波面干涉仪检测平面或球面光学元件面形时，下列参数属于常用评价指标的是（　　）。A. 峰谷值 PV B. 均方根值 RMS C. 泽尼克（Zernike）多项式拟合像差 D. 划痕长度',
    knowledgePoints: [['PV'], ['RMS']],
  },
  {
    id: 'E4-C3', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '3、在偏振测量实验中，能够实现偏振态快速、完整测量的方法包括（　　）。A. 旋转 1/4 波片法 B. 双镜检测法 C. 正交偏光法（测消光比） D. 掠射法',
    knowledgePoints: [['旋转 1/4 波片'], ['双镜检测法']],
  },
  {
    id: 'E4-C4', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '4、有关"桶中功率（PIB）"与"桶中功率比（BQ）"的描述，正确的有（　　）。A. PIB 表示远场给定半径圆桶内包含的激光功率或能量 B. 实际测试中常取包含总能量 63.2% 或 86.5% 的桶半径来评价发散角 C. BQ 定义为实际与理想光束在相同远场桶内功率比值的倒数（或开方比） D. PIB 与光束在靶面上的能量集中度直接相关',
    knowledgePoints: [['PIB'], ['63.2%']],
  },
  {
    id: 'E4-C5', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '5、在激光损伤阈值测试的在线监测系统中，下列哪种方法存在"试验费用高、反应时间慢（10 ms 量级）"的缺点（　　）。A. 等离子体闪光法 B. 在线显微镜法 C. 散射能量法 D. 光声探测法',
    knowledgePoints: [['在线显微镜法']],
  },
  {
    id: 'E4-C6', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '6、光线从空气（n₁ = 1.0）斜入射至折射率 n₂ = 1.50 的玻璃平板表面，当反射光成为完全线偏振光（s 偏振）时，对应的布儒斯特角 θ_B 约为（　　）。',
    numericTargets: [{ label: 'theta_B_rad', expected: 0.98279 }],
  },
  {
    id: 'E4-C7', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '7、根据 GB/T 30863 激光护目镜选型规范，当实际测试光斑直径与标称直径（1 mm）不同时，需对吸收型玻璃镜片和塑料镜片分别进行直径尺度缩放，缩放指数分别为（　　）。',
    knowledgePoints: [['1.1693'], ['1.2233']],
  },
  {
    id: 'E4-C8', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '8、当激光波长处于 450 nm ~ 500 nm 蓝光波段时，依据 GB/T 7247.1-2024 进行安全分级与 MPE 评估须注意（　　）。A. 仅需考虑热危害限值 B. 仅需考虑光致角膜炎危害 C. 须同时校验视网膜光化学危害限值与热危害限值，并取更严格者 D. 该波段人眼完全不敏感',
    knowledgePoints: [['光化学危害'], ['热危害']],
  },
  {
    id: 'E4-C9', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '9、关于表面轮廓低频、中频与高频的划分，下列说法正确的有（　　）。A. 高频粗糙度对应空间周期 < 0.12 mm B. 中频波纹度主要引起大角度漫散射，不会引起自聚焦 C. 低频面形误差主要表现为球差、慧差、像散等初级像差 D. 强激光系统必须对中频 PSD 进行严格限制',
    knowledgePoints: [['0.12 mm'], ['PSD']],
  },
  {
    id: 'E4-C10', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '10、下列器件中，可用于产生或分析圆偏振光的有（　　）。A. 线偏振片 + 1/4 波片（快轴成 45°） B. 菲涅耳棱体 C. 普通平凸透镜 D. 宽带消色差半波片',
    knowledgePoints: [['圆偏振']],
  },
  {
    id: 'E4-S1', examIndex: 4, section: 'short', maxScore: 5,
    prompt: '1、简述干涉仪评价光学元件面形时 PV 值与 RMS 值的物理定义及各自优缺点（5分）。',
    knowledgePoints: [['峰谷值偏差', 'PV'], ['均方根偏差', 'RMS']],
  },
  {
    id: 'E4-S2', examIndex: 4, section: 'short', maxScore: 10,
    prompt: '2、简述利用"旋转 1/4 波片 + 固定检偏器"测量光束全 Stokes 参量 (S0, S1, S2, S3) 及偏振度 DOP 的测量原理（10分）。',
    knowledgePoints: [['旋转 1/4 波片'], ['Stokes'], ['DOP']],
  },
  {
    id: 'E4-S3', examIndex: 4, section: 'short', maxScore: 15,
    prompt: '3、简述远场光束质量评价中斯特列尔比（S_R）、桶中功率比（BQ）与衍射极限倍率（β 因子）的物理含义与适用场景（7分）；某工业光纤激光器输出波长 λ = 1070 nm，束腰直径 d₀ = 0.2 mm，远场发散全角 Θ = 12 mrad，试计算其光束参数乘积 BPP 与光束质量因子 M²（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['斯特列尔比'], ['BQ'], ['β 因子', 'β因子']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'BPP', expected: 0.6e-6 },
      { label: 'M2', expected: 1.76164 },
    ],
  },
  {
    id: 'E4-Q1', examIndex: 4, section: 'calc', maxScore: 10,
    prompt: '1、某偏振激光束经旋转波片偏振分析仪测得其 Stokes 参量为 S₀ = 10.0 mW，S₁ = 6.0 mW，S₂ = -4.0 mW，S₃ = 2.0 mW。（1）计算该激光束的偏振度 DOP（5分）；（2）若另有一线偏振器件测得 P_max = 9.8 mW、P_min = 0.02 mW，计算偏振消光比 PER（5分）。',
    numericTargets: [
      { label: 'DOP', expected: 0.74833 },
      { label: 'PER_dB', expected: 26.90196 },
    ],
  },
  {
    id: 'E4-Q2', examIndex: 4, section: 'calc', maxScore: 20,
    prompt: '2、采用透镜聚焦法结合多位置光斑测量系统测试某 1064 nm 连续工业激光器的光束质量（输出功率 P = 100 W）：（1）写出双曲线传输方程及拟合求解 d₀、Θ、M² 的方法步骤（10分）；（2）用焦距 f\' = 200 mm 的透镜聚焦，在焦平面处测得光斑直径 d_f = 0.16 mm，且已知入射透镜前光束束腰直径 d₀ = 2.0 mm，计算远场发散全角 Θ、光束质量因子 M²、瑞利长度 z_R 以及光束亮度 B（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['M²'], ['束腰'], ['发散角']],
    numericMaxScore: 10,
    numericTargets: [
      { label: 'Theta', expected: 0.8e-3 },
      { label: 'M2', expected: 1.18105 },
      { label: 'zR', expected: 2.50 },
      { label: 'B', expected: 6.33257e13 },
    ],
  },

  // ==================== 仿真卷（五） ====================
  {
    id: 'E5-F1', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '1、评定光学元件表面高频粗糙度参数时，需确定的基本要素包括：评定基准线的获取、（　　　）和（　　　）的确定。',
    knowledgePoints: [['取样长度'], ['评定长度']],
  },
  {
    id: 'E5-F2', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '2、依据 JJF 1059.1-2012 测量不确定度评定规范，由重复观测样本标准差 s/√n 评定的属于（　　　）类不确定度；工程中通常取包含因子 k = 2（对应置信水平约为（　　　））计算扩展不确定度 U。',
    knowledgePoints: [['A 类', 'A类'], ['95%']],
  },
  {
    id: 'E5-F3', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '3、法布里-珀罗（F-P）光学谐振腔的自由光谱程 Δν_FSR 与腔长 L 成（　　　）比，腔精细度 F 主要取决于腔镜的（　　　）。',
    knowledgePoints: [['反比', 'c/(2nL)', 'c / (2nL)'], ['反射率', 'R₁R₂']],
  },
  {
    id: 'E5-F4', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '4、脉冲激光的损伤阈值通常用能量密度（单位：J/cm²）或（　　　）来表征；而连续激光或线聚焦光学元件有时也用功率密度或（　　　）来表征。',
    knowledgePoints: [['峰值功率密度'], ['线功率密度']],
  },
  {
    id: 'E5-F5', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '5、依据 GB/T 15175-2012《固体激光器主要参数测量方法》，评价激光器能量/功率时间稳定性的常用指标为（　　　）不稳定度；评价远场光束质量时，除 M² 外，高能领域还常采用（　　　）作为无量纲比值指标。',
    knowledgePoints: [['半小时稳定性', '功率稳定性'], ['衍射极限倍率 β 因子', '斯特列尔比']],
  },
  {
    id: 'E5-C1', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '1、关于激光器四大特性的物理根源，下列说法正确的有（　　）。A. 受激辐射光子与入射光子具有相同的频率、相位、偏振和传播方向，决定了高相干性 B. 谐振腔的选频作用与介质增益线宽变窄决定了极高的单色性 C. 谐振腔对轴向光线的约束与多次往返放大决定了优良的方向性 D. 激光的高亮度仅源于其总功率大，与发散角大小无关',
    knowledgePoints: [['单色性'], ['相干性'], ['高亮度']],
  },
  {
    id: 'E5-C2', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '2、已知某矩形光学零件尺寸为 30 mm × 20 mm，对其表面麻点与划痕等级进行检验时，下列说法正确的有（　　）。A. 其高宽比小于 5:1，等效直径 D = (a+b)/2 = 25 mm B. 若存在严重划痕或密集堆积超过标准限额，需进行抛光返工',
    knowledgePoints: [['(a+b)/2'], ['抛光返工']],
  },
  {
    id: 'E5-C3', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '3、在测量超快脉冲宽度时，下列关于光电探测器 + 示波器组合局限性的描述，正确的有（　　）。A. 受限于电子学器件的载流子渡越时间与电缆/示波器带宽 B. 难以直接分辨皮秒（ps）及飞秒（fs）量级超短脉冲 C. 当示波器上升时间接近脉冲宽度时需进行去卷积修正',
    knowledgePoints: [['带宽限制', '难以分辨皮秒'], ['去卷积']],
  },
  {
    id: 'E5-C4', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '4、下列关于激光功率计选择的说法中，正确的有（　　）。A. 测量微瓦至毫瓦级稳定连续光常用光电型功率计 B. 测量低重频脉冲单发能量常用热释电型探头 C. 测量数千瓦至万瓦连续激光常选用流水式或光压式功率计',
    knowledgePoints: [['热释电'], ['流水式']],
  },
  {
    id: 'E5-C5', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '5、利用拉曼散射光谱分析材料成分时，下列说法正确的有（　　）。A. 散射光与入射光的频率差（拉曼频移）反映样品分子的固有振动/转动能级结构 B. 斯托克斯线频率低于入射激光频率 C. 反斯托克斯线频率高于入射激光频率',
    knowledgePoints: [['斯托克斯'], ['拉曼']],
  },
  {
    id: 'E5-C6', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '6、某理想基模高斯光束（M² = 1）波长 λ = 1064 nm，束腰半径 ω₀ = 0.5 mm，则该光束的瑞利长度 z_R 约为（　　）。',
    numericTargets: [{ label: 'zR', expected: 0.73816 }],
  },
  {
    id: 'E5-C7', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '7、为皮秒（ps）激光器选配激光防护眼镜时，依据 GB/T 30863 选型指南应注意（　　）。A. 工作模式应对应锁模超短脉冲代号 M B. 由于超短脉冲存在非线性多光子吸收等更苛刻损伤机制，其 L 等级应比同能量密度的纳秒激光高出 1 个等级',
    knowledgePoints: [['M（锁模', '锁模'], ['高出 1 个 L 等级']],
  },
  {
    id: 'E5-C8', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '8、在激光安全标准 GB/T 7247.1 中，若某可见连续激光器（650 nm）在 100 s 时间基准下的输出功率为 0.35 mW（低于该波段 Class 1 限值 0.39 mW），则该激光器应归类为（　　）。',
    knowledgePoints: [['Class 1', '1 类']],
  },
  {
    id: 'E5-C9', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '9、高能激光光束质量测量（GJB 7367）中，除单光束远场光斑特性外，针对多光束合成系统还重点关注（　　）。A. 多光束光轴平行性 B. 光束指向稳定性 C. 全孔径能量定标',
    knowledgePoints: [['光轴平行性'], ['指向稳定性']],
  },
  {
    id: 'E5-C10', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '10、下列关于分光光度计组成与应用的描述，正确的有（　　）。A. 由光源部分、分光系统、光度计部分和检测记录四部分组成 B. 可用于测量光学薄膜在紫外至近红外波段的透射比与反射比光谱 C. 分光系统通常采用光栅或棱镜单色仪',
    knowledgePoints: [['光源部分'], ['分光系统'], ['光度计部分']],
  },
  {
    id: 'E5-S1', examIndex: 5, section: 'short', maxScore: 5,
    prompt: '1、简述分光光度计测量透射比时的九种几何条件分类，并说明测量漫透射比时积分球的作用（5分）。',
    knowledgePoints: [['九种几何条件'], ['积分球']],
  },
  {
    id: 'E5-S2', examIndex: 5, section: 'short', maxScore: 10,
    prompt: '2、简述激光损伤阈值测试中三种常见在线探测方法（在线显微镜法、散射光探测法、等离子体闪光法）的基本原理及优缺点比较（10分）。',
    knowledgePoints: [['在线显微镜法'], ['散射突变', '散射'], ['等离子体闪光']],
  },
  {
    id: 'E5-S3', examIndex: 5, section: 'short', maxScore: 15,
    prompt: '3、简述近红外（1400 nm 以上）与远红外（如 10.6 μm）激光对人眼损伤部位与机制同紫外/可见光波段的主要差异（7分）；某实验室有一台连续 CO₂ 激光器（λ = 10.6 μm），输出功率 P = 50 W，光束直径 d = 6 mm，已知该波段人眼最大允许照射量 MPE = 1000 W/m²，请计算所需护目镜最小 OD 值并给出选型建议（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['角膜'], ['1400']],
    numericMaxScore: 8,
    numericTargets: [{ label: 'OD', expected: 3.24758 }],
  },
  {
    id: 'E5-Q1', examIndex: 5, section: 'calc', maxScore: 10,
    prompt: '1、某对称法布里-珀罗（F-P）光学谐振腔，腔内充空气（折射率 n = 1.0），腔长 L = 15 cm，两腔镜反射率均为 R₁ = R₂ = 0.99（忽略镜面吸收与散射损耗，c = 3.0 × 10⁸ m/s）。试计算该谐振腔的自由光谱程 Δν_FSR、精细度 F 以及纵模线宽 Δν_mode（10分）。',
    numericTargets: [
      { label: 'FSR', expected: 1.0e9 },
      { label: 'Finesse', expected: 312.585 },
      { label: 'FWHM', expected: 3.19913e6 },
    ],
  },
  {
    id: 'E5-Q2', examIndex: 5, section: 'calc', maxScore: 20,
    prompt: '2、按国标 GB/T 15175 对某 1064 nm 固体激光器进行光束质量与输出功率稳定性综合测试：（1）写出焦平面法测量远场发散全角 Θ、衍射极限倍率 β 因子以及半小时输出功率不稳定度 ΔP_s 的计算公式（10分）；（2）近场束腰直径 d₀ = 2.0 mm，焦距 f\' = 500 mm 焦平面光斑直径 d_f = 1.00 mm；半小时内 8 组输出功率为 98.5, 99.2, 100.1, 100.8, 99.6, 100.4, 99.0, 100.2 W，计算 Θ、β 因子（θ_dl = 2.44λ/d₀）、M² 因子、平均功率 P̄ 及功率不稳定度 ΔP_s（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['β = θ_real / θ_ideal', 'β 因子'], ['不稳定度']],
    numericMaxScore: 10,
    numericTargets: [
      { label: 'Theta', expected: 2.0e-3 },
      { label: 'beta', expected: 1.54074 },
      { label: 'M2', expected: 2.95254 },
      { label: 'P_mean', expected: 99.725 },
      { label: 'P_stab', expected: 0.01153 },
    ],
  },
];
