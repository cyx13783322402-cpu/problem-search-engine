/**
 * 2025-2026 学年《激光器件及测试技术》真实期末试卷端到端验收测试（直接读取 test/2025_2026(1).md）。
 * 同时检查所有新增 HTTP API 与离线零外链要求。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../../solver/src/general_solver.ts';
import { fitLidtLinearLeastSquares, type LidtDataPoint } from '../../solver/src/lidt_fitter.ts';
import { startAppServer } from '../../app/src/server.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');
const EXAM_PATH = resolve(ROOT_DIR, 'test', '2025_2026(1).md');

function parseExamText(): string {
  return readFileSync(EXAM_PATH, 'utf8');
}

/** 从试卷 Markdown 表格自动解析表 1 的 8 组 (H_i, p_i%) 数据 */
function extractTable1Points(examMd: string): LidtDataPoint[] {
  const points: LidtDataPoint[] = [];
  for (const line of examMd.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\d+\s*\|\s*([0-9.]+)\s*\|\s*([0-9.]+)\s*\|/);
    if (m) {
      points.push({
        fluence: Number(m[1]),
        probability: Number(m[2]),
      });
    }
  }
  return points;
}

test('读取 test/2025_2026(1).md 并验证全部填空、选择与简答知识点精确召回', () => {
  const examMd = parseExamText();
  assert.ok(examMd.includes('激光器件及测试技术期末考试题'));

  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);

  try {
    const knowledgeChecks: Array<{ query: string; expectedFormulaId: string; expectedKeywords: string[] }> = [
      {
        query: '表面疵病的检测方法主要包括：目视法、掠射法、频谱分析法、机器视觉法',
        expectedFormulaId: 'ref-surface-defects',
        expectedKeywords: ['滤波成像法', '散射能量分析法'],
      },
      {
        query: '分光光度计大体上都由光源部分和检测记录四部分组成',
        expectedFormulaId: 'ref-spectrophotometer',
        expectedKeywords: ['分光系统', '光度计部分'],
      },
      {
        query: '偏振光中两种常见形式',
        expectedFormulaId: 'ref-polarization-forms',
        expectedKeywords: ['线偏振光', '椭圆偏振光'],
      },
      {
        query: '激光损伤探测在线显微镜法优缺点试验费用高',
        expectedFormulaId: 'ref-lidt-online-microscope',
        expectedKeywords: ['直接成像', '反应时间慢'],
      },
      {
        query: '干涉仪一般给出什么来评价光学元件质量',
        expectedFormulaId: 'ref-interferometer-pv-rms',
        expectedKeywords: ['PV', 'RMS'],
      },
      {
        query: '测量透射比有几种几何条件？',
        expectedFormulaId: 'ref-transmittance-geometry',
        expectedKeywords: ['九种几何条件', '双定向'],
      },
      {
        query: '简述拉曼散射原理',
        expectedFormulaId: 'ref-raman-scattering',
        expectedKeywords: ['非弹性散射', '斯托克斯'],
      },
      {
        query: '简述紫外（180 nm ~ 400 nm）不同波长的激光对人眼和皮肤的危害',
        expectedFormulaId: 'ref-uv-laser-hazard',
        expectedKeywords: ['光致角膜炎', '光化学白内障', '红斑'],
      },
      {
        query: '我们测量皮秒、飞秒激光器脉冲宽度，常用设备',
        expectedFormulaId: 'ref-ultrafast-pulse-width',
        expectedKeywords: ['自相关仪', 'FROG'],
      },
      {
        query: '超高功率激光测量一般选用什么类型的功率计',
        expectedFormulaId: 'ref-high-power-meter',
        expectedKeywords: ['流水式', '光压式'],
      },
    ];

    for (const chk of knowledgeChecks) {
      const qf = parser.parse(chk.query);
      const cands = searcher.search(qf, undefined, 5);
      const hit = cands.find((c) => c.formulaId === chk.expectedFormulaId);
      assert.ok(hit !== undefined, `真题查询「${chk.query}」未命中 ${chk.expectedFormulaId}`);
      const rev = store.getRevision(hit.revisionId)!;
      for (const kw of chk.expectedKeywords) {
        assert.ok(
          rev.notes.includes(kw) || rev.displayText.includes(kw),
          `${chk.expectedFormulaId} 应包含考点关键字「${kw}」`,
        );
      }
    }
  } finally {
    store.close();
  }
});

test('真题计算验算：选择6(衍射极限)、简答3(护目镜OD)、计算1(M²与亮度B)', () => {
  const examMd = parseExamText();
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);

  try {
    // 1. 从试卷提取选择题 6 题干行
    const q6Line = examMd
      .split(/\r?\n/)
      .find((l) => l.includes('He-Ne激光器') && l.includes('632.8'));
    assert.ok(q6Line !== undefined);
    const q6Facts = parser.parse(q6Line);
    const q6Cands = searcher.search(q6Facts, undefined, 5);
    const dlCand = q6Cands.find((c) => c.formulaId === 'formula-laser-diffraction-limit');
    assert.ok(dlCand !== undefined);
    const dlRes = solver.solve(dlCand, store.getRevision(dlCand.revisionId)!, q6Facts);
    assert.equal(dlRes.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(dlRes.numericResult !== null);
    // θ = 632.8e-9 / 3.5e-3 ≈ 1.808e-4 rad = 0.1808 mrad (对应选项 A: 1.8 × 10^-1 mrad)
    const mrad = dlRes.numericResult.rawValue * 1000;
    assert.ok(Math.abs(mrad - 0.1808) < 0.001, `衍射极限应为 ~0.1808 mrad，实际 ${mrad}`);

    // 2. 从试卷提取简答题 3 行（复合题：同时包含紫外危害知识卡与 OD 计算）
    const qShort3Line = examMd
      .split(/\r?\n/)
      .find((l) => l.includes('355') && l.includes('OD'));
    assert.ok(qShort3Line !== undefined);
    const q3Facts = parser.parse(qShort3Line);
    const q3Cands = searcher.search(q3Facts, undefined, 5);
    const odCand = q3Cands.find((c) => c.formulaId === 'formula-laser-od-goggles');
    assert.ok(odCand !== undefined);
    const odRes = solver.solve(odCand, store.getRevision(odCand.revisionId)!, q3Facts);
    assert.equal(odRes.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(odRes.numericResult !== null);
    // E = 4*3 / (pi * 0.003^2) ≈ 424413.18 W/m^2, MPE=10 W/m^2 -> OD = log10(42441.3) ≈ 4.6278 -> 选 OD >= 5
    assert.ok(Math.abs(odRes.numericResult.rawValue - 4.6278) < 0.01);
    assert.equal(Math.ceil(odRes.numericResult.rawValue), 5);

    // 2.1 确认复合题 Top-5 同时召回前半问“紫外危害”知识卡
    assert.ok(
      q3Cands.some((c) => c.formulaId === 'ref-uv-laser-hazard'),
      '简答 3 整句查询时 Top-5 应保底包含紫外危害知识卡 ref-uv-laser-hazard',
    );

    // 2.2 确认单个功率 3 W 绝不重复绑定给 BQ 或 PER 的两个功率槽位
    const bqRev = store.getRevision('rev-formula-laser-bq-1')!;
    const bqCand = q3Cands.find((c) => c.formulaId === 'formula-laser-bq') ?? {
      ...odCand,
      formulaId: bqRev.formulaId,
      revisionId: bqRev.revisionId,
      bestSolveFormId: bqRev.solveForms[0]!.solveFormId,
    };
    const bqRes = solver.solve(bqCand, bqRev, q3Facts);
    assert.equal(bqRes.status, SOLVE_STATUS.MISSING_QUANTITY);
    assert.equal(bqRes.numericResult, null);

    // 3. 从试卷提取计算题 1 行（P=50 mW, λ=0.63 μm, d0=1 mm, θ=1.5 mrad 半角 -> M² 与亮度 B）
    const calc1Line = examMd
      .split(/\r?\n/)
      .find((l) => l.includes('50') && l.includes('0.63') && l.includes('1.5'));
    assert.ok(calc1Line !== undefined);
    const c1Facts = parser.parse(calc1Line);
    const c1Cands = searcher.search(c1Facts, undefined, 5);

    const m2Cand = c1Cands.find((c) => c.formulaId === 'formula-laser-m2-factor');
    assert.ok(m2Cand !== undefined);
    const m2Res = solver.solve(m2Cand, store.getRevision(m2Cand.revisionId)!, c1Facts);
    assert.equal(m2Res.status, SOLVE_STATUS.COMPUTABLE);
    // M² = pi * 1e-3 * 1.5e-3 / (2 * 0.63e-6) ≈ 3.73999
    assert.ok(Math.abs(m2Res.numericResult!.rawValue - 3.74) < 0.01);

    const briCand = c1Cands.find((c) => c.formulaId === 'formula-laser-brightness');
    assert.ok(briCand !== undefined);
    const briRes = solver.solve(briCand, store.getRevision(briCand.revisionId)!, c1Facts);
    assert.equal(briRes.status, SOLVE_STATUS.COMPUTABLE);
    // B = 4 * 0.05 / (pi^2 * (1e-3)^2 * (1.5e-3)^2) ≈ 9.006327e9 W/(m^2·sr)
    const expectedB = (4 * 0.05) / (Math.PI * Math.PI * 1e-6 * 2.25e-6);
    assert.ok(Math.abs(briRes.numericResult!.rawValue - expectedB) < 1e4);
  } finally {
    store.close();
  }
});

test('真题计算题 2：自动解析试卷表 1 的 8 组数据并校验 1-on-1 线性最小二乘拟合', () => {
  const examMd = parseExamText();
  const points = extractTable1Points(examMd);
  assert.equal(points.length, 8);

  const fit = fitLidtLinearLeastSquares(points);
  assert.equal(fit.ok, true);
  if (fit.ok) {
    // 独立验证最小二乘解析解
    const n = points.length;
    const meanH = points.reduce((s, p) => s + p.fluence, 0) / n;
    const meanP = points.reduce((s, p) => s + p.probability / 100, 0) / n;
    const sHH = points.reduce((s, p) => s + (p.fluence - meanH) ** 2, 0);
    const sHp = points.reduce((s, p) => s + (p.fluence - meanH) * (p.probability / 100 - meanP), 0);
    const b = sHp / sHH;
    const a = meanP - b * meanH;
    const hth = -a / b;

    assert.ok(fit.slopeB > 0);
    assert.ok(fit.rSquared > 0.9);
    assert.ok(Math.abs(fit.thresholdFluence - hth) < 1e-9);
    // H_th 应落在 [28, 32] J/cm^2 物理合理区间内
    assert.ok(fit.thresholdFluence > 28 && fit.thresholdFluence < 32);
  }
});

test('全量离线服务 API 冒烟测试：/api/exam/query 与 /api/lidt/fit 与 /api/library/*', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-exam-srv-'));
  const dbPath = join(tempDir, 'exam.sqlite');
  const running = await startAppServer({ dbPath, port: 0 });

  try {
    const baseUrl = `http://${running.host}:${running.port}`;
    const examRes = await fetch(`${baseUrl}/api/exam/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: '输出功率 P = 50 mW、波长 λ = 0.63 μm，束腰直径 d₀ = 1 mm，发散角 θ = 1.5 mrad（半角），计算 M² 和亮度 B。',
      }),
    });
    assert.equal(examRes.status, 200);
    const examData = (await examRes.json()) as {
      hasReliableMatch: boolean;
      results: Array<{ candidate: { formulaId: string }; solveResult: { status: string; numericResult: { rawValue: number } | null } }>;
    };
    assert.equal(examData.hasReliableMatch, true);
    assert.ok(
      examData.results.some(
        (r) =>
          r.candidate.formulaId === 'formula-laser-m2-factor' &&
          r.solveResult.status === 'computable',
      ),
    );

    const points = extractTable1Points(parseExamText());
    const lidtRes = await fetch(`${baseUrl}/api/lidt/fit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points }),
    });
    assert.equal(lidtRes.status, 200);
    const lidtData = (await lidtRes.json()) as { ok: boolean; thresholdFluence: number };
    assert.equal(lidtData.ok, true);
    assert.ok(lidtData.thresholdFluence > 28 && lidtData.thresholdFluence < 32);

    const exportRes = await fetch(`${baseUrl}/api/library/export`);
    assert.equal(exportRes.status, 200);
    const exported = (await exportRes.json()) as { formulas: unknown[]; checksum: string };
    assert.ok(exported.formulas.length >= 40);
    assert.ok(exported.checksum.startsWith('sha256:'));
  } finally {
    await running.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
