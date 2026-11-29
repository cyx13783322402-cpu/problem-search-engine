/**
 * 规则与词典驱动的中文物理/激光题干解析器（实现 FormulaParser 契约）。
 * 负责文本规范化、目标量识别、数值+单位抽取、角色与介质绑定、否定识别及原文区间保留。
 */
import type {
  DataSeriesFact,
  FormulaParser,
  QueryFact,
  QueryFacts,
  UserOverrides,
} from '../../contracts/src/interfaces.ts';
import { FACT_SOURCE } from '../../contracts/src/interfaces.ts';
import type { FormulaPack } from '../../contracts/src/models.ts';
import { UnitRegistry, dimensionEquals } from '../../solver/src/units.ts';

const TARGET_PHRASE_MAP: Array<{ pattern: RegExp; kindId: string; label: string }> = [
  { pattern: /(?:阈值增益系数|阈值增益|拉曼频移|波数|增益系数)/i, kindId: 'wavenumber', label: '波数/增益系数' },
  { pattern: /(?:纵模线宽|光谱频率带宽|频率带宽|光谱线宽|谱宽|线宽|谐振峰半高全宽)/i, kindId: 'frequency', label: '纵模线宽/带宽' },
  { pattern: /(?:自由光谱区|自由光谱程|\bFSR\b|纵模间隔|纵模间距|每秒振动多少次|振动频率|重复频率|频率)/i, kindId: 'frequency', label: '频率/FSR' },
  { pattern: /(?:光束质量\s*M\^?2|M2\s*因子|M²\s*因子|光束质量因子|\bM2\b|M²)/, kindId: 'm2_factor', label: 'M²因子' },
  { pattern: /(?:辐亮度|亮度\s*B?)/, kindId: 'brightness', label: '亮度' },
  { pattern: /(?:单位(?:长度|厚度|行程)光程差|δ\s*\/\s*[ld]|应力双折射)/, kindId: 'birefringence_per_len', label: '单位长度光程差 δ/l' },
  { pattern: /(?:光程差)/, kindId: 'optical_path_diff', label: '光程差 δ' },
  { pattern: /(?:光密度|\bOD\b|护目镜)/, kindId: 'dimensionless', label: 'OD值' },
  { pattern: /(?:线功率密度)/, kindId: 'linear_power_density', label: '线功率密度' },
  { pattern: /(?:等效辐照度|(?<!线)功率密度|辐照度)/, kindId: 'irradiance', label: '辐照度' },
  { pattern: /(?:布儒斯特角|闪耀角|利特罗角|Littrow角|平行差|楔角|分辨力|分辨率|相位延迟|指向漂移角|远场指向漂移|指向稳定性|衍射极限|发散全角|发散半角|发散角|束散角|Θ)/i, kindId: 'angle', label: '发散角/布儒斯特角/闪耀角/平行差/分辨力' },
  { pattern: /(?:远场立体角|立体角)/, kindId: 'solid_angle', label: '立体角' },
  { pattern: /(?:有效光斑面积|有效面积|光斑面积|横截面积|面积)/, kindId: 'area', label: '面积' },
  { pattern: /(?:艾里斑直径|等效圆?直径|聚焦光斑直径|焦斑直径|聚焦光斑|准直入射直径|入射直径|演化光束直径|光束直径|束腰直径|光斑直径|直径\s*d[0f]?(?![a-zA-Z0-9])|d\(z\)|束宽)/i, kindId: 'diameter', label: '直径/等效直径' },
  { pattern: /(?:艾里斑半径|光斑半径|束腰半径)/, kindId: 'radius', label: '光斑半径' },
  { pattern: /(?:焦距)/, kindId: 'focal_length', label: '焦距' },
  { pattern: /(?:能量密度|激光损伤阈值|损伤阈值|安全评估密度)/, kindId: 'fluence', label: '能量密度/损伤阈值' },
  { pattern: /(?:光束参数乘积|\bBPP\b)/i, kindId: 'bpp', label: 'BPP' },
  { pattern: /(?:介质折射率|窗口.*折射率|折射率)/, kindId: 'refractive_index', label: '折射率' },
  { pattern: /(?:β\s*因子|倍率因子|衍射极限倍率)/, kindId: 'dimensionless', label: 'β因子' },
  { pattern: /(?:精细度|单片反射率|菲涅尔反射率|腔镜反射率|平均反射率|反射率|透射率|透过率|散射损耗|不均匀性|相对示值误差|示值误差|非线性度|非线性误差|脉冲时间对比度|时间对比度|(?:光束)?传输因子|K\s*因子|消光比|\bPER\b|\bBQ\b|偏振度|\bDOP\b|斯特列尔比|\bS_R\b|桶中功率|\bPIB\b|占空比|电[- ]?光.*效率|光[- ]?光.*效率|转换效率|不稳定度|功率稳定度|合成(?:标准)?不确定度|扩展不确定度|A类(?:标准)?不确定度|相对不确定度|吸收(?:与|和)?散射(?:总)?损耗|单界面损耗|菲涅尔损耗|吸收损耗|总损耗|sinθ₂|sin)/, kindId: 'dimensionless', label: '无量纲比值' },
  { pattern: /(?:峰值功率|平均功率|输出功率|电功率|激光功率|功率)(?!密度)/, kindId: 'power', label: '功率' },
  { pattern: /(?:单光子能量|光子能量|单脉冲能量|脉冲能量|电容储能|单次.*储能|储能|激光总能量|激光能量|动能|总能量)/, kindId: 'energy', label: '能量' },
  { pattern: /(?:真空波长|介质波长|波长|λ)/, kindId: 'wavelength', label: '波长' },
  { pattern: /(?:光子寿命|实际脉宽|真实脉宽|去卷积.*(?:时间|脉宽)|衰荡时间|往返飞行时间|飞行时间|目标脉宽|脉宽|脉冲宽度)/, kindId: 'time', label: '时间/脉宽' },
  { pattern: /(?:标称眼危害距离|眼危害距离|安全距离|\bNOHD\b|瑞利长度|焦深|谐振腔腔长|腔长|反射波前误差|透射波前误差|波前误差|表面面形误差|面形误差|光栅常数|光栅周期|刻线间距|光斑质心(?:允许)?(?:偏移|漂移)|质心(?:允许)?(?:偏移|漂移)|允许偏移|像点(?:最大)?(?:允许)?间距|像间距|间距|探测距离|测距距离|轴向距离|实像像距|像距|物距|位移|路程|距离)/, kindId: 'distance', label: '距离/长度' },
  { pattern: /(?:冷却水质量流量|冷却水流量|质量流量|水流量)/, kindId: 'mass_flow', label: '质量流量' },
  { pattern: /(?:温升)/, kindId: 'temperature_diff', label: '温升' },
  { pattern: /(?:相速度|相对速度|速度)/, kindId: 'speed', label: '速度' },
  { pattern: /(?:所受力|合外力|(?<!应)力)/, kindId: 'force', label: '力' },
  { pattern: /(?:应力)/, kindId: 'stress', label: '应力' },
  { pattern: /(?:加速度)/, kindId: 'acceleration', label: '加速度' },
  { pattern: /(?:电流)/, kindId: 'current', label: '电流' },
  { pattern: /(?:电压)/, kindId: 'voltage', label: '电压' },
  { pattern: /(?:电阻)/, kindId: 'resistance', label: '电阻' },
];

/** 按单位符号长度降序构建匹配模式，严守大小写（如 mW vs MW） */
const SORTED_UNIT_TOKENS = [
  'W/(m^2·sr)',
  'W/(cm^2·sr)',
  'W/(m²·sr)',
  'W/(cm²·sr)',
  'J/(kg·K)',
  'J/(kg*K)',
  'J/(kg·℃)',
  'J/(g·K)',
  'J/(g*K)',
  'nm·cm/kg',
  'kgf/cm^2',
  'kgf/cm²',
  'mW/cm^2',
  'mW/cm²',
  'mW/cm2',
  'MW/cm^2',
  'MW/cm²',
  'MW/cm2',
  'kW/cm^2',
  'kW/cm²',
  'kW/cm2',
  'GW/cm^2',
  'GW/cm²',
  'W/cm^2',
  'W/cm²',
  'W/cm2',
  'W/m^2',
  'W/m²',
  'kW/cm',
  'W/cm',
  'W/mm',
  'W/m',
  'mJ/cm^2',
  'mJ/cm²',
  'mJ/cm2',
  'J/cm^2',
  'J/cm²',
  'J/cm2',
  'kJ/m^2',
  'kJ/m²',
  'kJ/m2',
  'J/m^2',
  'J/m²',
  'J/m2',
  'kg/cm^2',
  'kg/cm²',
  'kg/m^2',
  'kg/m²',
  'mm·mrad',
  'm^2/N',
  'm²/N',
  'm^2/kg',
  'm²/kg',
  'cm^-1',
  'cm⁻¹',
  'm^-1',
  'm⁻¹',
  'MPa',
  'kPa',
  'Pa',
  'm·rad',
  'm/s^2',
  'm/s²',
  'nm/cm',
  'mL/min',
  'L/min',
  'L/s',
  'kg/s',
  'km/h',
  'm/s',
  'g/s',
  'mm^2',
  'mm²',
  'cm^2',
  'cm²',
  'm^2',
  'm²',
  'mrad',
  'mard',
  'μrad',
  'urad',
  'rad',
  'arcmin',
  'arcsec',
  'deg',
  'THz',
  'GHz',
  'MHz',
  'kHz',
  'Hz',
  'kohm',
  'Mohm',
  'ohm',
  'kΩ',
  'MΩ',
  'Ω',
  'mW',
  'TW',
  'GW',
  'MW',
  'kW',
  'μW',
  'uW',
  'W',
  'mJ',
  'kJ',
  'μJ',
  'uJ',
  'keV',
  'meV',
  'eV',
  'J',
  'ppm',
  'kV',
  'mV',
  'V',
  'mA',
  'A',
  'mF',
  'μF',
  'uF',
  'nF',
  'pF',
  '微法',
  '毫法',
  '纳法',
  '皮法',
  '法拉',
  'km',
  'cm',
  'mm',
  'μm',
  'um',
  'nm',
  'pm',
  'Å',
  'ms',
  'μs',
  'us',
  'ns',
  'ps',
  'fs',
  'min',
  'kg',
  'sr',
  'dB',
  '°C',
  '℃',
  'm',
  's',
  'h',
  'g',
  'N',
  'K',
  '%',
  '°',
  '″',
  '′',
  '角秒',
  '角分',
  '平方厘米',
  '平方毫米',
  '毫弧度',
  '微弧度',
  '纳米',
  '微米',
  '毫米',
  '厘米',
  '千米',
  '公里',
  '米/秒',
  '米每秒',
  '千赫',
  '兆赫',
  '吉赫',
  '太赫兹',
  '毫瓦',
  '兆瓦',
  '千瓦',
  '微瓦',
  '毫焦',
  '微焦',
  '千焦',
  '米',
  '纳秒',
  '皮秒',
  '飞秒',
  '微秒',
  '毫秒',
  '摄氏度',
  '开尔文',
  '焦耳',
  '瓦',
  '度',
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const UNIT_ALTERNATION = SORTED_UNIT_TOKENS.map(escapeRegex).join('|');
const NUMBER_WITH_UNIT_REGEX = new RegExp(
  `([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?)\\s*(${UNIT_ALTERNATION}|[a-zA-Z]{2,8}(?:/[a-zA-Z0-9^²]+)?)?(?=$|[\\s,，。；;、）)\\]}]|[^a-zA-Z0-9_])`,
  'g',
);

const CONTEXT_CONCEPT_TERMS = [
  '激光',
  '光学',
  '单色光',
  '真空波长',
  '介质波长',
  '折射率',
  '衍射极限',
  '艾里斑',
  '光束质量',
  'M2',
  'M²',
  '亮度',
  '功率密度',
  '线功率密度',
  '辐照度',
  '能量密度',
  '护目镜',
  'OD',
  '损伤阈值',
  '1-on-1',
  'S-on-1',
  '最小二乘',
  'F-P',
  '精细度',
  '表面疵病',
  '目视法',
  '掠射法',
  '分光光度计',
  '透射比',
  '几何条件',
  '偏振光',
  '在线显微镜',
  '干涉仪',
  'PV',
  'RMS',
  '高频评价参数',
  '评定基准线',
  '纵模',
  '皮秒',
  '飞秒',
  '自相关仪',
  'FROG',
  '超高功率',
  '双反射',
  '应力双折射',
  '矩形',
  '等效直径',
  '划痕',
  '麻点',
  'BPP',
  'K因子',
  '光束传输因子',
  '高斯',
  'JJG 249',
  '不均匀性',
  '相对示值误差',
  '功率计',
  '流水式',
  '光压式',
  '远场光束质量',
  '斯特列尔比',
  '拉曼散射',
  '紫外',
  '连续工作',
  '薄透镜',
  '焦距',
  '斯涅尔',
  '牛顿第二定律',
  '欧姆定律',
  '直流电路',
  '动能',
  '相对速度',
  '瑞利长度',
  '偏振消光比',
  'PER',
  'BPP',
  'BQ',
  '刀口法',
  '光腔衰荡法',
  'CRDS',
  '偏振度',
  'DOP',
  '桶中功率',
  'PIB',
  '占空比',
  '去卷积',
  '转换效率',
  '不稳定度',
  '量热计',
  'NOHD',
  '标称眼危害距离',
  '不确定度',
  'JJF 1059.1',
  '光子能量',
  '自由光谱区',
  'FSR',
  '菲涅尔反射率',
  '聚焦光斑',
  '吸收损耗',
  '功率谱密度',
  'PSD',
  '四分之一波片法',
  '读数偏光仪',
  '空心探针',
  '1-on-1',
  'S-on-1',
  '激光安全分级',
  '布儒斯特角',
  'Nomarski',
  '永久性形貌',
  '积分球',
  '散射光探测法',
  '等离子体闪光法',
  'Littrow',
  '闪耀角',
  '利特罗',
  '阈值增益',
  '光子寿命',
  '面形误差',
  '波前误差',
  '直径缩放',
  '直径缩比',
  '时间对比度',
  '时间带宽积',
  '拉曼频移',
  '非线性度',
  'JGS1',
  '7980',
  '7979',
  '熔融石英',
  'K9',
  'BK7',
  'SiC',
  'Si单晶',
  '单晶硅',
  '抛光',
  '研磨',
  '钝化',
  '增透膜',
  '反射膜',
  '扫描电镜',
  'SEM',
  '质谱仪',
  '拉曼光谱仪',
  '原子力显微镜',
  'AFM',
  'Nd:YAG',
  'Nd:YVO4',
  'Nd:GdVO4',
  'Nd:YLF',
  '钕玻璃',
  'KBBF',
  'LBO',
  'BBO',
  'CLBO',
  'BiBO',
  'KDP',
  'KTP',
  'RTP',
  'LiNbO3',
  'SESAM',
  '锁模',
  '调制深度',
  '弛豫时间',
  '非饱和损耗',
  '饱和通量',
  '白光干涉仪',
  '轮廓仪',
  '低频宏观起伏',
  '微米级起伏',
  '波前畸变',
  '应力仪',
  '透反射率',
  'PBS',
  '偏振检测仪',
  '全斯托克斯',
  '中心偏',
  '平行差',
  '磁光隔离器',
  '分辨力',
  '热电堆',
  '波长计',
  '光谱仪',
  '迈克尔逊干涉仪',
  '拍频外差',
  '频谱仪',
  '相位噪声',
  '50 Ω',
  'SPIDER',
  '红外相机',
  '光束质量分析仪',
  '套孔法',
  '远场指向稳定性',
  '指向稳定性',
  '质心漂移',
  '指向漂移角',
  '激光雷达',
  'LiDAR',
  '激光三维成像仪',
  '视场角',
  'FOV',
  '点频',
  '帧频',
  '探测距离',
  '飞行时间',
  '平行差',
  '干涉条纹法',
  '自准直仪法',
  '分辨力',
  '分辨率板',
  '波片光程差',
  '相位延迟',
  '散射损耗',
  '电容储能',
  'EN 207',
  'GB 30863',
  '同轴照明',
  '环形照明',
  '滤光片',
];

const SYNONYM_CONCEPT_EXPANSIONS: Array<{ pattern: RegExp; addTerms: string[] }> = [
  { pattern: /JGS1|7980|7979|熔融石英|BK7|\bK9\b|\bSiC\b|单晶硅|镜片材料|基底/, addTerms: ['熔融石英', 'JGS1', '镜片材料', 'BK7', 'SiC'] },
  { pattern: /抛光|研磨|钝化|增透膜|反射膜|扫描电镜|\bSEM\b|质谱仪|拉曼光谱仪|原子力显微镜|\bAFM\b/i, addTerms: ['抛光', '镀膜', '扫描电镜', '质谱仪', '拉曼光谱仪', '原子力显微镜'] },
  { pattern: /Nd:|KBBF|LBO|BBO|CLBO|BiBO|KDP|KTP|RTP|LiNbO3|钕玻璃|808\s*nm|全固态|增益介质|非线性晶体/i, addTerms: ['增益介质', '非线性晶体', 'Nd:YVO4', 'LBO', 'BBO', '全固态集成'] },
  { pattern: /SESAM|可饱和吸收|锁模|泵浦[- ]?探测|恢复时间|弛豫时间|调制深度|非饱和损耗|饱和通量/i, addTerms: ['SESAM', '可饱和吸收体', '锁模', '泵浦-探测', '调制深度', '弛豫时间'] },
  { pattern: /基频光|倍频光|延迟反射镜|自相关仪/, addTerms: ['自相关仪', '脉宽', '分光镜', '延迟反射镜', '倍频光', '基频光', 'SPIDER', 'FROG'] },
  { pattern: /四象限(?:探测器|仪)|1\/e(?:\^?2|²)/i, addTerms: ['光束质量', '光斑测量', '四象限探测器', '86.5%', '63.2%'] },
  { pattern: /中心偏|平行差|磁光隔离器|光学元件.*指标|系统指标/, addTerms: ['中心偏', '平行差', '磁光隔离器', '分辨力'] },
  { pattern: /波长计|光谱仪|迈克尔逊|拍频外差|拍频|外差/i, addTerms: ['波长计', '光谱仪', '迈克尔逊干涉仪', '拍频外差', 'F-P干涉仪'] },
  { pattern: /50\s*[Ω欧]|频谱仪|相位噪声|SPIDER/i, addTerms: ['示波器', '频谱仪', '相位噪声', '光电探测器', 'SPIDER'] },
  { pattern: /热电堆|能量计|功率计类型|nW|响应时间/, addTerms: ['功率计', '热电堆', '光电型', '热释电型', '光压式'] },
  { pattern: /红外相机|光束质量分析仪|套孔法|指向稳定性|10~100|质心漂移/, addTerms: ['近场', '红外相机', '光束质量分析仪', '套孔法', '远场指向稳定性'] },
  { pattern: /激光雷达|LiDAR|三维成像|视场角|FOV|点频|帧频|飞行时间/i, addTerms: ['激光雷达', 'LiDAR', '激光三维成像仪', '探测距离', '视场角', '点频', '帧频'] },
  { pattern: /束散角|发散全角|发散半角/, addTerms: ['发散角'] },
  { pattern: /每秒振动多少次/, addTerms: ['真空光速', '单色光', '真空波长'] },
  { pattern: /重频/, addTerms: ['重复频率'] },
  { pattern: /刀口|狭缝法/, addTerms: ['刀口法', '移动刀口法', 'GB/T 27666'] },
  { pattern: /衰荡|CRDS/i, addTerms: ['光腔衰荡法', 'CRDS', '高反射率'] },
  { pattern: /安全距离|眼危害|危害距离|NOHD/i, addTerms: ['NOHD', '标称眼危害距离', 'GB/T 7247.1'] },
  { pattern: /波前|Maréchal|马雷夏尔/i, addTerms: ['斯特列尔比', '波前RMS', '远场光束质量'] },
  { pattern: /单光子|光子能/, addTerms: ['光子能量', '单光子能量'] },
  { pattern: /纵模间距|模间隔|纵模间隔|自由光谱/, addTerms: ['自由光谱区', 'FSR', '纵模间隔'] },
  { pattern: /高宽比|长宽比|表面瑕疵|表面缺陷/, addTerms: ['表面疵病', '等效直径', '表面质量'] },
  { pattern: /中频波纹|波纹度|中频误差/, addTerms: ['功率谱密度', 'PSD', 'GRMS'] },
  { pattern: /四分之一波片|1\/4波片|Senarmont|塞纳蒙|读数偏光仪|残余应力|内部应力|夹持变形/i, addTerms: ['四分之一波片法', '读数偏光仪', '测试应力', '应力仪', '应力双折射', '残余应力', '塞纳蒙'] },
  { pattern: /光陷阱|光阱|开口面积|开口比例/, addTerms: ['积分球', '光阱', '光陷阱', '散射', '透射比'] },
  { pattern: /分光光度计|氘灯|氢灯|钨灯|卤素灯|硅光电池/, addTerms: ['分光光度计', '光源部分', '分光系统', '光度计部分', '硅光电池'] },
  { pattern: /膜层强度|摩擦头|擦拭|荧光探测/, addTerms: ['膜层强度', '激光损伤', '在线探测', 'GJB 1487'] },
  { pattern: /均方根不稳定度|峰峰值不稳定度|3[~-]4\s*小时/, addTerms: ['远场光束质量', 'RMS', 'SP', '功率稳定度', '3~4小时'] },
  { pattern: /水冷功率计|流水功率计|水流吸收|比热容|吸热温升/, addTerms: ['流水式功率计', '量热计', '高能激光能量计'] },
  { pattern: /聚焦斑|焦斑|聚焦光斑/, addTerms: ['聚焦光斑', '焦斑直径'] },
  { pattern: /电光转换|光光转换|电光效率|光光效率|斜效率/, addTerms: ['转换效率', '电光效率', 'GB/T 15175'] },
  { pattern: /A类|B类|总不确定度|合成不确定度|扩展不确定度|包含因子/, addTerms: ['不确定度', 'JJF 1059.1', '合成标准不确定度'] },
  { pattern: /Jones|Stokes|琼斯|斯托克斯/i, addTerms: ['偏振测量', 'Jones矩阵', 'Stokes矩阵'] },
  { pattern: /V-W|二次反射|双镜/, addTerms: ['双反射', '二次反射法', '反射率测量'] },
  { pattern: /粗糙度|高频误差|Ra|Rq/, addTerms: ['表面质量高频', 'Ra', 'Rq', '高频评价参数'] },
  { pattern: /安全等级|分类|Class\s*[1234]|3B|3R|护目镜|防护镜|可见光与近红外|1400\s*nm|10\.6\s*[μu]m|CO2/i, addTerms: ['安全分级', 'GB/T 7247.1', '护目镜'] },
  { pattern: /职业(?:安全)?防护|1[~-]4\s*类|激光安全[^\n，。]{0,6}(?:分类|划分|分级)/i, addTerms: ['安全分级', '激光安全', '职业防护', '防护措施', 'GB/T 7247.1'] },
  { pattern: /布儒斯特|偏振反射/, addTerms: ['布儒斯特角', '斯涅尔', '菲涅耳反射率'] },
  { pattern: /Nomarski|微分干涉|相衬显微镜|在线监测|损伤识别/i, addTerms: ['激光损伤', '1-on-1', 'S-on-1', '在线显微镜', 'Nomarski显微镜', '永久性形貌'] },
  { pattern: /量热计|三级量值|千瓦.*万瓦|探测体制/i, addTerms: ['高能激光能量计', '被动吸收', '主动冷却', '水流直接吸收', '三级量值传递'] },
  { pattern: /15175|功率.*稳定性|不稳定度/i, addTerms: ['功率稳定度', '不稳定度', 'GB/T 15175', '半小时'] },
  { pattern: /反射波前|透射波前|面形误差|Δh|ΔW/i, addTerms: ['面形误差', '波前误差', 'PV'] },
  { pattern: /Littrow|利特罗|闪耀角|闪耀光栅/i, addTerms: ['Littrow', '闪耀角', '光栅常数'] },
  { pattern: /时间带宽积|变换极限|TBP/i, addTerms: ['时间带宽积', '光谱频率带宽', '脉冲宽度'] },
  { pattern: /二阶.*自相关|自相关迹|τ_?ac/i, addTerms: ['自相关仪', '去卷积', '脉冲宽度'] },
];

/** 清洗常见 LaTeX 排版片断与工程单位写法，保留规范文本与符号 */
export function normalizePromptText(raw: string): string {
  const mapSuper = (s: string): string =>
    s
      .replace(/⁻/g, '-')
      .replace(/⁺/g, '+')
      .replace(/⁰/g, '0')
      .replace(/¹/g, '1')
      .replace(/²/g, '2')
      .replace(/³/g, '3')
      .replace(/⁴/g, '4')
      .replace(/⁵/g, '5')
      .replace(/⁶/g, '6')
      .replace(/⁷/g, '7')
      .replace(/⁸/g, '8')
      .replace(/⁹/g, '9');

  const mapSub = (s: string): string =>
    s
      .replace(/₀/g, '0')
      .replace(/₁/g, '1')
      .replace(/₂/g, '2')
      .replace(/₃/g, '3')
      .replace(/₄/g, '4')
      .replace(/₅/g, '5')
      .replace(/₆/g, '6')
      .replace(/₇/g, '7')
      .replace(/₈/g, '8')
      .replace(/₉/g, '9');

  return mapSub(raw)
    .replace(/\*\*([^*\r\n]+)\*\*/g, '$1')
    .replace(/\u3000/g, ' ')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, exp) => `10^${mapSuper(exp)}`)
    .replace(/\s*(?:[×*·]|\\times)\s*10\^?\{?([+-]?\d+)\}?/g, 'e$1')
    .replace(/(?<![\d.])10\^\{?([+-]?\d+)\}?/g, '1e$1')
    .replace(/(MW|mW|kW|W)\s*[·*]?\s*cm\s*(?:\^-2|⁻²)/g, '$1/cm^2')
    .replace(/(mJ|kJ|J)\s*[·*]?\s*(cm|m)\s*(?:\^-2|⁻²)/g, '$1/$2^2')
    .replace(/(MW|mW|kW|W|mJ|kJ|J)\/(cm|m)[²2]\b/g, '$1/$2^2')
    .replace(/\bm[²2]\/(N|kg)\b/g, 'm^2/$1')
    .replace(/\b(cm|m)[⁻-][¹1]\b/g, '$1^-1')
    .replace(/\b(cm|mm|m)[²2]\b/g, '$1^2')
    .replace(/W\/\(cm2·sr\)/g, 'W/(cm^2·sr)')
    .replace(/W\/\(m2·sr\)/g, 'W/(m^2·sr)')
    .replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1')
    .replace(/\\rm\b\s*/g, '')
    .replace(/\\mu\s*m/g, 'μm')
    .replace(/\\[,;:\s]+/g, ' ')
    .replace(/\^\{\\circ\}|\\circ/g, '°')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\Theta/g, 'Θ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\omega/g, 'ω')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\tau/g, 'τ')
    .replace(/\$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readCourseTableRows(raw: string, beamFit: boolean, units: UnitRegistry): DataSeriesFact[] {
  const series: DataSeriesFact[] = [];
  for (const row of raw.split(/\r?\n/)) {
    if (!/^\s*\|/.test(row)) continue;
    const cells = row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
    const [header, ...numbers] = cells;
    if (!header || numbers.length < 3 || !numbers.every((cell) => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(cell))) continue;
    const values = numbers.map(Number);
    if (!values.every(Number.isFinite)) continue;
    const name = normalizePromptText(header).replace(/[\s()]/g, '');
    const beam = beamFit && name.match(/^([zd])\/(m|mm|cm|μm|um)$/i);
    if (beam) {
      const unit = units.resolve(beam[2]!);
      if (unit?.canonicalUnitId === 'm') {
        series.push({ label: beam[1]!.toLowerCase() === 'z' ? 'beam_z' : 'beam_d', unit: 'm', values: values.map((v) => v * unit.scaleToCanonical), rawText: row });
      }
    } else if (/^H\/J\/(m|cm)(?:\^?2|²)$/i.test(name)) {
      series.push({ label: 'lidt_h', unit: name.toLowerCase().includes('cm') ? 'J/cm²' : 'J/m²', values, rawText: row });
    } else if (/^(?:每档)?(?:测试点数|总点数)$/.test(name)) {
      series.push({ label: 'lidt_total', values, rawText: row });
    } else if (/^(?:每档)?(?:损伤点数|致损点数)$/.test(name)) {
      series.push({ label: 'lidt_damaged', values, rawText: row });
    }
  }
  return series;
}

export class RuleBasedFormulaParser implements FormulaParser {
  private readonly unitRegistry: UnitRegistry;
  private readonly pack: Pick<FormulaPack, 'units' | 'quantityKinds' | 'aliases'>;

  constructor(pack: Pick<FormulaPack, 'units' | 'quantityKinds' | 'aliases'>) {
    this.pack = pack;
    this.unitRegistry = new UnitRegistry(pack.units);
  }

  private inferContextHints(
    prefixWindow: string,
    unitToken: string | undefined,
  ): {
    kindCandidates: string[];
    referenceMedium?: 'vacuum' | 'medium';
    roleHint?: string;
    symbolHint?: string;
    objectLabel?: string;
  } {
    const win = prefixWindow;
    let referenceMedium: 'vacuum' | 'medium' | undefined;
    if (/真空/.test(win)) {
      referenceMedium = 'vacuum';
    } else if (/(?:玻璃|水|介质|晶体|空气中|空气)/.test(win)) {
      referenceMedium = 'medium';
    }

    let objectLabel: string | undefined;
    const objMatch = win.match(/(甲|乙|丙|物体\s*[A-Z甲乙12]|[A-B]车)\s*(?:物体|的|以)?[^。；，]*$/);
    if (objMatch) {
      const tag = objMatch[1]!.replace(/物体|车/g, '').trim();
      if (tag) objectLabel = tag;
    } else if (/实际/.test(win)) {
      objectLabel = 'real';
    } else if (/理想/.test(win)) {
      objectLabel = 'ideal';
    }

    // 符号表优先识别（P1 核心：基于符号绑定物理角色，避免只靠量纲串绑）
    let symbolHint: string | undefined;
    const symTail = win.trimEnd();
    if (/(?:^|[\s(（])(?:ω_?0|w_?0)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'w0';
    } else if (/(?:^|[\s(（])d\s*\(z\)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'dz';
    } else if (/(?:^|[\s(（])(?:d_?0)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'd0';
    } else if (/(?:^|[\s(（])(?:d_?f)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'df';
    } else if (/(?:^|[\s(（])(?:ω_?f|w_?f)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'wf';
    } else if (/占空比.*D\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'duty';
    } else if (!/(?:占空比|duty)/i.test(win) && (/(?:孔径|口径|入瞳|通光).*D\s*[=为]?\s*$/.test(symTail) || /(?:^|[\s(（])D\s*[=为]\s*$/.test(symTail))) {
      symbolHint = 'D';
    } else if (/(?:^|[\s(（经])f['′]\s*[=为]?\s*$/i.test(symTail) || (/(?:^|[\s(（])f'?\s*[=为]?\s*$/i.test(symTail) && /焦距/.test(win))) {
      symbolHint = 'f';
    } else if (/(?:^|[\s(（])u\s*[=为]?\s*$/i.test(symTail) && /物距/.test(win)) {
      symbolHint = 'u';
    } else if (/(?:^|[\s(（])v\s*[=为]?\s*$/i.test(symTail) && /像距/.test(win)) {
      symbolHint = 'v';
    } else if (/(?:^|[\s(（])l\s*[=为]?\s*$/i.test(symTail) && /厚度|长度|腔长/.test(win)) {
      symbolHint = 'l_thick';
    } else if (/(?:单界面)?损耗\s*L\s*[=为]?\s*$/.test(symTail) || (/(?:^|[\s(（])L\s*[=为]\s*$/.test(symTail) && /损耗/.test(win) && !unitToken)) {
      symbolHint = 'loss';
    } else if (/(?:^|[\s(（])(S_?[0-3])\s*[=为]?\s*$/.test(symTail)) {
      const sm = symTail.match(/(S_?[0-3])\s*[=为]?\s*$/)!;
      symbolHint = sm[1]!.replace('_', '');
      objectLabel = symbolHint;
    } else if (/(?:^|[\s(（])P_?peak\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'P_peak';
    } else if (/(?:^|[\s(（])(?:P_?max|I_?max)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'P_max';
    } else if (/(?:^|[\s(（])(?:P_?min|I_?min)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'P_min';
    } else if (/(?:^|[\s(（])P_?bg\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'P_bg';
    } else if (/(?:^|[\s(（])P_?fit\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'P_fit';
    } else if (/(?:^|[\s(（])(?:τ_?meas|t_?meas|τ_?m|t_?m)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 't_meas';
    } else if (/(?:^|[\s(（])(?:τ_?sys|t_?sys)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 't_sys';
    } else if (/(?:^|[\s(（])(?:τ_?det|t_?det)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 't_det';
    } else if (/(?:^|[\s(（])(?:τ_?osc|t_?osc)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 't_osc';
    } else if (/(?:^|[\s(（])(?:τ_?0|t_?0)\s*[=为]?\s*$/i.test(symTail) && /空腔|衰荡|CRDS/i.test(win)) {
      symbolHint = 'tau0';
    } else if (/(?:^|[\s(（])(?:τ_?ac|t_?ac)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 't_ac';
    } else if (/(?:^|[\s(（])(?:τ_?1|t_?1)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'tau1';
    } else if (/(?:^|[\s(（])(?:τ_?2|t_?2)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'tau2';
    } else if (/(?:^|[\s(（])H_?1\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'H1';
    } else if (/(?:^|[\s(（])H_?2\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'H2';
    } else if (/(?:^|[\s(（])(?:λ_?0|lam_?0)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'lam0';
    } else if (/(?:^|[\s(（])(?:λ_?s|lam_?s)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'lams';
    } else if (/(?:^|[\s(（])(?:Δx|dx)\s*[=为]?\s*$/i.test(symTail) && /质心|漂移|偏移|指向/.test(win)) {
      symbolHint = 'dx';
    } else if (/(?:^|[\s(（])θ_?drift\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'theta_drift';
    } else if (/(?:^|[\s(（])(?:Δt|t_?tof)\s*[=为]?\s*$/i.test(symTail) && /飞行时间|往返|雷达|LiDAR/i.test(win)) {
      symbolHint = 'dt_tof';
    } else if (/(?:^|[\s(（])(?:Δh|h_?surf)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'dh';
    } else if (/(?:^|[\s(（])(?:ΔW|W_?rms|W_?pv)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'dW';
    } else if (/(?:^|[\s(（])(?:I_?11|I_?∥)\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'i_par';
    } else if (/(?:^|[\s(（])(?:I_?9|I_?⊥)\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'i_perp';
    } else if (/(?:^|[\s(（])I_?[aA]\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'i_a';
    } else if (/(?:^|[\s(（])I_?[bB]\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'i_b';
    } else if (/(?:^|[\s(（])I_?[cC]\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'i_c';
    } else if (/(?:^|[\s(（])β\s*[=为]?\s*$/.test(symTail) && /硫酸钡|漫反射|标样|标准样品|散射损耗|积分球/.test(win)) {
      symbolHint = 'eta_std';
    } else if (/(?:^|[\s(（])[Yy]\s*[=为]?\s*$/.test(symTail) && /像点间距|像间距|自准直|平行差/.test(win)) {
      symbolHint = 'y_sep';
    } else if (/(?:^|[\s(（])b\s*[=为]?\s*$/.test(symTail) && /线宽|分辨力|分辨率/.test(win)) {
      symbolHint = 'b_line';
    } else if (/(?:^|[\s(（])m\s*[=为]\s*$/.test(symTail) && !unitToken) {
      symbolHint = 'm_ord';
    } else if (/(?:^|[\s(（])n\s*[=为]?\s*$/.test(symTail) && /(?:次数|样本|测量|重复)/.test(win)) {
      symbolHint = 'n_cnt';
    } else if (/(?:^|[\s(（])k\s*[=为]?\s*$/i.test(symTail) && /(?:包含因子|k\s*[=为])/i.test(symTail)) {
      symbolHint = 'k_cov';
    } else if (/(?:^|[\s(（])(?:α|alpha)\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'alpha';
    } else if (
      /(?:^|[\s(（])(n_?[012]?)\s*[=为]?\s*$/.test(symTail) &&
      !/(?:次数|样本|测量|重复)/.test(win)
    ) {
      const nm = symTail.match(/(n_?[012]?)\s*[=为]?\s*$/)!;
      symbolHint = nm[1]!.replace('_', '');
      if (/^n[012]$/.test(symbolHint)) objectLabel = symbolHint;
    } else if (/(?:^|[\s(（])R_?1\s*=\s*R_?2\s*[=为]?\s*$/.test(symTail) || (/(?:^|[\s(（])R\s*[=为]?\s*$/.test(symTail) && (!unitToken || unitToken === '%' || unitToken === 'ppm'))) {
      symbolHint = 'R';
    } else if (/(?:^|[\s(（])R\s*[=为]?\s*$/.test(symTail) && /雷达|LiDAR|测距|探测距离/i.test(win)) {
      symbolHint = 'lidar_r';
    } else if (/(?:^|[\s(（])R_?1\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'R1';
    } else if (/(?:^|[\s(（])R_?2\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'R2';
    } else if (/γ\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'gamma';
    } else if (/(?:应力光系数.*B|(?<!\w)B)\s*[=为]?\s*$/.test(symTail) && /应力/.test(win)) {
      symbolHint = 'B';
    } else if (/u_?B\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'u_B';
    } else if (/u_?A\s*[=为]?\s*$/i.test(symTail)) {
      symbolHint = 'u_A';
    } else if (/θ_?B?\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'theta';
    } else if (/Θ\s*[=为]?\s*$/.test(symTail)) {
      symbolHint = 'Theta';
    }

    let roleHint: string | undefined;
    if (symbolHint === 'theta_drift' || /指向稳定性|指向漂移|漂移角|θ_?drift/i.test(win)) roleHint = 'pointing';
    else if (symbolHint === 'dx' || /质心漂移|质心偏移/.test(win)) roleHint = 'centroid_shift';
    else if (symbolHint === 'dt_tof' || /往返飞行时间|飞行时间|往返时间/.test(win)) roleHint = 'tof';
    else if (symbolHint === 'lidar_r' || (/探测距离|测距/.test(win) && /雷达|LiDAR/i.test(win))) roleHint = 'lidar_range';
    else if (/全角|Θ/.test(win)) roleHint = 'full_angle';
    else if (/半角/.test(win)) roleHint = 'half_angle';
    else if (/d86\.5|d_?\{?86\.5\}?|1\/e(?:\^?2|²)/i.test(win)) roleHint = 'd865';
    else if (/位置差|位移间距|Δx/.test(win)) roleHint = 'delta_x';
    else if (/84%|x_?84|x84/i.test(win)) roleHint = 'x84';
    else if (/16%|x_?16|x16/i.test(win)) roleHint = 'x16';
    else if (/距离束腰|距束腰|轴向距离/.test(win)) roleHint = 'axial';
    else if (/瑞利长度/.test(win)) roleHint = 'rayleigh';
    else if (/圆桶|桶内/.test(win)) roleHint = 'bucket';
    else if (symbolHint === 't_det' || /探测器[^，。；\n]{0,8}响应时间/i.test(win)) roleHint = 'det';
    else if (symbolHint === 't_osc' || /示波器[^，。；\n]{0,8}上升时间/i.test(win)) roleHint = 'osc';
    else if (/系统(?:自身)?响应时间|系统响应|τ_?sys/i.test(win)) roleHint = 'sys';
    else if (/自相关(?:迹|信号|半高全宽)?|τ_?ac/i.test(win)) roleHint = 'autocorr';
    else if (symbolHint === 't_meas' || /被检|实测|示值|仪器测得|测得脉宽|τ_?meas/i.test(win)) roleHint = 'meas';
    else if (/线性拟合|拟合预期|拟合值|P_?fit/i.test(win)) roleHint = 'fit';
    else if (/长边|(?<![波长焦点效条])长(?:\s*a)?\s*[为=:]?\s*$/.test(win) && !/划痕/.test(win)) roleHint = 'length_side';
    else if (/短边|(?<![脉线束光带半])宽(?:\s*b)?\s*[为=:]?\s*$/.test(win)) roleHint = 'width_side';
    else if (/\bMPE\b|最大允许照射量/i.test(win)) roleHint = 'mpe';
    else if (/光密度|\bOD\b\s*[=为]?$/i.test(win)) roleHint = 'od';
    else if (/激发(?:光)?波长|泵浦波长|入射(?:激光)?波长|λ_?0/i.test(win)) roleHint = 'laser';
    else if (/斯托克斯|拉曼散射(?:光)?波长|散射(?:光)?波长|λ_?s/i.test(win)) roleHint = 'stokes';
    else if (symbolHint === 'tau1' || /原脉宽|初始脉宽|脉宽从/i.test(win)) roleHint = 'tau1';
    else if (symbolHint === 'tau2' || /新脉宽|目标脉宽|缩放至脉宽|变换至.*脉宽/i.test(win)) roleHint = 'tau2';
    else if (/照射时间|暴露时间|防护时间|T_?exp/i.test(win)) roleHint = 'exposure_time';
    else if (!/衰荡|光子寿命/.test(win) && /(?:脉宽|脉冲宽度)\s*τ?\s*[=为:：]?\s*$|(?<![a-zA-Z_])τ\s*[=为]\s*$/.test(symTail)) roleHint = 'pulse_width';
    else if (symbolHint === 'H1' || /原损伤阈值|初始损伤阈值/i.test(win)) roleHint = 'fluence_1';
    else if (symbolHint === 'H2' || /目标损伤阈值|新损伤阈值|损伤阈值提高至/i.test(win)) {
      roleHint = 'fluence_2';
      objectLabel = 'fluence_2';
    }
    else if (symbolHint === 'i_par' || /光电接收器\s*11|平行偏振/.test(win)) roleHint = 'wp_par';
    else if (symbolHint === 'i_perp' || /光电接收器\s*9|垂直偏振/.test(win)) roleHint = 'wp_perp';
    else if (symbolHint === 'i_a' || (/空测|背景光强/.test(win) && /散射|积分球/.test(win))) roleHint = 'scat_bg';
    else if (symbolHint === 'i_b' || (/被测(?:元件|样品)/.test(win) && /光强/.test(win))) roleHint = 'scat_sample';
    else if (symbolHint === 'i_c' || (/(?:标准样品|标样)/.test(win) && /光强/.test(win))) roleHint = 'scat_std';
    else if (symbolHint === 'eta_std' || /(?:标样|标准样品|硫酸钡|漫反射)[^，。；\n]{0,16}(?:散射损耗|η|β)|散射损耗\s*[ηβ]\s*[=为]?\s*$/.test(win)) roleHint = 'scat_std_loss';
    else if (symbolHint === 'y_sep' || /像点间距|像间距|自准直像[^，。；\n]{0,6}间距/.test(win)) roleHint = 'image_sep';
    else if (symbolHint === 'b_line' || /极限线宽|图形线宽|分辨率板[^，。；\n]{0,6}线宽/.test(win)) roleHint = 'line_width';
    else if (/条纹数|干涉条纹/.test(win) && !unitToken) roleHint = 'fringe_count';
    else if (symbolHint === 'm_ord' || /衍射级次|\d+\s*级(?:\(|（)?m\s*[=为]?\s*$/.test(win)) roleHint = 'order';
    else if (/光栅常数|光栅周期|刻线间距|刻线密度/.test(win)) roleHint = 'grating_period';
    else if (/标称(?:测试)?(?:光斑|参考)?直径/.test(win)) roleHint = 'ref';
    else if (/I_?0|P_?in\b|初始|输入(?:平均)?(?:电|泵浦)?功率|泵浦功率/i.test(win) || (/入射/.test(win) && !/直径|光斑|光束/.test(win))) roleHint = 'in';
    else if (/I_?1|直通|基准/.test(win)) roleHint = 'ref';
    else if (/总输出功率|总功率/.test(win)) roleHint = 'total';
    else if (/I_?2|P_?out\b|双反射|两次反射|(?:激光)?输出(?:平均|激光)?功率|输出功率/i.test(win)) roleHint = 'out';
    else if (/峰值功率|P_?peak/i.test(win)) roleHint = 'peak';
    else if (/背景(?:底噪|光)?功率|基底功率|P_?bg/i.test(win)) roleHint = 'bg';
    else if (/(?:保留因子|衰减因子)\s*F?\s*[=为]?$/i.test(symTail) || (/(?:^|[\s，,;；])F\s*[=为]\s*$/.test(symTail) && !/精细度/.test(win))) roleHint = 'factor';
    else if (/自由光谱区|自由光谱程|\bFSR\b/i.test(win)) roleHint = 'fsr';
    else if (/半峰全宽|\bFWHM\b/i.test(win)) roleHint = 'fwhm';
    else if (symbolHint === 'tau0' || (/空腔/.test(win) && /衰荡时间/.test(win))) roleHint = 'ringdown_empty';
    else if (/(?:放入|插入|有样|待测镜)[^，。；\n]{0,10}衰荡时间/.test(win)) roleHint = 'ringdown_sample';
    else if (/衰荡时间/.test(win)) roleHint = 'ringdown';
    else if (/表面面形|面形误差|Δh/i.test(win)) roleHint = 'surface_err';
    else if (symbolHint === 'loss' || (/(?:单界面)?损耗\s*L?\s*[=为]?$/.test(symTail) && !unitToken)) roleHint = 'loss';
    else if (/A类(?:相对|标准)?不确定度|\bu_?A\b/i.test(win)) roleHint = 'ua';
    else if (/B类(?:相对|标准)?不确定度|\bu_?B\b/i.test(win)) roleHint = 'ub';
    else if (/合成(?:相对|标准)?不确定度|\bu_?c\b/i.test(win)) roleHint = 'combined_u';
    else if (/(?:相对)?扩展不确定度|\bU_?ext\b/i.test(win)) roleHint = 'expanded_u';
    else if (/平均响应|平均值|均值/.test(win)) roleHint = 'avg';
    else if (/标准参考|标准值|标准功率|P_?ref/i.test(win)) roleHint = 'std';
    else if (symbolHint === 'k_cov' || /包含因子|\bk\s*[=为]?$/i.test(symTail)) roleHint = 'k_cov';
    else if (/标准偏差|\bs\s*[=为]?$/.test(symTail)) roleHint = 'std_dev';
    else if (symbolHint === 'n_cnt' || /测量次数|重复次数|\bn\s*[=为]?$/.test(symTail)) roleHint = 'sample_n';
    else if (/检偏器.*转角|补偿转角|消光.*角|γ/.test(win)) roleHint = 'analyzer';
    else if (/波前.*RMS|波前像差|σ_w/i.test(win)) roleHint = 'wavefront_rms';
    else if (/反射波前|透射波前|波前误差|ΔW/i.test(win)) roleHint = 'wavefront';
    else if (/内部损耗系数|损耗系数|α/i.test(win)) roleHint = 'loss_coeff';
    else if (/腔长/.test(win)) roleHint = 'cavity';
    else if (symbolHint === 'R1') roleHint = 'R1';
    else if (symbolHint === 'R2') roleHint = 'R2';
    else if (symbolHint === 'R' || /反射率/.test(win)) roleHint = 'reflect';
    else if (/透射率|透过率|\bT\s*[=为]?$/.test(win)) roleHint = 'transmit';
    else if (/实际/.test(win)) roleHint = 'real';
    else if (/理想/.test(win)) roleHint = 'ideal';
    else if (/最大|P_?max|I_?max/i.test(win)) roleHint = 'max';
    else if (/最小|P_?min|I_?min/i.test(win)) roleHint = 'min';
    else if (symbolHint === 'u' || (win.lastIndexOf('物距') > win.lastIndexOf('像距') && /物距/.test(win))) roleHint = 'object';
    else if (symbolHint === 'v' || /像距/.test(win)) roleHint = 'image';
    else if (/焦面|焦平面|d_?f\b|w_?f\b|ω_?f\b/i.test(win)) roleHint = 'focal';
    else if (!/(?:占空比|duty)/i.test(win) && /通光口径|有效口径|入瞳.*口径|孔径.*\bD\b|\bD\s*[=为]\s*$/.test(symTail)) roleHint = 'aperture';
    else if (/(?:束腰|光阑半宽|束腰半宽|ω_?0|w_?0|d_?0)/i.test(win)) roleHint = 'waist';

    if (symbolHint && /^S[0-3]$/.test(symbolHint)) {
      roleHint = symbolHint;
    } else if (symbolHint === 'd0' || symbolHint === 'w0') {
      roleHint = 'waist';
    } else if (symbolHint === 'dz') {
      roleHint = 'propagated';
    } else if (symbolHint === 'dW') {
      roleHint = 'wavefront';
    } else if (symbolHint === 'dh') {
      roleHint = 'surface_err';
    }

    let kinds: string[] = [];
    if (symbolHint === 'w0' || symbolHint === 'wf') {
      kinds = ['radius'];
    } else if (symbolHint === 'd0' || symbolHint === 'df' || symbolHint === 'D' || symbolHint === 'dz') {
      kinds = ['diameter'];
    } else if (symbolHint === 'f') {
      kinds = ['focal_length'];
    } else if (symbolHint === 'u' || symbolHint === 'v' || symbolHint === 'l_thick' || symbolHint === 'dx' || symbolHint === 'lidar_r') {
      kinds = ['distance'];
    } else if (symbolHint === 'dt_tof') {
      kinds = ['time'];
    } else if (symbolHint === 'theta_drift') {
      kinds = ['angle'];
    } else if (symbolHint === 'duty' || symbolHint === 'loss' || symbolHint === 'n_cnt' || symbolHint === 'k_cov') {
      kinds = ['dimensionless'];
    } else if (symbolHint && /^S[0-3]$/.test(symbolHint)) {
      kinds = ['power'];
    } else if (symbolHint === 'P_max' || symbolHint === 'P_min' || symbolHint === 'P_ref' || symbolHint === 'P_peak' || symbolHint === 'P_bg' || symbolHint === 'P_fit') {
      kinds = ['power'];
    } else if (symbolHint === 't_meas' || symbolHint === 't_sys' || symbolHint === 't_det' || symbolHint === 't_osc' || symbolHint === 'tau0' || symbolHint === 't_ac' || symbolHint === 'tau1' || symbolHint === 'tau2') {
      kinds = ['time'];
    } else if (symbolHint === 'eta_std') {
      kinds = ['dimensionless'];
    } else if (symbolHint === 'H1' || symbolHint === 'H2') {
      kinds = ['fluence'];
    } else if (symbolHint === 'lam0' || symbolHint === 'lams') {
      kinds = ['wavelength'];
    } else if (symbolHint === 'dh' || symbolHint === 'dW') {
      kinds = ['distance'];
    } else if (symbolHint === 'alpha') {
      kinds = ['wavenumber'];
    } else if (symbolHint === 'i_par' || symbolHint === 'i_perp' || symbolHint === 'i_a' || symbolHint === 'i_b' || symbolHint === 'i_c') {
      kinds = ['power'];
    } else if (symbolHint === 'y_sep' || symbolHint === 'b_line') {
      kinds = ['distance'];
    } else if (symbolHint === 'm_ord') {
      kinds = ['dimensionless'];
    } else if (symbolHint && /^n[012]?$/.test(symbolHint)) {
      kinds = ['refractive_index'];
    } else if (symbolHint === 'R' || symbolHint === 'R1' || symbolHint === 'R2') {
      kinds = ['dimensionless'];
    } else if (symbolHint === 'gamma') {
      kinds = ['angle'];
    } else if (symbolHint === 'B') {
      kinds = ['stress_optic_const'];
    } else {
      if (/(?:波长|λ)/.test(win)) kinds.push('wavelength');
      if (/(?:束腰直径|光束直径|输出孔径|光腔.*孔径|孔径|直径|d86\.5)/i.test(win)) kinds.push('diameter');
      if (/(?:束腰半径|束腰半宽|光阑半宽|光斑半径|焦面.*半径)/.test(win)) kinds.push('radius');
      if (/(?:焦距)/.test(win)) kinds.push('focal_length');
      if (/(?:光程差|δ)/.test(win)) kinds.push('optical_path_diff');
      if (/(?:物距|像距|厚度|腔长|瑞利长度|轴向距离|距束腰|(?<!多)位置|位移差|波前|面形|表面误差|光栅常数|光栅周期|刻线间距|长边|短边|距离|路程|位移|(?<![波长焦点效脉线束半])[长宽]\s*[ab]?\s*[为=:]?\s*$)/.test(win)) kinds.push('distance');
      if (/(?:发散角|束散角|入射角|补偿转角|消光.*角|闪耀角|利特罗角|指向.*角|漂移角|角度|γ)/.test(win)) kinds.push('angle');
      if (/(?:输出功率|平均功率|峰值功率|泵浦功率|输入功率|功率|I_?[012]|I_?max|I_?min)/i.test(win)) kinds.push('power');
      if (/(?:重复频率|重频|自由光谱区|自由光谱程|半峰全宽|\bFSR\b|\bFWHM\b|每秒振动|频率)/i.test(win)) kinds.push('frequency');
      if (/(?:单脉冲能量|脉冲能量|能量)/.test(win)) kinds.push('energy');
      if (/(?:相速度|速度)/.test(win)) kinds.push('speed');
      if (/(?:加速度)/.test(win)) kinds.push('acceleration');
      if (/(?:水流量|质量流量|流量)/.test(win)) kinds.push('mass_flow');
      if (/(?<!光束)(?:质量)/.test(win)) kinds.push('mass');
      if (/(?:折射率)/.test(win)) kinds.push('refractive_index');
      if (/(?:衰荡时间|脉宽|脉冲宽度|上升时间|系统响应|暴露时间|防护时间|时间|行驶)/.test(win)) kinds.push('time');
      if (/(?:温升|温度变化|ΔT)/.test(win)) kinds.push('temperature_diff');
      if (/(?:比热容|比热)/.test(win)) kinds.push('specific_heat');
      if (/(?:电压)/.test(win)) kinds.push('voltage');
      if (/(?:电流)/.test(win)) kinds.push('current');
      if (/(?:电阻)/.test(win)) kinds.push('resistance');
      if (/(?:电容)/.test(win)) kinds.push('capacitance');
      if (/(?:阈值增益|损耗系数|波数|拉曼频移|\bα\b|cm\^-1|m\^-1)/.test(win)) kinds.push('wavenumber');
      if (/(?:\bMPE\b|最大允许照射量|能量密度|损伤阈值)/i.test(win)) kinds.push('fluence');
      if (/(?:线功率密度)/.test(win)) kinds.push('linear_power_density');
      if (/(?:\bMPE\b|最大允许照射量|辐照度|(?<!线)功率密度|峰值光强)/i.test(win)) kinds.push('irradiance');
      if (/(?:应力光系数|\bB\b)/.test(win)) kinds.push('stress_optic_const');
      if (/(?:压应力|应力|\bP\b)/.test(win)) kinds.push('stress');
      if (/(?:光束参数乘积|\bBPP\b)/i.test(win)) kinds.push('bpp');
      if (/(?:面积)/.test(win)) kinds.push('area');
      if (/(?:光束质量|M\^?2|M²)/.test(win)) kinds.push('m2_factor');
      if (/(?:保留因子|衰减因子|单界面损耗|菲涅尔损耗|损耗|透过率|透射率|反射率|衍射级次|级次|脉冲数|占空比|桶中功率|\bPIB\b|偏振消光比|消光比|\bPER\b|效率|不确定度|包含因子|标准偏差|测量次数|重复次数|光密度|\bOD\b|\bF\b\s*[=为]|\bL\b\s*[=为]|\bm\b\s*[=为]|\bT\b\s*[=为]|\bD\b\s*[=为]|\bR_?[12]?\b\s*[=为]|\bk\b\s*[=为]|\bn\b\s*[=为]|u_?[ABc]|\bs\b\s*[=为])/.test(win)) kinds.push('dimensionless');
    }
    if (unitToken === 'dB' || unitToken === 'ppm') {
      kinds = ['dimensionless'];
    } else if (unitToken === 'Å') {
      kinds = ['wavelength'];
    } else if (unitToken === 'eV' || unitToken === 'meV' || unitToken === 'keV') {
      kinds = ['energy'];
    } else if (kinds.includes('m2_factor') && /(?:桶中功率|\bPIB\b)/i.test(win)) {
      kinds = ['dimensionless'];
    }

    if (unitToken) {
      const unitDef = this.unitRegistry.resolve(unitToken);
      if (unitDef) {
        const compatible = new Set<string>();
        for (const qk of this.pack.quantityKinds) {
          if (
            dimensionEquals(qk.dimension, unitDef.dimension) &&
            qk.semanticCategory === unitDef.semanticCategory
          ) {
            compatible.add(qk.kindId);
          }
        }
        // 严格过滤掉与单位量纲/语义类别不兼容的候选量种
        kinds = kinds.filter((k) => compatible.has(k));
        if (kinds.length === 0) {
          // 常见光学/激光亚微米与纳米单位（nm/μm/pm）无明确前缀时优先归为波长，避免污染孔径/焦距
          if (unitDef.unitId === 'nm' || unitDef.unitId === 'um' || unitDef.unitId === 'pm') {
            kinds = ['wavelength'];
          } else {
            kinds = Array.from(compatible);
          }
        }
      }
    }

    return {
      kindCandidates: Array.from(new Set(kinds)),
      referenceMedium,
      roleHint,
      symbolHint,
      objectLabel,
    };
  }

  parse(text: string, overrides?: UserOverrides): QueryFacts {
    const normalized = normalizePromptText(text);
    const facts: QueryFact[] = [];
    const targetKindIds = new Set<string>();
    const conceptTerms = new Set<string>();
    const contextTags = new Set<string>();
    const negations: Array<{ term: string; span: { start: number; end: number; rawText: string } }> = [];

    // 1. 抽取概念词与学科情境
    for (const term of CONTEXT_CONCEPT_TERMS) {
      if (normalized.includes(term) || text.includes(term)) {
        conceptTerms.add(term);
      }
    }
    for (const exp of SYNONYM_CONCEPT_EXPANSIONS) {
      if (exp.pattern.test(normalized) || exp.pattern.test(text)) {
        for (const t of exp.addTerms) {
          conceptTerms.add(t);
        }
      }
    }
    for (const alias of this.pack.aliases) {
      if (normalized.includes(alias.term) || text.includes(alias.term)) {
        conceptTerms.add(alias.term);
        if (alias.contextTag) contextTags.add(alias.contextTag);
      }
    }

    // 2. 抽取否定作用域（如“不可忽略”“忽略”“不考虑”）
    const negRegex = /(不可忽略|不能忽略|忽略|不考虑)([^，。；,.;]*)/g;
    let negMatch: RegExpExecArray | null;
    while ((negMatch = negRegex.exec(normalized)) !== null) {
      negations.push({
        term: negMatch[0],
        span: {
          start: negMatch.index,
          end: negMatch.index + negMatch[0].length,
          rawText: negMatch[0],
        },
      });
    }

    // 3. 提取求解目标句段（覆盖各类考试与口语化问法）
    const targetClauses: Array<{ clause: string; start: number; end: number }> = [];
    const targetClauseRegex =
      /(?:求|计算|试求|算出|算一下|推算|推导|反推|反算|确定|估算|评估|请问|问[:：]?|选择(?:合适)?|则(?![\d])|为多少|是多少|有多大|多大|几级|等于多少|多少)([^，。；,\n]*)|([^，。；,\n]+?)(?:为多少|是多少|有多大|等于多少|多少[？?]?|(?:约?为|等于)\s*\()/g;
    let tcMatch: RegExpExecArray | null;
    while ((tcMatch = targetClauseRegex.exec(normalized)) !== null) {
      const clause = tcMatch[0];
      targetClauses.push({
        clause,
        start: tcMatch.index,
        end: tcMatch.index + clause.length,
      });
    }
    // 支持“求：(1) ...；(2) ...；(3) ...。”或“计算：① ...；② ...”类分号分隔的多小问目标列表（遇简述/判定等概念问止步）
    const numberedTargetListRegex =
      /(?:求|计算|试求|算出|推算|确定)\s*[:：]?\s*((?:\(1\)|①|1[、.])[^。\n]+)/g;
    let ntMatch: RegExpExecArray | null;
    while ((ntMatch = numberedTargetListRegex.exec(normalized)) !== null) {
      const rawList = ntMatch[1]!;
      const parts = rawList.split(/[；;]/);
      let cursor = ntMatch.index;
      for (const p of parts) {
        const trimmed = p.trim();
        if (!trimmed) continue;
        if (/(?:简述|说明|为何|为什么|比较|对比|判定|简答|写出|阐述|分析|讨论)/.test(trimmed)) {
          break;
        }
        targetClauses.push({
          clause: trimmed,
          start: cursor,
          end: cursor + trimmed.length,
        });
        cursor += p.length + 1;
      }
    }

    for (const tc of targetClauses) {
      // 将多目标子句按“、/和/以及/及/与/,/，”拆分，避免长句只匹配出单个目标并准确统计同量种出现次数
      const subParts = tc.clause.split(/(?:[、,，]|以及|和|及|与)/).filter((s) => s.trim().length > 0);
      const segments = subParts.length > 1 ? subParts : [tc.clause];

      for (const seg of segments) {
        const addedKeysForSeg = new Set<string>();
        for (const mapping of TARGET_PHRASE_MAP) {
          if (mapping.pattern.test(seg)) {
            const key = `${mapping.kindId}::${mapping.label}`;
            if (addedKeysForSeg.has(key)) continue;
            addedKeysForSeg.add(key);
            targetKindIds.add(mapping.kindId);
            facts.push({
              factId: `fact-target-${facts.length + 1}`,
              span: { start: tc.start, end: tc.end, rawText: seg.trim() },
              kindCandidates: [mapping.kindId],
              isTarget: true,
              state: 'resolved',
              source: FACT_SOURCE.PROMPT,
            });
          }
        }
      }
    }

    // 若整句为纯描述短句（如“每秒振动多少次”）但无“求”字，也识别目标
    if (targetKindIds.size === 0) {
      if (/每秒振动多少次/.test(normalized)) {
        targetKindIds.add('frequency');
        conceptTerms.add('每秒振动多少次');
      }
    }

    // 用户临时覆盖目标量
    if (overrides?.targetKindId) {
      targetKindIds.clear();
      targetKindIds.add(overrides.targetKindId);
    }

    // 3.5 提取逗号/顿号分隔的多值实验数据序列（如 24.8, 25.1, 24.9... μs），防止被误截断
    const isBeamFit = /双曲线|双曲拟合|ABC\s*拟合/i.test(normalized);
    const dataSeries = readCourseTableRows(text, isBeamFit, this.unitRegistry);
    const seriesSpans: Array<{ start: number; end: number }> = [];
    const seriesRegex = new RegExp(
      `([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:\\s*[,，、]\\s*[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)){2,})\\s*(${UNIT_ALTERNATION})?`,
      'g',
    );
    let serMatch: RegExpExecArray | null;
    while ((serMatch = seriesRegex.exec(normalized)) !== null) {
      const numsText = serMatch[1]!;
      const values = numsText
        .split(/[,，、]/)
        .map((s) => Number(s.trim()))
        .filter((v) => Number.isFinite(v));
      if (values.length < 3) continue;

      const serStart = serMatch.index;
      const serEnd = serStart + serMatch[0].length;
      const serPrefix = normalized.slice(Math.max(0, serStart - 32), serStart);
      const serUnit = serMatch[2]?.trim();
      let label = 'series';
      if (/衰荡时间/.test(serPrefix)) label = 'crds_tau';
      else if (isBeamFit && /(?:位置|坐标|\bz)\s*z?\s*(?:[=:：]|为)?\s*$/i.test(serPrefix)) label = 'beam_z';
      else if (isBeamFit && /(?:光斑直径|束宽|\bd)\s*d?\s*(?:[=:：]|为)?\s*$/i.test(serPrefix)) label = 'beam_d';
      else if (/功率|读数/.test(serPrefix)) label = 'power_series';
      else if (/波长/.test(serPrefix)) label = 'wavelength_series';
      const beamUnit = (label === 'beam_z' || label === 'beam_d') && serUnit
        ? this.unitRegistry.resolve(serUnit)
        : undefined;

      dataSeries.push({
        label,
        unit: beamUnit?.canonicalUnitId === 'm' ? 'm' : serUnit,
        values: beamUnit?.canonicalUnitId === 'm' ? values.map((v) => v * beamUnit.scaleToCanonical) : values,
        rawText: serMatch[0],
      });
      seriesSpans.push({ start: serStart, end: serEnd });

      // 若为衰荡时间序列，自动注入均值事实以便直通 CRDS 公式
      if (label === 'crds_tau' && serUnit) {
        const meanVal = values.reduce((a, b) => a + b, 0) / values.length;
        const convMean = this.unitRegistry.convertToCanonical(meanVal, serUnit);
        if (convMean.ok) {
          facts.push({
            factId: `fact-val-${facts.length + 1}`,
            span: { start: serStart, end: serEnd, rawText: `${meanVal.toPrecision(5)} ${serUnit} (均值)` },
            kindCandidates: ['time'],
            roleHint: 'ringdown',
            numericValue: meanVal,
            rawUnit: serUnit,
            canonicalValue: convMean.canonicalValue,
            canonicalUnitId: convMean.canonicalUnitId,
            state: 'resolved',
            source: FACT_SOURCE.RULE_INFERRED,
          });
        }
      }
    }

    // 3.5b 提取双曲线成对测点写法（如 “z = -200 mm 时 D = 1.44 mm，z = 0 mm 时 D = 0.80 mm ...”）
    if (isBeamFit && !(dataSeries.some((s) => s.label === 'beam_z') && dataSeries.some((s) => s.label === 'beam_d'))) {
      const pairRegex =
        /z\s*[=为:：]?\s*([+-]?\d+(?:\.\d+)?)\s*(mm|cm|m|μm|um)?[^，。；;\n]{0,12}(?:D|d)\s*[=为:：]?\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|μm|um)/g;
      const zVals: number[] = [];
      const dVals: number[] = [];
      const pairSpans: Array<{ start: number; end: number }> = [];
      let pm: RegExpExecArray | null;
      while ((pm = pairRegex.exec(normalized)) !== null) {
        const zv = Number(pm[1]);
        const dv = Number(pm[3]);
        const zu = pm[2] ?? pm[4]!;
        const du = pm[4]!;
        const zc = this.unitRegistry.convertToCanonical(zv, zu);
        const dc = this.unitRegistry.convertToCanonical(dv, du);
        if (zc.ok && dc.ok && dc.canonicalValue > 0) {
          zVals.push(zc.canonicalValue);
          dVals.push(dc.canonicalValue);
          pairSpans.push({ start: pm.index, end: pm.index + pm[0].length });
        }
      }
      if (zVals.length >= 3) {
        dataSeries.push(
          { label: 'beam_z', unit: 'm', values: zVals, rawText: `z=[${zVals.length} points]` },
          { label: 'beam_d', unit: 'm', values: dVals, rawText: `D=[${dVals.length} points]` },
        );
        seriesSpans.push(...pairSpans);
      }
    }

    // 3.6 提取光栅刻线密度（如 600 线/mm、1200 lines/mm）自动换算为光栅常数 d = 1 / 密度 (m)
    const grateDensityRegex = /(\d+(?:\.\d+)?)\s*(?:线|刻线|lines?)\s*\/\s*(mm|cm|m)\b/gi;
    let gdMatch: RegExpExecArray | null;
    while ((gdMatch = grateDensityRegex.exec(normalized)) !== null) {
      const nLines = Number(gdMatch[1]);
      const baseUnit = gdMatch[2]!.toLowerCase();
      if (!Number.isFinite(nLines) || nLines <= 0) continue;
      const unitScaleToM = baseUnit === 'mm' ? 1e-3 : baseUnit === 'cm' ? 1e-2 : 1;
      const periodM = unitScaleToM / nLines;
      seriesSpans.push({ start: gdMatch.index, end: gdMatch.index + gdMatch[0].length });
      facts.push({
        factId: `fact-val-${facts.length + 1}`,
        span: { start: gdMatch.index, end: gdMatch.index + gdMatch[0].length, rawText: gdMatch[0] },
        kindCandidates: ['distance'],
        roleHint: 'grating_period',
        numericValue: periodM,
        rawUnit: 'm',
        canonicalValue: periodM,
        canonicalUnitId: 'm',
        state: 'resolved',
        source: FACT_SOURCE.RULE_INFERRED,
      });
    }

    // 3.7 提取矩形尺寸乘积写法（如 25 mm × 10 mm、40×20 mm），自动绑定长边与短边角色
    if (/矩形|长方形|窗口|零件|玻璃|元件|镜片|等效圆?直径|麻点|划痕|表面质量/.test(normalized)) {
      const rectDimRegex =
        /(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)?\s*[×xX*]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|毫米|厘米|米)(?=$|[\s,，。；;、）)\]}]|[^a-zA-Z0-9_])/g;
      let rdMatch: RegExpExecArray | null;
      while ((rdMatch = rectDimRegex.exec(normalized)) !== null) {
        const v1 = Number(rdMatch[1]);
        const u2 = rdMatch[4]!;
        const u1 = rdMatch[2] ?? u2;
        const v2 = Number(rdMatch[3]);
        if (!Number.isFinite(v1) || !Number.isFinite(v2) || v1 <= 0 || v2 <= 0) continue;
        const c1 = this.unitRegistry.convertToCanonical(v1, u1);
        const c2 = this.unitRegistry.convertToCanonical(v2, u2);
        if (!c1.ok || !c2.ok) continue;
        const spanStart = rdMatch.index;
        const spanEnd = spanStart + rdMatch[0].length;
        seriesSpans.push({ start: spanStart, end: spanEnd });
        const firstIsLong = c1.canonicalValue >= c2.canonicalValue;
        const sides = [
          {
            val: v1,
            rawUnit: c1.originalUnitSymbol,
            canonicalValue: c1.canonicalValue,
            canonicalUnitId: c1.canonicalUnitId,
            rawText: `${rdMatch[1]} ${u1}`,
            roleHint: firstIsLong ? 'length_side' : 'width_side',
          },
          {
            val: v2,
            rawUnit: c2.originalUnitSymbol,
            canonicalValue: c2.canonicalValue,
            canonicalUnitId: c2.canonicalUnitId,
            rawText: `${rdMatch[3]} ${u2}`,
            roleHint: firstIsLong ? 'width_side' : 'length_side',
          },
        ];
        for (const side of sides) {
          facts.push({
            factId: `fact-val-${facts.length + 1}`,
            span: { start: spanStart, end: spanEnd, rawText: side.rawText },
            kindCandidates: ['distance'],
            roleHint: side.roleHint,
            numericValue: side.val,
            rawUnit: side.rawUnit,
            canonicalValue: side.canonicalValue,
            canonicalUnitId: side.canonicalUnitId,
            negated: false,
            state: 'resolved',
            source: FACT_SOURCE.PROMPT,
          });
        }
      }
    }

    // 4. 提取“数值 + 单位”物理量事实（跳过数据序列区间、“第10章”、“表1”、“355 nm 连续工作”等非目标参数）
    let numMatch: RegExpExecArray | null;
    NUMBER_WITH_UNIT_REGEX.lastIndex = 0;
    while ((numMatch = NUMBER_WITH_UNIT_REGEX.exec(normalized)) !== null) {
      const start = numMatch.index;
      const end = start + numMatch[0].length;
      if (seriesSpans.some((sp) => start >= sp.start && end <= sp.end)) {
        continue;
      }

      const rawNumStr = numMatch[1]!;
      const rawUnitStr = numMatch[2]?.trim();
      const numVal = Number(rawNumStr);
      if (!Number.isFinite(numVal)) continue;

      const rawPrefix = normalized.slice(Math.max(0, start - 32), start);
      const lastPunctIdx = Math.max(
        rawPrefix.lastIndexOf('，'),
        rawPrefix.lastIndexOf('。'),
        rawPrefix.lastIndexOf('；'),
        rawPrefix.lastIndexOf('、'),
        rawPrefix.lastIndexOf(','),
        rawPrefix.lastIndexOf(';'),
        rawPrefix.lastIndexOf('：'),
        rawPrefix.lastIndexOf(':'),
      );
      const prefix = lastPunctIdx >= 0 ? rawPrefix.slice(lastPunctIdx + 1) : rawPrefix;

      const rawSuffix = normalized.slice(end, Math.min(normalized.length, end + 12));
      const nextPunctMatch = rawSuffix.search(/[，。；、,;：:]/);
      const suffix = nextPunctMatch >= 0 ? rawSuffix.slice(0, nextPunctMatch) : rawSuffix;

      // 跳过紧贴字母/希腊符号后面的角标/下标数字（如 d86.5、M2、I1、I2、n1、R1、ω0、S0 等）
      const charBeforeNum = start > 0 ? normalized[start - 1]! : '';
      if (/[a-zA-Z_ωλθΘτγΔ]/.test(charBeforeNum)) {
        continue;
      }

      // 跳过纯序号/章节/纯无单位标号（除非紧邻已知量名或符号赋值，如“n1 = 1.0”、“R1 = R2 = 0.99”、“OD=4”）
      let inferredUnit = rawUnitStr;
      if (!rawUnitStr) {
        const isParamEq =
          /(?:折射率\s*n_?[012]?|n_?[012]?\s*|脉冲数\s*S?|损耗\s*L?|倍|保留因子\s*F?|衰减因子\s*F?|精细度\s*F?|F|透过率\s*T?|透射率\s*T?|反射率\s*(?:R_?[12]?)?|R_?[12]?(?:\s*=\s*R_?2)?|(?:衍射级次|级次|条纹数)\s*[mM]?|[mM]\s*|占空比\s*D?|(?:桶中功率(?:占比)?\s*)?PIB|电光效率\s*η?|转换效率\s*η?|散射损耗\s*[ηβ]?|β|包含因子\s*k?|测量次数\s*n?|重复次数\s*n?|次数\s*n?|标准偏差\s*s?|不确定度\s*u_?[ABc]?|光密度\s*OD?|OD|每秒振动|光束质量(?:因子)?\s*(?:M\^?2|M²)?|M\^?2|M²)\s*[=为]\s*$/i.test(
            prefix,
          ) ||
          /(?:折射率\s*n|脉冲数\s*S|光密度\s*OD|M\^?2|M²|倍)\s*$/.test(prefix);
        const isVibPerSec = /每秒振动/.test(prefix) && /^\s*次/.test(suffix);
        if (isVibPerSec) {
          inferredUnit = 'Hz';
        }
        const isDegAfter = /^[°]/.test(suffix);
        if (!isParamEq && !isDegAfter && !isVibPerSec) continue;
      }

      // 忽略标准编号中的年份/编号、“1-on-1”中的“1”，以及刀口法描述中的 84% / 16% 功率百分比点标号
      if (/GB\/T|GJB|ISO|JJG|JJF|表|第|图|-on-/.test(prefix.slice(-8)) || /^-on-/.test(suffix)) {
        continue;
      }
      if (rawUnitStr === '%' && /(?:84|16)$/.test(rawNumStr) && /^\s*(?:处|位置|功率|透过|与|到|至|和)/.test(suffix)) {
        continue;
      }
      // 跳过概念简答问句中的阈值/量级举例百分比（如“为何仅 CRDS 能测 99.99% 以上高反镜”）
      if (rawUnitStr === '%' && /(?:能测|可达|测到|只能|仅|为何|为什么|约)/.test(prefix) && /^\s*(?:以上|以下|左右)/.test(suffix)) {
        continue;
      }

      const effectiveUnit = inferredUnit || '1';
      const unitDef = this.unitRegistry.resolve(effectiveUnit);
      const hints = this.inferContextHints(prefix, inferredUnit);
      const docHasOnlyVacuum =
        /真空/.test(normalized) && !/(?:玻璃|水|介质|晶体)/.test(normalized);
      const resolvedMedium =
        hints.referenceMedium ??
        (docHasOnlyVacuum &&
        (hints.kindCandidates.includes('wavelength') || hints.kindCandidates.includes('frequency'))
          ? 'vacuum'
          : undefined);

      // 忽略 355 nm 这类仅用于确定波段而非代入公式计算的波长（如果后面紧跟“激光器”且已有另一波长或纯作护目镜波段标注）
      if (
        hints.kindCandidates.includes('wavelength') &&
        /^\s*的?\s*(?:调\s*Q|纳秒|皮秒|飞秒|连续|脉冲|紫外|红外|CO2)?\s*(?:激光器|紫外)/.test(suffix) &&
        normalized.includes('OD')
      ) {
        contextTags.add(`${rawNumStr}${effectiveUnit}`);
        continue;
      }

      // 判断是否被否定作用域包裹
      const isNegated = negations.some(
        (n) => start >= n.span.start && end <= n.span.end,
      );

      // 补充：若后续明确写“（半角）”或“(半角)”，覆盖 roleHint；表面疵病麻点直径/划痕长度单独隔离角色，避免串绑光束/束腰直径与矩形长边
      let roleHint = hints.roleHint;
      let kindCandidates = hints.kindCandidates;
      if (/^\s*\(半角\)/.test(suffix)) roleHint = 'half_angle';
      if (/^\s*\(全角\)/.test(suffix)) roleHint = 'full_angle';
      if (unitDef?.canonicalUnitId === 's' && /^\s*(?:的)?\s*(?:照射时间|暴露时间|防护时间)/.test(suffix)) {
        roleHint = 'exposure_time';
      }
      if (!rawUnitStr && /^\s*条\s*(?:干涉)?条纹/.test(suffix)) {
        roleHint = 'fringe_count';
        kindCandidates = ['dimensionless'];
      }
      if (unitDef?.canonicalUnitId === 'm') {
        if (/(?:护目镜|防护镜)/.test(normalized) &&
          (/^\s*(?:的)?原表/.test(suffix) || /(?:标称|参考)(?:光斑)?直径\s*[=为:：]?\s*$/.test(prefix))) {
          roleHint = 'ref';
        } else if (
          /(?:条|划痕)\s*(?:长|长度)?\s*[=为:：]?\s*$/.test(prefix) ||
          (/划痕/.test(prefix) && /长/.test(prefix) && !/麻点\s*直径/.test(prefix)) ||
          /^\s*(?:的)?\s*(?:\d+\s*[#级]|级数|等级|(?:长|短)?划痕)/.test(suffix)
        ) {
          roleHint = 'scratch_length';
          kindCandidates = ['distance'];
        } else if (
          /^\s*(?:的)?\s*麻点/.test(suffix) ||
          /麻点[^，。；;\n]{0,10}直径\s*[=为:：]?\s*$/.test(prefix)
        ) {
          roleHint = 'pit_diameter';
          kindCandidates = ['diameter'];
        }
      }

      if (!unitDef && rawUnitStr) {
        facts.push({
          factId: `fact-val-${facts.length + 1}`,
          span: { start, end, rawText: numMatch[0] },
          kindCandidates,
          roleHint,
          symbolHint: hints.symbolHint,
          objectLabel: hints.objectLabel,
          referenceMedium: hints.referenceMedium,
          numericValue: numVal,
          rawUnit: rawUnitStr,
          negated: isNegated,
          state: 'unit_unknown',
          source: FACT_SOURCE.PROMPT,
        });
        continue;
      }

      const conv = this.unitRegistry.convertToCanonical(numVal, effectiveUnit);
      facts.push({
        factId: `fact-val-${facts.length + 1}`,
        span: { start, end, rawText: numMatch[0] },
        kindCandidates,
        roleHint,
        symbolHint: hints.symbolHint,
        objectLabel: hints.objectLabel,
        referenceMedium: resolvedMedium,
        numericValue: numVal,
        rawUnit: unitDef?.symbol ?? effectiveUnit,
        canonicalValue: conv.ok ? conv.canonicalValue : undefined,
        canonicalUnitId: conv.ok ? conv.canonicalUnitId : undefined,
        negated: isNegated,
        state: kindCandidates.length <= 1 ? 'resolved' : 'ambiguous',
        source: FACT_SOURCE.PROMPT,
      });
    }

    // 若同时给出探测器响应时间 τ_det 与示波器上升时间 τ_osc 且未直接给系统响应时间 τ_sys，自动合成 τ_sys = √(τ_det² + τ_osc²)
    const detTimeFact = facts.find(
      (f) => !f.isTarget && !f.negated && f.roleHint === 'det' && f.canonicalValue !== undefined && f.canonicalUnitId === 's',
    );
    const oscTimeFact = facts.find(
      (f) => !f.isTarget && !f.negated && f.roleHint === 'osc' && f.canonicalValue !== undefined && f.canonicalUnitId === 's',
    );
    const hasSysTimeFact = facts.some((f) => !f.isTarget && !f.negated && f.roleHint === 'sys');
    if (detTimeFact && oscTimeFact && !hasSysTimeFact) {
      const sysVal = Math.hypot(detTimeFact.canonicalValue!, oscTimeFact.canonicalValue!);
      facts.push({
        factId: `fact-val-${facts.length + 1}`,
        span: { start: 0, end: 0, rawText: `τ_sys = √(τ_det² + τ_osc²) = ${sysVal.toExponential(3)} s` },
        kindCandidates: ['time'],
        roleHint: 'sys',
        symbolHint: 't_sys',
        numericValue: sysVal,
        rawUnit: 's',
        canonicalValue: sysVal,
        canonicalUnitId: 's',
        negated: false,
        state: 'resolved',
        source: FACT_SOURCE.RULE_INFERRED,
      });
    }

    return {
      originalText: text,
      normalizedText: normalized,
      targetKindIds: Array.from(targetKindIds),
      facts,
      dataSeries: dataSeries.length > 0 ? dataSeries : undefined,
      conceptTerms: Array.from(conceptTerms),
      contextTags: Array.from(contextTags),
      negations,
    };
  }
}
