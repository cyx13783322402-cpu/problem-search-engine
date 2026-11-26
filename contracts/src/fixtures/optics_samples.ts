/**
 * 三道光学样题的固定输入与期望输出夹具（对应规划第 4.3 节）。
 * 供 C、D、E、F 在无上游模块时独立开发与对拍验收使用。
 */
import type {
  Candidate,
  QueryFacts,
  SolveResult,
} from '../interfaces.ts';
import type { FormulaPack, FormulaRevision } from '../models.ts';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEED_PACK_PATH = resolve(__dirname, '../../../content/seeds/optics_m0_pack.v1.json');
const COURSE_PACK_PATH = resolve(__dirname, '../../../content/seeds/laser_course_pack.v1.json');

/** 从 content/seeds 读取 M0 光学种子数据包（不可变快照） */
export function loadOpticsSeedPack(): FormulaPack {
  const raw = readFileSync(SEED_PACK_PATH, 'utf8');
  return JSON.parse(raw) as FormulaPack;
}

/** 从 content/seeds 读取完整课程与基础物理种子数据包（含 41 条审校公式与知识卡） */
export function loadLaserCourseSeedPack(): FormulaPack {
  const raw = readFileSync(COURSE_PACK_PATH, 'utf8');
  return JSON.parse(raw) as FormulaPack;
}

export interface OpticsSampleCase {
  caseId: string;
  title: string;
  promptText: string;
  expectedQueryFacts: QueryFacts;
  expectedTopCandidateId: string;
  expectedSolveResult: SolveResult;
  /** 当缺条件题经用户确认后的二次期望结果 */
  followUps?: Record<string, SolveResult>;
}

export const OPTICS_SAMPLE_CASES: OpticsSampleCase[] = [
  {
    caseId: 'optics-complete-vacuum',
    title: '完整题：真空波长求频率',
    promptText: '某单色光的真空波长为 500.0 nm，求频率。',
    expectedTopCandidateId: 'formula-optics-freq-vacuum',
    expectedQueryFacts: {
      originalText: '某单色光的真空波长为 500.0 nm，求频率。',
      normalizedText: '某单色光的真空波长为 500.0 nm，求频率。',
      targetKindIds: ['frequency'],
      conceptTerms: ['单色光', '真空波长', '频率'],
      contextTags: ['光学'],
      negations: [],
      facts: [
        {
          factId: 'fact-wl-vac',
          span: { start: 5, end: 20, rawText: '真空波长为 500.0 nm' },
          kindCandidates: ['wavelength'],
          referenceMedium: 'vacuum',
          numericValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          state: 'resolved',
          source: 'prompt',
        },
        {
          factId: 'fact-target-freq',
          span: { start: 21, end: 24, rawText: '求频率' },
          kindCandidates: ['frequency'],
          isTarget: true,
          state: 'resolved',
          source: 'prompt',
        },
      ],
    },
    expectedSolveResult: {
      status: 'computable',
      formulaId: 'formula-optics-freq-vacuum',
      revisionId: 'rev-optics-freq-vacuum-1',
      solveFormId: 'sf-vac-to-freq',
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [
        {
          slotId: 'slot-lambda0',
          localVarId: 'w',
          displaySymbol: 'λ₀',
          kindId: 'wavelength',
          rawText: '500.0 nm',
          rawValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          source: 'prompt',
        },
        {
          slotId: 'const-c',
          localVarId: 'c',
          displaySymbol: 'c',
          kindId: 'speed',
          rawText: '库内定义常量 (BIPM SI 定义精确值)',
          rawValue: 299792458,
          rawUnit: 'm/s',
          canonicalValue: 299792458,
          canonicalUnitId: 'm/s',
          source: 'library_constant',
        },
      ],
      conversions: [
        {
          symbol: 'λ₀',
          fromValue: 500.0,
          fromUnit: 'nm',
          toValue: 5e-7,
          toUnit: 'm',
          note: '将 nm 换算为国际单位制米 (m)',
        },
      ],
      missingPaths: [],
      conflictReasons: [],
      domainErrors: [],
      steps: [
        '① 选择 f = c / λ₀。',
        '② 将 500.0 nm 换算为 5.000×10^-7 m。',
        '③ 用 c = 299792458 m/s 除以 5.000×10^-7 m。',
        '④ 得 f ≈ 5.996×10^14 Hz（保留四位有效数字）。',
      ],
      notes: '查明波长是在真空中定义还是在介质中测得。常量 c 取自本地公式库，离线可查。',
      numericResult: {
        rawValue: 599584916000000,
        formattedValue: '5.996 × 10^14',
        significantDigits: 4,
        unitId: 'Hz',
        unitSymbol: 'Hz',
      },
    },
  },
  {
    caseId: 'optics-missing-quantity-glass',
    title: '缺物理量：介质波长求频率',
    promptText: '测得光在玻璃中的波长为 500.0 nm，求频率。',
    expectedTopCandidateId: 'formula-optics-freq-medium',
    expectedQueryFacts: {
      originalText: '测得光在玻璃中的波长为 500.0 nm，求频率。',
      normalizedText: '测得光在玻璃中的波长为 500.0 nm，求频率。',
      targetKindIds: ['frequency'],
      conceptTerms: ['玻璃', '波长', '频率'],
      contextTags: ['光学', '介质'],
      negations: [],
      facts: [
        {
          factId: 'fact-wl-med',
          span: { start: 3, end: 21, rawText: '在玻璃中的波长为 500.0 nm' },
          kindCandidates: ['wavelength'],
          referenceMedium: 'medium',
          objectLabel: '玻璃',
          numericValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          state: 'resolved',
          source: 'prompt',
        },
        {
          factId: 'fact-target-freq',
          span: { start: 22, end: 25, rawText: '求频率' },
          kindCandidates: ['frequency'],
          isTarget: true,
          state: 'resolved',
          source: 'prompt',
        },
      ],
    },
    expectedSolveResult: {
      status: 'missing_quantity',
      formulaId: 'formula-optics-freq-medium',
      revisionId: 'rev-optics-freq-medium-1',
      solveFormId: null,
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [
        {
          slotId: 'slot-med-lambda',
          localVarId: 'w',
          displaySymbol: 'λ',
          kindId: 'wavelength',
          rawText: '500.0 nm',
          rawValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          source: 'prompt',
        },
      ],
      conversions: [
        {
          symbol: 'λ',
          fromValue: 500.0,
          fromUnit: 'nm',
          toValue: 5e-7,
          toUnit: 'm',
          note: '将 nm 换算为国际单位制米 (m)',
        },
      ],
      missingPaths: [
        {
          solveFormId: 'sf-med-vp',
          title: '补充该光在介质中的相速度 v_p，用 f = v_p / λ',
          displayTex: 'f = \\frac{v_p}{\\lambda}',
          displayText: 'f = v_p / λ',
          requirements: [
            {
              type: 'quantity',
              slotId: 'slot-med-vp',
              symbol: 'v_p',
              label: '相速度',
              promptText: '补充该光在介质中的相速度 v_p（单位 m/s 等）',
            },
          ],
        },
        {
          solveFormId: 'sf-med-n',
          title: '补充该频率下的相位折射率 n，用 f = c / (nλ)',
          displayTex: 'f = \\frac{c}{n\\lambda}',
          displayText: 'f = c / (n·λ)',
          requirements: [
            {
              type: 'quantity',
              slotId: 'slot-med-n',
              symbol: 'n',
              label: '相位折射率',
              promptText: '补充该频率下的相位折射率 n（无量纲，例如玻璃约 1.5）',
            },
          ],
        },
      ],
      conflictReasons: [
        '真空波长公式已排除：题干表明波长为介质（玻璃）中测得，不能直接套用 f = c / λ₀。',
      ],
      domainErrors: [],
      steps: [],
      notes: '两条求解路径各缺一个物理量，必须补充其一后才能计算频率数值。',
      numericResult: null,
    },
  },
  {
    caseId: 'optics-missing-condition-ambiguous',
    title: '缺条件：未指明波长参考介质',
    promptText: '测得光的波长为 500.0 nm，求频率。',
    expectedTopCandidateId: 'formula-optics-freq-vacuum',
    expectedQueryFacts: {
      originalText: '测得光的波长为 500.0 nm，求频率。',
      normalizedText: '测得光的波长为 500.0 nm，求频率。',
      targetKindIds: ['frequency'],
      conceptTerms: ['波长', '频率'],
      contextTags: ['光学'],
      negations: [],
      facts: [
        {
          factId: 'fact-wl-unknown',
          span: { start: 4, end: 16, rawText: '波长为 500.0 nm' },
          kindCandidates: ['wavelength'],
          numericValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          state: 'resolved',
          source: 'prompt',
        },
        {
          factId: 'fact-target-freq',
          span: { start: 17, end: 20, rawText: '求频率' },
          kindCandidates: ['frequency'],
          isTarget: true,
          state: 'resolved',
          source: 'prompt',
        },
      ],
    },
    expectedSolveResult: {
      status: 'missing_condition',
      formulaId: 'formula-optics-freq-vacuum',
      revisionId: 'rev-optics-freq-vacuum-1',
      solveFormId: 'sf-vac-to-freq',
      targetSymbol: 'f',
      targetUnitSymbol: 'Hz',
      bindings: [
        {
          slotId: 'slot-lambda0',
          localVarId: 'w',
          displaySymbol: 'λ₀',
          kindId: 'wavelength',
          rawText: '500.0 nm',
          rawValue: 500.0,
          rawUnit: 'nm',
          canonicalValue: 5e-7,
          canonicalUnitId: 'm',
          source: 'prompt',
        },
      ],
      conversions: [
        {
          symbol: 'λ',
          fromValue: 500.0,
          fromUnit: 'nm',
          toValue: 5e-7,
          toUnit: 'm',
          note: '将 nm 换算为国际单位制米 (m)',
        },
      ],
      missingPaths: [
        {
          solveFormId: 'sf-vac-to-freq',
          title: '确认波长的参考介质',
          displayTex: 'f = \\frac{c}{\\lambda_0}',
          displayText: 'f = c / λ₀',
          requirements: [
            {
              type: 'condition',
              conditionId: 'cond-vac-medium',
              symbol: 'λ',
              label: '参考介质条件',
              promptText: '这是该光的真空波长，还是在某种介质中测得的波长？',
              choices: [
                { value: 'vacuum', label: '真空波长（可直接用 f = c / λ₀ 计算）' },
                { value: 'medium', label: '介质中测得的波长（需补充 v_p 或 n）' },
              ],
            },
          ],
        },
      ],
      conflictReasons: [],
      domainErrors: [],
      steps: [],
      notes: '确认参考介质后可继续计算或提示补充介质参数。',
      numericResult: null,
    },
  },
];

/** 辅助生成假库中使用的候选结构 */
export function buildSampleCandidate(revision: FormulaRevision, score: number): Candidate {
  return {
    formulaId: revision.formulaId,
    revisionId: revision.revisionId,
    title: revision.title,
    subject: revision.subject,
    displayTex: revision.displayTex,
    displayText: revision.displayText,
    bestSolveFormId: revision.solveForms[0]?.solveFormId ?? null,
    alternateSolveFormIds: revision.solveForms.slice(1).map((sf) => sf.solveFormId),
    score,
    scoreBreakdown: {
      targetScore: 35,
      conceptScore: 25,
      inputScore: 25,
      contextScore: 15,
      totalScore: score,
    },
    passedEvidenceGate: true,
    excludedByConflict: false,
    exclusionReasons: [],
    matchedEvidences: [],
    conditionEvaluations: [],
  };
}
