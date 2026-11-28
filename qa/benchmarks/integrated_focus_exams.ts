/**
 * 依据《激光器件及测试技术_考试重点_整合完整版.md》命制的 5 套全真仿真测试卷基准
 * 严格使用试卷原题原文做端到端测试（纯原题、不注入额外提示词）。
 */
import type { StrictExamQuestion } from './mock_exams_strict.ts';
import type { ScratchEvaluationInput } from '../../solver/src/scratch_evaluator.ts';

export interface HyperbolaTableCase {
  wavelengthM: number;
  points: Array<{ z: number; d: number }>;
  expectedZ0M: number;
  expectedD0M: number;
  expectedThetaRad: number;
  expectedM2: number;
  expectedRayleighM: number;
}

export interface IntegratedExamQuestion extends StrictExamQuestion {
  /** 表面疵病工具（对应 Tab ② 下半区计算器） */
  scratchInput?: ScratchEvaluationInput;
  /** M² 双曲线拟合工具（对应 A2 老师点名大题） */
  hyperbolaTable?: HyperbolaTableCase;
}

export const INTEGRATED_FOCUS_EXAMS: IntegratedExamQuestion[] = [
  // ==================== 仿真卷（一）：全流程、光束质量、表面疵病与脉冲防护 ====================
  {
    id: 'IF1-F1', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '1、在强激光光学元件从材料到系统的全流程检测中，加工前需使用扫描电镜（SEM）、质谱仪或拉曼光谱进行微观/元素表征，纳米级表面观察须采用（　　　）；成品面形评价时，白光干涉仪常用于测微观粗糙度 Ra/Rq，而（　　　）干涉仪常用于测试低频 PV/RMS 与中频 PSD。',
    knowledgePoints: [['AFM', '原子力显微镜'], ['Zygo']],
  },
  {
    id: 'IF1-F2', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '2、评价激光束宽常见的五种定义包括 1/e²、1/e、环围功率 86.5%/63%、高斯拟合和二阶矩；其中较为严格的 4σ 准则中，由（　　　）定光斑中心坐标，由（　　　）定光束宽度。',
    knowledgePoints: [['一阶矩'], ['二阶矩']],
  },
  {
    id: 'IF1-F3', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '3、依据表面疵病划分规定，划痕与麻点一般以长宽比（　　　）为界（大于该比值为划痕），长划痕与短划痕以（　　　）mm 为界；美军标 MIL-PRF-13830B 标注 40/20 中，前者表示划痕级数，后者表示麻点级数。',
    knowledgePoints: [['4:1', '4：1'], ['2 mm', '2mm']],
  },
  {
    id: 'IF1-F4', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '4、激光偏振检测中，一般光学器件通常测试偏振度，而针对激光或非线性晶体本身工程上采用（　　　）表征；使用旋转 1/4 波片法测偏振度时，线偏振光对应（　　　）倍频调制信号，圆偏振光对应 2 倍频信号。',
    knowledgePoints: [['消光比'], ['4 倍频', '4倍频']],
  },
  {
    id: 'IF1-F5', examIndex: 1, section: 'fill', maxScore: 4,
    prompt: '5、常见光谱与线宽分析仪器包括（　　　）色散型、常用于窄线宽测量的（　　　）干涉仪、迈克尔逊干涉仪以及拍频外差法四类。',
    knowledgePoints: [['光栅'], ['F-P', '法布里-珀罗']],
  },
  {
    id: 'IF1-C1', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '1、课堂板书名录中，下列属于激光增益介质或非线性晶体的有（　　）。A. Nd:YAG、Nd:YLF、Yb B. LBO、BBO、CLBO、KBBF C. KDP、KTP、RTP、LiNbO₃ D. 普通钠钙窗户玻璃',
    knowledgePoints: [['Nd:YAG'], ['LBO'], ['KDP']],
  },
  {
    id: 'IF1-C2', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '2、按照光束质量“近场—远场—传输特性”三分法，下列说法正确的有（　　）。A. 近场主要关注均匀性、分布与对称性（可用 CCD、光束质量分析仪、靶斑仪） B. 远场主要关注 M²、β 因子与远场发散角 C. 传输特性重点评估桶中功率 PIB、斯特列尔比 S_R 与远场指向稳定性 D. 强激光非稳腔只用单一 M² 因子即可全面评价',
    knowledgePoints: [['均匀性'], ['PIB', '桶中功率'], ['斯特列尔比']],
  },
  {
    id: 'IF1-C3', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '3、针对不同响应时间与量程的激光功率/能量计选型逻辑，正确的有（　　）。A. 光电型适用于 nW~mW 级小功率（响应 ns 级） B. 热释电型适用于脉冲测量（响应 μs 级） C. 体吸收型、流水式响应在秒级，捕捉不到 1 Hz 单发短脉冲 D. 光压式响应约毫秒级',
    knowledgePoints: [['光电型'], ['热释电'], ['流水式']],
  },
  {
    id: 'IF1-C4', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '4、关于激光脉冲时域与频域测量设备的使用分工，正确的有（　　）。A. 示波器须配 50 Ω 阻抗匹配观察单个脉冲波形 B. 频谱仪用于观察锁模底座细节、相位噪声与频率 C. 纳秒脉冲用光电探测器，皮秒用自相关仪，飞秒用 FROG 或 SPIDER D. 普通热电堆可直接测飞秒脉宽',
    knowledgePoints: [['50 Ω'], ['频谱仪'], ['FROG']],
  },
  {
    id: 'IF1-C5', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '5、关于 Stokes 偏振参量 (S₀, S₁, S₂, S₃) 与偏振度 DOP，下列说法正确的有（　　）。A. S₀ 为总光强，S₁, S₂, S₃ 分别表征不同偏振分量光强差值 B. 部分偏振光满足 S₀² > S₁² + S₂² + S₃² C. DOP = √(S₁² + S₂² + S₃²)/S₀ D. 2 分量 Jones 矩阵可描述非偏振光',
    knowledgePoints: [['Stokes'], ['S₀']],
  },
  {
    id: 'IF1-C6', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '6、测得某 λ = 1064 nm 激光器束腰半径 ω₀ = 0.4 mm、远场半角发散角 θ = 2.0 mrad（半角），则其光束参数乘积 BPP 与光束质量因子 M² 分别约为（　　）。',
    numericTargets: [
      { label: 'BPP_m_rad', expected: 8.0e-7 },
      { label: 'M2', expected: 2.36210 },
    ],
  },
  {
    id: 'IF1-C7', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '7、计算激光损伤阈值（LIDT）时的有效光斑面积 A_eff，平顶光束采用 A_eff = 1/4 π d₁₀₀²，而高斯光束采用（　　）。A. 1/8 π d₈₆.₅² B. 1/4 π d₈₆.₅² C. 1/2 π d₈₆.₅² D. π d₈₆.₅²',
    knowledgePoints: [['d86.5', 'd_{86.5}'], ['8']],
  },
  {
    id: 'IF1-C8', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '8、依据 GB/T 7247.1 激光产品安全分类，下列判据正确的有（　　）。A. Class 2 仅限可见光（≤ 1 mW），依赖人眼 0.25 s 厌恶眨眼反射保护 B. Class 3R 上限不超过 5 mW C. Class 3B（≤ 500 mW）直视和镜反极危险 D. Class 4 漫反射亦可伤眼并存在火灾风险',
    knowledgePoints: [['Class 2', '2类'], ['Class 4', '4类']],
  },
  {
    id: 'IF1-C9', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '9、将光学元件表面波面按空间频率分为低、中、高三段，对应划分与评价指标正确的有（　　）。A. 低频（> 33 mm）：PV、RMS B. 中频（0.12 ~ 33 mm）：功率谱密度 PSD C. 高频（< 0.12 mm）：粗糙度 Ra、Rq D. 中频波纹度不引起自聚焦',
    knowledgePoints: [['PV'], ['PSD'], ['Ra']],
  },
  {
    id: 'IF1-C10', examIndex: 1, section: 'choice', maxScore: 2,
    prompt: '10、在光学元件表面疵病滤波成像检测中，下列说法正确的有（　　）。A. 高通滤波成像呈暗背景亮缺陷 B. 低通滤波成像呈亮背景暗缺陷 C. 表面疵病的根本危害来源于光的散射特性 D. 疵病与局部热变形毫无关联',
    knowledgePoints: [['散射'], ['暗背景亮缺陷', '高通']],
  },
  {
    id: 'IF1-S1', examIndex: 1, section: 'short', maxScore: 5,
    prompt: '1、简述强激光光学系统“材料表征 → 元件检测 → 系统集成与参数测试”全流程各阶段对应的主流检测仪器逻辑（5分）。',
    knowledgePoints: [['SEM'], ['Zygo'], ['分光光度计']],
  },
  {
    id: 'IF1-S2', examIndex: 1, section: 'short', maxScore: 10,
    prompt: '2、简述光束质量评价“近场、远场、传输特性”三分法各自包含的核心评价指标与主要测试设备，并说明为何强激光及非稳腔不宜只用 M² 评价（10分）。',
    knowledgePoints: [['近场'], ['远场'], ['PIB', '桶中功率'], ['M²']],
  },
  {
    id: 'IF1-S3', examIndex: 1, section: 'short', maxScore: 15,
    prompt: '3、简述可见光与近红外（400 ~ 1400 nm）激光对人眼的损伤部位及热危害、光化学与热声瞬变三大危害机理（7分）；某 532 nm 纳秒调 Q 脉冲激光器，单脉冲能量 E = 25 mJ、脉冲宽度 τ = 5 ns、光束直径 d = 2.5 mm，已知该条件下单脉冲最大允许照射量 MPE = 5 × 10⁻⁷ J/cm²，求峰值功率 P_pk、所需护目镜最小 OD 值并指出工作模式代号（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['视网膜'], ['热危害', '光化学']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'P_pk', expected: 5.0e6 },
      { label: 'OD', expected: 6.0080 },
    ],
  },
  {
    id: 'IF1-Q1', examIndex: 1, section: 'calc', maxScore: 10,
    prompt: '1、某 λ = 1064 nm 激光器输出连续功率 P = 120 W，近场束腰直径 d₀ = 2.0 mm，使用焦距 f\' = 1.0 m 的标准透镜聚焦并在焦平面测得全角焦斑直径 d_f = 1.60 mm。试计算远场全角发散角 Θ、光束质量因子 M²、传输因子 K 以及光束亮度 B（10分）。',
    numericTargets: [
      { label: 'Theta', expected: 1.6e-3 },
      { label: 'M2', expected: 2.36210 },
      { label: 'K', expected: 0.42335 },
      { label: 'B', expected: 1.89977e13 },
    ],
  },
  {
    id: 'IF1-Q2', examIndex: 1, section: 'calc', maxScore: 20,
    prompt: '2、对某矩形强激光光学窗口零件（25 mm × 10 mm，表面质量要求 60/40）进行麻点与划痕等级检验：（1）写出矩形零件等效圆直径 D 规则及划痕长度限值条件（10分）；（2）实测存在 1 个直径 0.15 mm 麻点及两条长划痕（1 条长 2.5 mm 级数 40；1 条长 3.0 mm 级数 30），计算等效直径 D、最大容许划痕总长限值并判定是否返工（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['(a+b)/2'], ['D/4']],
    numericMaxScore: 10,
    scratchInput: {
      shape: 'rectangle',
      widthMm: 25,
      heightMm: 10,
      specPitsGrade: 60,
      specScratchGrade: 40,
      pits: [{ count: 1, diameterMm: 0.15 }],
      scratches: [
        { count: 1, lengthMm: 2.5, grade: 40 },
        { count: 1, lengthMm: 3.0, grade: 30 },
      ],
    },
    numericTargets: [
      { label: 'D_eq_mm', expected: 17.5 },
      { label: 'L_max_mm', expected: 4.375 },
    ],
  },

  // ==================== 仿真卷（二）：GB/T 15175、双曲线拟合、刀口法与时域 ====================
  {
    id: 'IF2-F1', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '1、若实验室只有连续功率计而需估算高重频脉冲的单脉冲能量，可采用公式 E =（　　　）；当测量 1 Hz 极低重频脉冲激光时，不可用响应时间为秒级的（　　　）或体吸收型功率计捕捉瞬态脉冲波形。',
    knowledgePoints: [['P / f', 'P/f', 'P_avg / f'], ['流水式']],
  },
  {
    id: 'IF2-F2', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '2、依据激光安全护目镜 GB 30863 工作模式代号分类，D 表示连续（> 0.25 s），（　　　）表示调 Q 巨脉冲（1 ns ~ 1 μs），（　　　）表示锁模超短脉冲（< 1 ns）。',
    knowledgePoints: [['R'], ['M']],
  },
  {
    id: 'IF2-F3', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '3、依据国标 GB/T 15175 的移动刀口法测量激光光束直径时，取透射功率曲线上升至总功率（　　　）% 与（　　　）% 两位置间距的 2 倍作为光束直径（远红外波段尤为常用）。',
    knowledgePoints: [['16%'], ['84%']],
  },
  {
    id: 'IF2-F4', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '4、衡量激光光束远场指向稳定性的计算方法是将光斑平均偏移量除以（　　　）；而用贝塞尔公式计算输出功率样本标准差时，分母应取（　　　），须警惕极差法 S_p 与 RMS 口径差异。',
    knowledgePoints: [['焦距'], ['N-1', 'n - 1', 'n-1']],
  },
  {
    id: 'IF2-F5', examIndex: 2, section: 'fill', maxScore: 4,
    prompt: '5、偏振消光比对数形式定义为 E = 10 lg(P_max/P_min)（dB）；1064 nm 基频激光经过 LBO 或 BBO 非线性晶体可实现（　　　）nm 二倍频绿光与（　　　）nm 三倍频紫外光输出。',
    knowledgePoints: [['532'], ['355']],
  },
  {
    id: 'IF2-C1', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '1、针对超高功率强激光与弱光光束轮廓测量仪器选型，正确的有（　　）。A. 空心探针法不加衰减可耐受高功率密度激光并扫描形貌 B. CCD 直接成像前须加设多组衰减片 C. 四象限仪可监测光斑位置坐标 D. 非制冷 CCD 可直测十千瓦激光',
    knowledgePoints: [['空心探针'], ['CCD']],
  },
  {
    id: 'IF2-C2', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '2、使用变孔径光阑法（套孔法）按 1/e² 定义标定高斯光束直径时，通常须调节孔径使能量透过率控制为（　　）。A. 50.0% B. 63.2% C. 86.5% D. 99.0%',
    knowledgePoints: [['86.5%']],
  },
  {
    id: 'IF2-C3', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '3、为在腔外由 CCD 测得变换后光斑反推激光谐振腔内真实束腰，可借助（　　）。A. 薄透镜成像物像公式 1/u + 1/v = 1/f B. 传输光学元件参数推算 C. 直接把外部光斑当作腔内束腰 D. ABCD 光线传输矩阵',
    knowledgePoints: [['1/u + 1/v', '薄透镜']],
  },
  {
    id: 'IF2-C4', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '4、关于激光器电光转换效率与激发阈值的说法，正确的有（　　）。A. 灯泵固体激光器电光效率约 10%，半导体泵浦约 30% B. 阈值对应刚出光时电储能 1/2 CU² C. 电光效率为输出光功率与输入电功率之比 D. 半导体泵浦效率低于灯泵',
    knowledgePoints: [['电光', '效率'], ['10%'], ['30%']],
  },
  {
    id: 'IF2-C5', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '5、关于激光安全测量规范与器件使用注意事项，正确的有（　　）。A. 测波长、功率、重频前均须按损伤阈值衰减 B. 前置毛玻璃吸收过强时易受脉冲轰击炸裂 C. 磁光隔离器可隔离放大器自激振荡 D. 测试设备无须先看损伤阈值',
    knowledgePoints: [['衰减'], ['磁光隔离']],
  },
  {
    id: 'IF2-C6', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '6、某重复脉冲激光器平均功率 P = 20 W，重复频率 f_rep = 500 Hz，脉冲宽度 τ = 20 ns，则单脉冲能量 E 与峰值功率 P_peak 分别为（　　）。',
    numericTargets: [
      { label: 'E_J', expected: 0.04 },
      { label: 'P_peak_W', expected: 2.0e6 },
    ],
  },
  {
    id: 'IF2-C7', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '7、采购激光偏振器件或波片时，必须明确说明区分的关键参数有（　　）。A. 45° 入射角 vs 布儒斯特角安装 B. 工作波长与镀膜反射/透射类型 C. 无需区分波片相位延迟量 D. 偏振器件型式',
    knowledgePoints: [['45°'], ['布儒斯特']],
  },
  {
    id: 'IF2-C8', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '8、依据偏振消光比七种测试方法对比，不适用于空气隙偏振棱镜与布鲁斯特型偏振器的方法包括（　　）。A. II 型测试法 B. 高消光比测试法 C. 双调制法 D. 正交偏光法',
    knowledgePoints: [['消光比'], ['布鲁斯特']],
  },
  {
    id: 'IF2-C9', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '9、采用间接分光取样测量高能激光能量时，取样比哪怕极微小的相对漂移（如 1/1000 取样比偏移）可能引发（　　）。A. 巨大甚至 100% 量级的能量校准系统误差 B. 须通过高精度标定消除 C. 无任何误差影响 D. 仅影响光斑圆度',
    knowledgePoints: [['1/1000', '取样比'], ['误差']],
  },
  {
    id: 'IF2-C10', examIndex: 2, section: 'choice', maxScore: 2,
    prompt: '10、关于本课程几个易混参数个数口径，正确的有（　　）。A. GB/T 15175 视频梳理 14 个核心参数 B. 讲义列 19 项参数 C. 系统测试串讲口述 24 个参数 D. 口径来源不同不可随意互代',
    knowledgePoints: [['14'], ['19'], ['24']],
  },
  {
    id: 'IF2-S1', examIndex: 2, section: 'short', maxScore: 5,
    prompt: '1、简述高反射比/高透射比测量为何需用标准板或双光路监视，并指出验收功率不稳定度时极差法与 RMS 指标可能造成的判定陷阱（5分）。',
    knowledgePoints: [['标定误差', '光源'], ['RMS']],
  },
  {
    id: 'IF2-S2', examIndex: 2, section: 'short', maxScore: 10,
    prompt: '2、简述超短脉冲时域测量仪器分级选型（示波器 50 Ω、自相关仪、FROG、SPIDER），并列出强度自相关仪真实光路必须绘制的关键光学元件（10分）。',
    knowledgePoints: [['50 Ω'], ['自相关'], ['FROG']],
  },
  {
    id: 'IF2-S3', examIndex: 2, section: 'short', maxScore: 15,
    prompt: '3、简述激光伤害中眼损伤统计特性（70% 眼伤害、90% 可见近红外视网膜烧伤）以及 MPE、NHZ、LTCA 三者概念联系（7分）；某 1064 nm 脉冲激光器单脉冲能量 E = 15 mJ，重频 f_rep = 20 Hz，光束直径 d = 4 mm，已知该条件下平均功率最大允许照射量 MPE = 5 mW/cm²，求平均功率密度及所需护目镜最小 OD 值（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['视网膜'], ['MPE']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'OD', expected: 2.67894 },
    ],
  },
  {
    id: 'IF2-Q1', examIndex: 2, section: 'calc', maxScore: 10,
    prompt: '1、用移动刀口法测量某连续激光光束直径：84% 位置 x₂ = 4.40 mm，16% 位置 x₁ = 3.20 mm；总功率 P = 80 W；随后经 f\' = 1000 mm 透镜测得焦面质心平均偏移量 Δx = 45 μm。试计算光斑直径 d、功率密度 E 以及远场指向稳定性 θ_drift（10分）。',
    numericTargets: [
      { label: 'd', expected: 2.4e-3 },
      { label: 'E', expected: 1.768388e7 },
      { label: 'pointing', expected: 4.5e-5 },
    ],
  },
  {
    id: 'IF2-Q2', examIndex: 2, section: 'calc', maxScore: 20,
    prompt: '2、采用沿轴多位置聚焦双曲线最小二乘法测定一台 λ = 1064 nm 固体激光器的光束质量参数：（1）写出双曲线拟合方程 d²(z) = A + Bz + Cz² 与 z₀、d₀、Θ 及 M² 的反演公式（10分）；（2）测得 9 组位置与光斑直径：z = -0.20, -0.15, -0.10, -0.05, 0.00, 0.05, 0.10, 0.15, 0.20 m；对应 d = 0.9238, 0.8740, 0.8358, 0.8108, 0.8003, 0.8048, 0.8241, 0.8572, 0.9026 mm，拟合计算束腰位置 z₀、束腰直径 d₀、全角发散角 Θ、光束质量因子 M² 及瑞利长度 z_R（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['双曲线', 'M²'], ['d₀', 'M2']],
    numericMaxScore: 10,
    hyperbolaTable: {
      wavelengthM: 1064e-9,
      points: [
        { z: -0.20, d: 0.9238e-3 },
        { z: -0.15, d: 0.8740e-3 },
        { z: -0.10, d: 0.8358e-3 },
        { z: -0.05, d: 0.8108e-3 },
        { z: 0.00, d: 0.8003e-3 },
        { z: 0.05, d: 0.8048e-3 },
        { z: 0.10, d: 0.8241e-3 },
        { z: 0.15, d: 0.8572e-3 },
        { z: 0.20, d: 0.9026e-3 },
      ],
      expectedZ0M: 0.01001,
      expectedD0M: 0.000800,
      expectedThetaRad: 0.002200,
      expectedM2: 1.29907,
      expectedRayleighM: 0.36365,
    },
    numericTargets: [
      { label: 'z0_m', expected: 0.01001 },
      { label: 'd0_m', expected: 0.000800 },
      { label: 'Theta_rad', expected: 0.002200 },
      { label: 'M2', expected: 1.29907 },
      { label: 'zR_m', expected: 0.36365 },
    ],
  },

  // ==================== 仿真卷（三）：激光损伤阈值、多次反射法与 F-P 精细度 ====================
  {
    id: 'IF3-F1', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '1、脉冲或连续激光损伤阈值常用三种物理量表征：能量密度（J/cm²）、（　　　）（W/cm²）以及用于线聚焦的（　　　）（W/cm）。',
    knowledgePoints: [['峰值功率密度'], ['线功率密度']],
  },
  {
    id: 'IF3-F2', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '2、依据 GB/T 16601 开展 1-on-1 激光损伤阈值实验时，每个能量台阶至少须辐照（　　　）个新测试点，且相邻测试点间距应大于（　　　）倍光斑直径 d_T，避免热/损伤互扰。',
    knowledgePoints: [['10'], ['3 倍', '3倍', '3 d']],
  },
  {
    id: 'IF3-F3', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '3、光学薄膜反射比测量精度对比：单次反射法典型精度约 2.0%，（　　　）法约 1.0%，而超高反射率测量（R > 99.99%）必须采用（　　　）法，精度优于 10⁻⁴。',
    knowledgePoints: [['V-W', '二次反射'], ['CRDS', '光腔衰荡']],
  },
  {
    id: 'IF3-F4', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '4、使用积分球测量光学元件透射比与漫散射损耗时，球内壁为漫反射涂层，直射光或镜面反射光须利用（　　　）吸收清除，测量过程需记录空测背景与放入样品后的（　　　）信号再修正计算散射损耗。',
    knowledgePoints: [['光阱'], ['散射']],
  },
  {
    id: 'IF3-F5', examIndex: 3, section: 'fill', maxScore: 4,
    prompt: '5、高反射比双光路监视中分光比变化（如 1/10 与 9/10）需乘系数（　　　）修正；光学透镜两表面中心偏差常用（　　　）反射像法检验。',
    knowledgePoints: [['9'], ['自准直']],
  },
  {
    id: 'IF3-C1', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '1、关于在线激光损伤探测方法的比较，正确的有（　　）。A. 光热偏折/热透镜可灵敏探测损伤前热畸变效应 B. 瞬态压力感知一般仅适于高真空 C. 在线显微镜法表面可靠性最高但费用较高 D. 散射突变与等离子体闪光适于在线自动化触发',
    knowledgePoints: [['散射'], ['等离子体'], ['在线显微镜']],
  },
  {
    id: 'IF3-C2', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '2、1-on-1 激光损伤阈值实验结束后，用于样品表面微损伤离线复核的仪器包括（　　）。A. Nomarski 微分干涉显微镜 B. 显微成像比较仪 C. 流水式功率计 D. 普通肉眼目测',
    knowledgePoints: [['Nomarski']],
  },
  {
    id: 'IF3-C3', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '3、开展激光损伤测试光路搭建时，抑制前后表面平行干涉并满足均匀聚焦约束的方法有（　　）。A. 样品采用微楔角或倾斜入射 B. 聚焦镜最小通光孔径至少 3 倍于光斑直径 C. 有效 f 数大于等于 50 D. 允许脉冲能量随机波动 50%',
    knowledgePoints: [['楔角', '损伤阈值'], ['3 倍', '3倍']],
  },
  {
    id: 'IF3-C4', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '4、与传统二次反射法相比，光腔衰荡法（CRDS）不受光源功率涨落影响的原因在于（　　）。A. 通过拟合脉冲指数衰荡时间常数 τ 提取损耗 B. 衰荡时间与入射脉冲初始强度的绝对幅值无关 C. 依赖白炽灯对比亮度 D. 单镜损耗由 L/(c·τ) 确定',
    knowledgePoints: [['衰荡时间'], ['CRDS']],
  },
  {
    id: 'IF3-C5', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '5、采用多次反射法测量高反射率 R = (I₂/I₁)^(1/(2n)) 时，下列说法正确的有（　　）。A. 样品上经历 2n 次反射，通过开 2n 次方反推单次反射比 B. n = 1 即对应典型 V-W 二次反射法 C. 反射次数增多时需关注累积准直与漂移误差 D. 无需考虑衰减因子',
    knowledgePoints: [['V-W', '二次反射'], ['2n', '开方']],
  },
  {
    id: 'IF3-C6', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '6、用高斯光束开展 1-on-1 激光损伤阈值实验时，测得含 86.5% 能量光斑直径 d86.5 = 2.0 mm，则该光束的损伤测试有效面积 A_eff 约为（　　）。',
    numericTargets: [
      { label: 'A_eff_m2', expected: 1.57080e-6 },
    ],
  },
  {
    id: 'IF3-C7', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '7、关于 F-P 谐振腔精细度 F = FSR / FWHM 与腔镜反射率的关系，正确的有（　　）。A. 精细度由透射谱自由光谱区 FSR 与半峰全宽 FWHM 比值决定 B. 对称无损腔 F = π√R / (1 - R) C. 三镜组合法可反算高反镜反射率 R₁, R₂ D. 损耗比较法写作 R = (1 - L)⁴',
    knowledgePoints: [['FSR'], ['FWHM']],
  },
  {
    id: 'IF3-C8', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '8、在光学元件环境可靠性与几何检验中，正确的有（　　）。A. 膜层强度测试采用标准摩擦头按规定次数往返摩擦不损即合格 B. 分辨率测试利用平行光管配分辨率板读取最小可分辨线对 C. 中心偏差常用自准直反射像法观测重合偏差 D. 膜层不需做摩擦检验',
    knowledgePoints: [['平行光管', '中心偏差'], ['反射像']],
  },
  {
    id: 'IF3-C9', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '9、依据 1-on-1 激光损伤阈值测试规范，激光脉冲间最大功率密度起伏必须控制在（　　）。A. < 20% B. < 50% C. < 80% D. 无要求',
    knowledgePoints: [['20%']],
  },
  {
    id: 'IF3-C10', examIndex: 3, section: 'choice', maxScore: 2,
    prompt: '10、强激光大型光学元件加工主工艺流序与制约瓶颈是（　　）。A. 切割 → 研磨 → 抛光 → 氢氟酸（HF）钝化 B. 磁流变抛光与离子束清洗 C. 亚表面缺陷是制约元件抗损伤阈值的核心瓶颈 D. 不经过抛光可直接达到高损伤阈值',
    knowledgePoints: [['钝化', '抛光'], ['亚表面']],
  },
  {
    id: 'IF3-S1', examIndex: 3, section: 'short', maxScore: 5,
    prompt: '1、简述 1-on-1 与 S-on-1 激光损伤阈值测试在辐照方式上的本质区别，并说明军用标准 GJB 1487-92 如何定义激光损伤阈值（5分）。',
    knowledgePoints: [['1-on-1'], ['S-on-1'], ['中值', '最大不损伤']],
  },
  {
    id: 'IF3-S2', examIndex: 3, section: 'short', maxScore: 10,
    prompt: '2、简述 GJB 1487-92 图 15 激光损伤测试光路的八大核心组件，并比较在线显微镜法、散射突变探测法、等离子体闪光法、光热偏折与瞬态压力感知的特点（10分）。',
    knowledgePoints: [['在线显微镜法'], ['散射'], ['等离子体']],
  },
  {
    id: 'IF3-S3', examIndex: 3, section: 'short', maxScore: 15,
    prompt: '3、简述激光损伤阈值计算中为何高斯光束有效面积取 π·d86.5²/8 而非平顶光斑 π·d²/4（7分）；某高斯光束 d86.5 = 1.6 mm，晶体表面损伤阈值能量密度 H_th = 5.0 J/cm²，重复频率 f_rep = 100 Hz，求恰好达到阈值所需的单脉冲能量 E_p 与平均功率 P_avg（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['d86.5', '1/8', 'π·d_86.5² / 8'], ['高斯']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'Ep', expected: 0.0502655 },
      { label: 'P_avg', expected: 5.02655 },
    ],
  },
  {
    id: 'IF3-Q1', examIndex: 3, section: 'calc', maxScore: 10,
    prompt: '1、采用 V-W 双反射法测量高反镜反射率：初始入射功率 I₀ = 400 mW，经透射保留因子 F = 0.75 的分束衰减组件后进入测试段，在待测高反镜上经历两次对称反射后测得功率 I₂ = 276.48 mW。计算进入样品前入射功率 I₁、单片表面反射率 R 以及忽略损耗时透射率 T（10分）。',
    numericTargets: [
      { label: 'I1', expected: 0.30 },
      { label: 'R', expected: 0.96 },
      { label: 'T', expected: 0.04 },
    ],
  },
  {
    id: 'IF3-Q2', examIndex: 3, section: 'calc', maxScore: 20,
    prompt: '2、按 1-on-1 国标流程对某增透膜开展激光损伤阈值实验（1064 nm，10 ns）：（1）写出线性最小二乘外推公式与步骤（10分）；（2）下表为实测 8 组数据 (H_i, p_i%)：18.0→0%, 20.0→10%, 22.0→20%, 24.0→40%, 26.0→60%, 28.0→80%, 30.0→90%, 32.0→100%，拟合计算拟合优度 R² 与零损伤概率阈值 H_th（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['最小二乘'], ['H_th']],
    numericMaxScore: 10,
    lidtTable: {
      points: [
        { fluence: 18.0, probability: 0 },
        { fluence: 20.0, probability: 10 },
        { fluence: 22.0, probability: 20 },
        { fluence: 24.0, probability: 40 },
        { fluence: 26.0, probability: 60 },
        { fluence: 28.0, probability: 80 },
        { fluence: 30.0, probability: 90 },
        { fluence: 32.0, probability: 100 },
      ],
      expectedThreshold: 18.5385,
      expectedR2: 0.9862,
    },
  },

  // ==================== 仿真卷（四）：残余应力双折射、面形三频段与高能远场质量 ====================
  {
    id: 'IF4-F1', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '1、光学玻璃退火过程中，因内外层降温速率差异形成（　　　）应力，因炉内空间温度分布不均形成（　　　）应力；二者导致应力双折射及光学均匀性下降。',
    knowledgePoints: [['中部'], ['边缘']],
  },
  {
    id: 'IF4-F2', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '2、强激光光学表面波面按空间周期划分三频段：低频（> 33 mm）用 PV 和 RMS 评价，中频（0.12 ~ 33 mm）用（　　　）评价，高频（< 0.12 mm）用（　　　）评价。',
    knowledgePoints: [['PSD', '功率谱密度'], ['粗糙度']],
  },
  {
    id: 'IF4-F3', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '3、表面粗糙度评定基准中（　　　）具有唯一性；接触式 PGI 轮廓仪基于（　　　）法（±1 级衍射干涉）测触针位移，非接触式采用白光干涉相干扫描。',
    knowledgePoints: [['中线制'], ['相位式光栅干涉', '光栅干涉']],
  },
  {
    id: 'IF4-F4', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '4、光学干涉波面常用圆域正交（　　　）多项式进行像差拟合，而柱面或方形区域采用 Legendre 多项式；高频微观粗糙度最常用幅度参数是 Ra 与（　　　）。',
    knowledgePoints: [['Zernike'], ['Rq']],
  },
  {
    id: 'IF4-F5', examIndex: 4, section: 'fill', maxScore: 4,
    prompt: '5、远场光束质量评价中，衍射极限倍率因子定义为 β = θ_real / θ_id，而桶中功率比定义为 BQ =（　　　）。',
    knowledgePoints: [['P_ideal', '√(P_ideal/P_real)']],
  },
  {
    id: 'IF4-C1', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '1、测量光学玻璃内部残余应力双折射常用的四大经典方法包括（　　）。A. 干涉色法 B. 四分之一波片法（Senarmont 法） C. 半影检偏器法 D. 补偿式玻璃应力法',
    knowledgePoints: [['干涉色法'], ['四分之一波片法'], ['半影检偏器']],
  },
  {
    id: 'IF4-C2', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '2、关于干涉色法测量应力双折射局限性的描述，正确的有（　　）。A. 约 300 nm 以上才明显显色 B. 分辨精度约 100 nm C. 仅作定性或半定量估计 D. 超过 800~900 nm 难辨干涉级次',
    knowledgePoints: [['300 nm'], ['800']],
  },
  {
    id: 'IF4-C3', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '3、核定光学玻璃中部应力双折射等级（D0~D3）时，正确的判定原则有（　　）。A. 必须按单位厚度光程差 δ/l（nm/cm）评定 B. 不可直接用总光程差 δ 比较 C. D0/D1/D2/D3 上限依次为 3/5/10/20 nm/cm D. 玻璃越厚应力等级一定越高',
    knowledgePoints: [['D0'], ['δ/l', '单位厚度']],
  },
  {
    id: 'IF4-C4', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '4、对比 1/4 波片法与半影检偏器法测双折射的精度，正确的有（　　）。A. 人眼判别消光转角约 1° 误差对应约 ±3 nm 光程差 B. 巴比涅补偿器精度可达 λ/20 C. 半影检偏器法可使人眼灵敏度提高 15 倍以上 D. 干涉色法精度高于 1/4 波片法',
    knowledgePoints: [['半影检偏器'], ['±3 nm', '15 倍']],
  },
  {
    id: 'IF4-C5', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '5、关于强激光中频功率谱密度（PSD）评价准则，正确的有（　　）。A. 元件一维 PSD 曲线位于标准线下方则合格 B. 美国 NIF 标准限定 PSD(ν) ≤ 1.05 ν^(-1.55) C. 通常抽取 20 条采样线做平均 D. 中频波纹度会加剧小尺度自聚焦',
    knowledgePoints: [['PSD'], ['自聚焦']],
  },
  {
    id: 'IF4-C6', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '6、一块厚度 l = 3.0 cm 的光学玻璃，应力光学常数 B = 0.050 nm·cm/kg，测得单向机械应力 P = 160 kg/cm²，则总光程差 δ 及单位行程光程差 δ/l 分别为（　　）。',
    numericTargets: [
      { label: 'delta_nm', expected: 24e-9 },
      { label: 'delta_per_cm', expected: 8.0e-7 },
    ],
  },
  {
    id: 'IF4-C7', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '7、关于光学元件表面低频宏观起伏误差与 Zygo 干涉仪评价，正确的有（　　）。A. 低频宏观起伏会引起波前畸变并恶化光束质量 B. 干涉仪输出 PV 与 RMS 评价低频面形 C. 可用 PV_m、PV_20、PV_q、PV_r 抑制孤立坏点 D. 低频误差对光束波前毫无影响',
    knowledgePoints: [['PV'], ['RMS'], ['波前畸变']],
  },
  {
    id: 'IF4-C8', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '8、使用触针式或光学干涉仪测量表面粗糙度时，正确的规定有（　　）。A. 取样长度内至少含 5 个以上轮廓峰谷 B. 非接触白光干涉在零光程差位置出现光强峰值 C. 最常用幅度参数为 Ra 与 Rq D. 取样长度只需 1 个峰即可',
    knowledgePoints: [['Ra'], ['Rq'], ['白光干涉']],
  },
  {
    id: 'IF4-C9', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '9、在光学表面疵病检测六大方法中，正确的有（　　）。A. 掠射法斜入射可提高缺陷散射对比度 B. 机器视觉具非接触、实时、灵活、精确优势 C. 目视法效率低、主观性强 D. 频谱分析法不受深层构造干扰',
    knowledgePoints: [['掠射法'], ['机器视觉']],
  },
  {
    id: 'IF4-C10', examIndex: 4, section: 'choice', maxScore: 2,
    prompt: '10、远场斯特列尔比 S_R（≤ 1）常用于评价（　　）。A. 自适应光学波前校正与远场能量集中度 B. Maréchal 准衍射极限判据要求 S_R ≥ 0.8 C. 仅用来测试电源功率因数 D. 属于光束传输/远场重点指标',
    knowledgePoints: [['斯特列尔比'], ['自适应光学', '0.8']],
  },
  {
    id: 'IF4-S1', examIndex: 4, section: 'short', maxScore: 5,
    prompt: '1、简述光学玻璃退火时“中部应力”与“边缘应力”的物理成因，并说明工程判级时为何须按单位厚度光程差 δ/l 而非总光程差比较（5分）。',
    knowledgePoints: [['中部'], ['边缘'], ['δ/l', '单位厚度']],
  },
  {
    id: 'IF4-S2', examIndex: 4, section: 'short', maxScore: 10,
    prompt: '2、简述强激光光学元件低频、中频、高频三频段面形误差的空间周期界限、对应评价参数（含 NIF PSD、Ra/Rq、Zernike）以及中频波纹度的物理危害（10分）。',
    knowledgePoints: [['PV', 'RMS'], ['PSD'], ['自聚焦'], ['Ra']],
  },
  {
    id: 'IF4-S3', examIndex: 4, section: 'short', maxScore: 15,
    prompt: '3、简述高消光比测试法、磁光双调制法与旋转 1/4 波片法（线偏 4 倍频、圆偏 2 倍频）的核心原理（7分）；用 Senarmont 四分之一波片法（λ = 540 nm）测得厚度 d = 2 cm 玻璃样品消光角 γ = 2°（0.034907 rad），求光程差 δ 及单位长度光程差（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['旋转 1/4 波片', '1/4波片'], ['消光比']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'delta_nm', expected: 6.0e-9 },
      { label: 'delta_per_cm', expected: 3.0e-7 },
    ],
  },
  {
    id: 'IF4-Q1', examIndex: 4, section: 'calc', maxScore: 10,
    prompt: '1、某矩形光学玻璃尺寸为 40 mm × 20 mm，图纸表面质量要求 60/40，实测存在 1 个直径 0.50 mm 麻点以及两条长划痕（1 条长 4.0 mm 级数 40、1 条长 4.5 mm 级数 30），计算等效圆直径 D、最大容许划痕总长限值并判定合格与否（10分）。',
    scratchInput: {
      shape: 'rectangle',
      widthMm: 40,
      heightMm: 20,
      specPitsGrade: 60,
      specScratchGrade: 40,
      pits: [{ count: 1, diameterMm: 0.50 }],
      scratches: [
        { count: 1, lengthMm: 4.0, grade: 40 },
        { count: 1, lengthMm: 4.5, grade: 30 },
      ],
    },
    numericTargets: [
      { label: 'D_eq_mm', expected: 30.0 },
      { label: 'L_max_mm', expected: 7.5 },
    ],
  },
  {
    id: 'IF4-Q2', examIndex: 4, section: 'calc', maxScore: 20,
    prompt: '2、某 λ = 1064 nm 激光发射系统近场束腰直径 d₀ = 50 mm，经焦距 f\' = 2.0 m 望远系统聚焦后在焦平面测得实际光斑直径 d_f = 0.25 mm；半小时抽检测得 10 组输出功率：198.2, 200.4, 199.1, 201.0, 199.5, 200.2, 198.8, 200.6, 199.4, 200.8 W。已知理想衍射角 θ_dl = 2.44λ/d₀，计算远场全角发散角 Θ、衍射极限倍率 β 因子、M² 因子，以及输出功率平均值 P̄、样本标准差 s 与极差不稳定度 ΔP_s（20分）。',
    numericTargets: [
      { label: 'Theta', expected: 1.25e-4 },
      { label: 'beta', expected: 2.40740 },
      { label: 'M2', expected: 4.61349 },
      { label: 'P_mean', expected: 199.80 },
      { label: 'std', expected: 0.93690 },
      { label: 'stab', expected: 0.007007 },
    ],
  },

  // ==================== 仿真卷（五）：功率能量计校准、CRDS 与激光雷达应用 ====================
  {
    id: 'IF5-F1', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '1、热释电探测器基于晶体自发极化随温度变化率产生电流，因而对（　　　）辐射无响应；当温度升高至（　　　）时晶体自发极化完全消失。',
    knowledgePoints: [['恒定'], ['居里温度']],
  },
  {
    id: 'IF5-F2', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '2、万瓦级激光功率计无直接国家级万瓦基准时，工程上采用百瓦至万瓦（　　　）法配合分束器互换测量定标，其典型扩展不确定度（k=2）约为（　　　）。',
    knowledgePoints: [['逐级传递', '三级量值传递'], ['8%', '8~9%']],
  },
  {
    id: 'IF5-F3', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '3、高能激光能量直接测量方法主要包括被动吸收体与（　　　）两大类；其中水流直接吸收功率计利用冷却水流量与温升计算功率 P = 4.19 · V_m · C_p · ΔT，其热平衡速度小于（　　　）s。',
    knowledgePoints: [['主动冷却', '水冷'], ['1 s', '<1', '< 1']],
  },
  {
    id: 'IF5-F4', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '4、在不同波段激光的水吸收测量中，10.6 μm 远红外激光仅需约（　　　）mm 水层即可吸收 99%，而 1.064 μm 近红外激光则需约（　　　）mm 水层。',
    knowledgePoints: [['1 mm', '1mm'], ['100 mm', '100mm']],
  },
  {
    id: 'IF5-F5', examIndex: 5, section: 'fill', maxScore: 4,
    prompt: '5、激光雷达（LiDAR）与激光三维成像仪系统验收重点关注五大技术指标：最大探测距离、（　　　）、距离与角分辨率、点频以及实时显示（　　　）。',
    knowledgePoints: [['视场角', 'FOV'], ['帧频']],
  },
  {
    id: 'IF5-C1', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '1、依据讲义五类激光功率计对比大表，下列性能对应正确的有（　　）。A. 光电型稳定响应快但线性范围窄、有波长选择性 B. 热释电型面均匀可测 >5000 Hz 脉冲但耐用差 C. 体吸收型耐高功率短脉冲但不适大功率连续 D. 流水式损伤阈值极高适合特大功率',
    knowledgePoints: [['光电型'], ['热释电型'], ['流水式']],
  },
  {
    id: 'IF5-C2', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '2、关于热释电探测器响应特征与功率计结构规范，正确的有（　　）。A. 响应正比于 dT/dt，比经典热电堆快 B. 低/中/高频噪声依次由 FET 栅流、正切损耗与 FET 电压主导 C. 功率计接收敏感面直径须大于被测光束直径 2 倍以上 D. 连续稳态光不经调制也可直出直流读数',
    knowledgePoints: [['热释电'], ['灵敏面', '均匀性']],
  },
  {
    id: 'IF5-C3', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '3、提高高能激光能量计测试性能与准确性的工程途径包括（　　）。A. 提换热、扩斑降功率密度、提高靶材损伤阈值 B. 精准测温、减小散射逸出、降低热损失、开展电热等效校准 C. 利用水冷实现高功率连续吸热 D. 无需任何隔热屏蔽',
    knowledgePoints: [['热量计', '量热计'], ['电热等效', '校准']],
  },
  {
    id: 'IF5-C4', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '4、使用积分球量热计测量高能量激光以及计算分束器吸收损耗时，正确的有（　　）。A. 球内入口对面置全反射凸面镜分散强光保护球壁 B. 分束器吸收损耗 A = P_入 - P_主 - P_分 C. 积分球量热满足 Q = ∑Q_N / α(λ) D. 积分球内部毫无反射',
    knowledgePoints: [['积分球'], ['吸收']],
  },
  {
    id: 'IF5-C5', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '5、激光雷达外场标定时常配备的辅助设备与目标靶板有（　　）。A. 高速示波器与光纤探测器 B. 全站仪 C. 标准反射板/靶标板 D. 随意采用反射率未知的路人衣物做定量定标',
    knowledgePoints: [['示波器', '全站仪'], ['标准反射板', 'LiDAR', '激光雷达']],
  },
  {
    id: 'IF5-C6', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '6、某飞行时间（ToF）激光雷达发射激光脉冲并测得目标往返飞行总时间 Δt = 24 μs（c = 3.0 × 10⁸ m/s），则被测目标探测距离 R 为（　　）。',
    numericTargets: [
      { label: 'R_m', expected: 3600.0 },
    ],
  },
  {
    id: 'IF5-C7', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '7、针对皮秒/飞秒锁模器件（如 SESAM）参数测定与脉宽分级匹配，正确的有（　　）。A. 非线性测量可测调制深度、吸收率与饱和通量 B. 纳秒用光电探测器，皮秒用自相关仪，飞秒使用 SPIDER/FROG C. 频谱仪可查看锁模底座与相位噪声 D. 微秒~毫秒常用于测距机和雷达',
    knowledgePoints: [['SESAM', '锁模'], ['FROG'], ['SPIDER']],
  },
  {
    id: 'IF5-C8', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '8、除眼与皮肤分级防护外，强激光制造加工现场还必须具备的安全补充要求有（　　）。A. 高功率系统须重点防触电与防火 B. 材料加工产生烟尘毒气须配置防尘与防毒气排风 C. 配带合适 OD 防护镜及门控联锁 D. 加工间无需排风',
    knowledgePoints: [['防尘', '防火'], ['联锁']],
  },
  {
    id: 'IF5-C9', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '9、在材料备料到镀膜后检验链路上，下列仪器对应正确的是（　　）。A. 加工前用扫描电镜 SEM B. 元素成分分析用质谱仪与拉曼光谱 C. 微米查划痕，纳米级表面上原子力显微镜 AFM D. 残余应力在生长或镀膜后监测',
    knowledgePoints: [['SEM'], ['拉曼'], ['AFM']],
  },
  {
    id: 'IF5-C10', examIndex: 5, section: 'choice', maxScore: 2,
    prompt: '10、关于 F-P 光学谐振腔的自由光谱程 Δν_FSR 与精细度 F，正确的有（　　）。A. Δν_FSR = c/(2nL) 与腔长成反比 B. 高精细度 F-P 干涉仪可测极窄激光线宽 C. F 主要取决于腔镜反射率 D. 腔长越大自由光谱程越大',
    knowledgePoints: [['c/(2nL)', 'c / (2·n·L)'], ['反射率']],
  },
  {
    id: 'IF5-S1', examIndex: 5, section: 'short', maxScore: 5,
    prompt: '1、简述万瓦级激光功率计无直接万瓦基准时采用逐级传递法与分束器互换测量法的定标思路及其典型扩展不确定度量级（5分）。',
    knowledgePoints: [['三级量值传递', '逐级传递'], ['8%', '8~9%']],
  },
  {
    id: 'IF5-S2', examIndex: 5, section: 'short', maxScore: 10,
    prompt: '2、简述提高高能激光能量计测量能力的三方面举措与提升准确性的四项措施，并比较 10.6 μm 与 1.064 μm 激光在水吸收型量热计中吸收水层厚度的差异（10分）。',
    knowledgePoints: [['功率密度', '损伤阈值'], ['热损', '校准'], ['水']],
  },
  {
    id: 'IF5-S3', examIndex: 5, section: 'short', maxScore: 15,
    prompt: '3、简述激光产品 3R、3B 与 4 类安全分级差异及强激光加工现场防电防火防毒气安全管理要求（7分）；某 10.6 μm 连续工业 CO₂ 激光器输出功率 P = 200 W、光束直径 d = 8 mm，已知该波段人眼最大允许照射量 MPE = 1000 W/m²，求所需护目镜最小 OD 值并给出工作模式代号（8分）。',
    knowledgeMaxScore: 7,
    knowledgePoints: [['Class 3B', 'Class 4', '4 类'], ['联锁', '防火']],
    numericMaxScore: 8,
    numericTargets: [
      { label: 'OD', expected: 3.59976 },
    ],
  },
  {
    id: 'IF5-Q1', examIndex: 5, section: 'calc', maxScore: 10,
    prompt: '1、采用光腔衰荡法（CRDS）测量某高反腔镜反射率：直腔腔长 L = 1.0 m（c = 2.9979 × 10⁸ m/s），测得 6 组有效衰荡时间为 40.2, 39.8, 40.5, 39.5, 40.1, 39.9 μs。计算平均衰荡时间 τ̄、单镜总损耗（1 - R）及单面平均反射率 R（10分）。',
    numericTargets: [
      { label: 'tau_mean', expected: 4.0e-5 },
      { label: 'loss', expected: 8.3391e-5, relTol: 0.02 },
      { label: 'R', expected: 0.9999166, relTol: 1e-4 },
    ],
  },
  {
    id: 'IF5-Q2', examIndex: 5, section: 'calc', maxScore: 20,
    prompt: '2、依据 JJG 249 / JJF 1059.1 对千瓦级功率计开展测量不确定度评定与示值校准：（1）简述 A 类、B 类标准不确定度及扩展不确定度 U = k·u_c 的评定步骤（10分）；（2）在标准参考值 P_ref = 1000 W 条件下重复测得 8 次示值：992.0, 996.5, 1001.0, 998.5, 994.0, 1003.5, 995.0, 999.5 W，已知 B 类标准不确定度 u_B = 2.5 W，包含因子 k = 2，计算平均值 P̄、相对示值误差 δ、A 类标准不确定度 u_A 与扩展不确定度 U（10分）。',
    knowledgeMaxScore: 10,
    knowledgePoints: [['A 类', 'A类'], ['B 类', 'B类'], ['k = 2', '合成标准不确定度']],
    numericMaxScore: 10,
    numericTargets: [
      { label: 'P_mean', expected: 997.5 },
      { label: 'rel_err', expected: -0.0025 },
      { label: 'uA', expected: 1.35620 },
      { label: 'U', expected: 5.68833 },
    ],
  },
];
