/**
 * 规则与词典驱动的中文物理/激光题干解析器（实现 FormulaParser 契约）。
 * 负责文本规范化、目标量识别、数值+单位抽取、角色与介质绑定、否定识别及原文区间保留。
 */
import type {
  FormulaParser,
  QueryFact,
  QueryFacts,
  UserOverrides,
} from '../../contracts/src/interfaces.ts';
import { FACT_SOURCE } from '../../contracts/src/interfaces.ts';
import type { FormulaPack } from '../../contracts/src/models.ts';
import { UnitRegistry, dimensionEquals } from '../../solver/src/units.ts';

const TARGET_PHRASE_MAP: Array<{ pattern: RegExp; kindId: string; label: string }> = [
  { pattern: /(?:每秒振动多少次|振动频率|重复频率|频率)/, kindId: 'frequency', label: '频率' },
  { pattern: /(?:光束质量\s*M\^?2|M2\s*因子|M²\s*因子|光束质量因子|\bM2\b|M²)/, kindId: 'm2_factor', label: 'M²因子' },
  { pattern: /(?:辐亮度|亮度\s*B?)/, kindId: 'brightness', label: '亮度' },
  { pattern: /(?:光密度|\bOD\b|护目镜)/, kindId: 'dimensionless', label: 'OD值' },
  { pattern: /(?:功率密度|辐照度)/, kindId: 'irradiance', label: '辐照度' },
  { pattern: /(?:衍射极限|发散角)/, kindId: 'angle', label: '发散角' },
  { pattern: /(?:艾里斑半径|光斑半径|束腰半径)/, kindId: 'radius', label: '光斑半径' },
  { pattern: /(?:焦距)/, kindId: 'focal_length', label: '焦距' },
  { pattern: /(?:能量密度|激光损伤阈值|损伤阈值)/, kindId: 'fluence', label: '能量密度/损伤阈值' },
  { pattern: /(?:光束参数乘积|\bBPP\b)/, kindId: 'bpp', label: 'BPP' },
  { pattern: /(?:精细度|单片反射率|反射率|消光比|\bPER\b|\bBQ\b|β\s*因子|倍率因子|sinθ₂|sin)/, kindId: 'dimensionless', label: '无量纲比值' },
  { pattern: /(?:峰值功率|平均功率|电功率|功率)/, kindId: 'power', label: '功率' },
  { pattern: /(?:瑞利长度|位移|路程|距离)/, kindId: 'distance', label: '距离/长度' },
  { pattern: /(?:动能)/, kindId: 'energy', label: '动能' },
  { pattern: /(?:相速度|相对速度|速度)/, kindId: 'speed', label: '速度' },
  { pattern: /(?:所受力|合外力|力)/, kindId: 'force', label: '力' },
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
  'mW/cm^2',
  'mW/cm²',
  'kW/cm^2',
  'kW/cm²',
  'W/cm^2',
  'W/cm²',
  'W/m^2',
  'W/m²',
  'mJ/cm^2',
  'mJ/cm²',
  'J/cm^2',
  'J/cm²',
  'J/m^2',
  'J/m²',
  'm/s^2',
  'm/s²',
  'km/h',
  'm/s',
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
  'MW',
  'kW',
  'μW',
  'uW',
  'W',
  'mJ',
  'kJ',
  'μJ',
  'uJ',
  'J',
  'kV',
  'mV',
  'V',
  'mA',
  'A',
  'km',
  'cm',
  'mm',
  'μm',
  'um',
  'nm',
  'pm',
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
  'm',
  's',
  'h',
  'g',
  'N',
  '°',
  '纳米',
  '微米',
  '毫米',
  '厘米',
  '千米',
  '公里',
  '米/秒',
  '米每秒',
  '毫瓦',
  '兆瓦',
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
];

/** 清洗常见 LaTeX 排版片断，保留规范文本与符号 */
export function normalizePromptText(raw: string): string {
  return raw
    .replace(/\u3000/g, ' ')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/×\s*10\^?\{?([+-]?\d+)\}?/g, 'e$1')
    .replace(/\\times\s*10\^\{([+-]?\d+)\}/g, 'e$1')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mu\s*m/g, 'μm')
    .replace(/\\[,;:\s]+/g, ' ')
    .replace(/\^\{\\circ\}|\\circ/g, '°')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\omega/g, 'ω')
    .replace(/\$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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
    objectLabel?: string;
  } {
    const win = prefixWindow;
    let referenceMedium: 'vacuum' | 'medium' | undefined;
    if (/真空/.test(win)) {
      referenceMedium = 'vacuum';
    } else if (/(?:玻璃|水|介质|晶体|空气中)/.test(win)) {
      referenceMedium = 'medium';
    }

    let objectLabel: string | undefined;
    const objMatch = win.match(/(甲|乙|丙|物体\s*[A-Z甲乙12]|[A-B]车?)\s*(?:物体|的|以)?[^。；，]*$/);
    if (objMatch) {
      const tag = objMatch[1]!.replace(/物体|车/g, '').trim();
      if (tag) objectLabel = tag;
    }

    let roleHint: string | undefined;
    if (/全角|Θ/.test(win)) roleHint = 'full_angle';
    else if (/半角/.test(win)) roleHint = 'half_angle';
    else if (/自由光谱区|\bFSR\b/i.test(win)) roleHint = 'fsr';
    else if (/半峰全宽|\bFWHM\b/i.test(win)) roleHint = 'fwhm';
    else if (/实际/.test(win)) roleHint = 'real';
    else if (/理想/.test(win)) roleHint = 'ideal';
    else if (/最大/.test(win)) roleHint = 'max';
    else if (/最小/.test(win)) roleHint = 'min';
    else if (/物距/.test(win)) roleHint = 'object';
    else if (/像距/.test(win)) roleHint = 'image';
    else if (/焦面/.test(win)) roleHint = 'focal';
    else if (/束腰/.test(win)) roleHint = 'waist';

    let kinds: string[] = [];
    if (/(?:波长|λ)/.test(win)) kinds.push('wavelength');
    if (/(?:束腰直径|光束直径|输出孔径|光腔.*孔径|孔径|直径)/.test(win)) kinds.push('diameter');
    if (/(?:束腰半径|光斑半径|焦面.*半径)/.test(win)) kinds.push('radius');
    if (/(?:焦距)/.test(win)) kinds.push('focal_length');
    if (/(?:物距|像距|距离|路程|位移)/.test(win)) kinds.push('distance');
    if (/(?:发散角|入射角|角度)/.test(win)) kinds.push('angle');
    if (/(?:输出功率|平均功率|峰值功率|功率)/.test(win)) kinds.push('power');
    if (/(?:重复频率|自由光谱区|半峰全宽|\bFSR\b|\bFWHM\b|频率)/i.test(win)) kinds.push('frequency');
    if (/(?:单脉冲能量|脉冲能量|能量)/.test(win)) kinds.push('energy');
    if (/(?:相速度|速度)/.test(win)) kinds.push('speed');
    if (/(?:加速度)/.test(win)) kinds.push('acceleration');
    if (/(?:质量)/.test(win)) kinds.push('mass');
    if (/(?:折射率)/.test(win)) kinds.push('refractive_index');
    if (/(?:脉宽|脉冲宽度|时间|行驶)/.test(win)) kinds.push('time');
    if (/(?:电压)/.test(win)) kinds.push('voltage');
    if (/(?:电流)/.test(win)) kinds.push('current');
    if (/(?:电阻)/.test(win)) kinds.push('resistance');
    if (/(?:能量密度|损伤阈值)/.test(win)) kinds.push('fluence');
    if (/(?:辐照度|功率密度)/.test(win)) kinds.push('irradiance');
    if (/(?:脉冲数)/.test(win)) kinds.push('dimensionless');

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

    // 3. 提取求解目标句段（如“求频率”“计算 M2”“选择合适 OD 值”）
    const targetClauses: Array<{ clause: string; start: number; end: number }> = [];
    const targetClauseRegex =
      /(?:求|计算|试求|确定|估算|选择(?:合适)?|则(?![\d])|为多少|是多少)([^，。；,\n]*)|([^，。；,\n]+?)(?:为多少|是多少)/g;
    let tcMatch: RegExpExecArray | null;
    while ((tcMatch = targetClauseRegex.exec(normalized)) !== null) {
      const clause = tcMatch[0];
      targetClauses.push({
        clause,
        start: tcMatch.index,
        end: tcMatch.index + clause.length,
      });
    }

    for (const tc of targetClauses) {
      for (const mapping of TARGET_PHRASE_MAP) {
        if (mapping.pattern.test(tc.clause)) {
          targetKindIds.add(mapping.kindId);
          facts.push({
            factId: `fact-target-${facts.length + 1}`,
            span: { start: tc.start, end: tc.end, rawText: tc.clause },
            kindCandidates: [mapping.kindId],
            isTarget: true,
            state: 'resolved',
            source: FACT_SOURCE.PROMPT,
          });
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

    // 4. 提取“数值 + 单位”物理量事实（跳过“第10章”、“表1”、“355 nm 连续工作”等非目标参数前的修饰）
    let numMatch: RegExpExecArray | null;
    NUMBER_WITH_UNIT_REGEX.lastIndex = 0;
    while ((numMatch = NUMBER_WITH_UNIT_REGEX.exec(normalized)) !== null) {
      const rawNumStr = numMatch[1]!;
      const rawUnitStr = numMatch[2]?.trim();
      const numVal = Number(rawNumStr);
      if (!Number.isFinite(numVal)) continue;

      const start = numMatch.index;
      const end = start + numMatch[0].length;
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

      // 跳过纯序号/章节/纯无单位标号（除非紧邻已知量名，如“折射率 n=1.5”）
      if (!rawUnitStr) {
        const isParamEq = /(?:折射率\s*n?|脉冲数\s*S?|损耗\s*L?|倍)\s*[=为]?\s*$/.test(prefix);
        const isDegAfter = /^[°]/.test(suffix);
        if (!isParamEq && !isDegAfter) continue;
      }

      // 忽略标准编号中的年份/编号或“1-on-1”中的“1”
      if (/GB\/T|GJB|ISO|表|第|图|-on-/.test(prefix.slice(-8)) || /^-on-/.test(suffix)) {
        continue;
      }

      const effectiveUnit = rawUnitStr || '1';
      const unitDef = this.unitRegistry.resolve(effectiveUnit);
      const hints = this.inferContextHints(prefix, rawUnitStr);

      // 忽略 355 nm 这类仅用于确定波段而非代入公式计算的波长（如果后面紧跟“激光器”且已有另一波长或纯作护目镜波段标注）
      if (
        hints.kindCandidates.includes('wavelength') &&
        /^\s*的?\s*(?:激光器|紫外)/.test(suffix) &&
        normalized.includes('OD')
      ) {
        contextTags.add(`${rawNumStr}${effectiveUnit}`);
        continue;
      }

      // 判断是否被否定作用域包裹
      const isNegated = negations.some(
        (n) => start >= n.span.start && end <= n.span.end,
      );

      // 补充：若后续明确写“（半角）”或“(半角)”，覆盖 roleHint
      let roleHint = hints.roleHint;
      if (/^\s*\(半角\)/.test(suffix)) roleHint = 'half_angle';
      if (/^\s*\(全角\)/.test(suffix)) roleHint = 'full_angle';

      if (!unitDef && rawUnitStr) {
        facts.push({
          factId: `fact-val-${facts.length + 1}`,
          span: { start, end, rawText: numMatch[0] },
          kindCandidates: hints.kindCandidates,
          roleHint,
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
        kindCandidates: hints.kindCandidates,
        roleHint,
        objectLabel: hints.objectLabel,
        referenceMedium: hints.referenceMedium,
        numericValue: numVal,
        rawUnit: unitDef?.symbol ?? effectiveUnit,
        canonicalValue: conv.ok ? conv.canonicalValue : undefined,
        canonicalUnitId: conv.ok ? conv.canonicalUnitId : undefined,
        negated: isNegated,
        state: hints.kindCandidates.length <= 1 ? 'resolved' : 'ambiguous',
        source: FACT_SOURCE.PROMPT,
      });
    }

    return {
      originalText: text,
      normalizedText: normalized,
      targetKindIds: Array.from(targetKindIds),
      facts,
      conceptTerms: Array.from(conceptTerms),
      contextTags: Array.from(contextTags),
      negations,
    };
  }
}
