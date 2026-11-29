/**
 * 进阶综合题（1~5）与扩充标准库全链路回归验收测试：
 * - 进阶1：矩形光学元件等效直径 + 表面麻点/划痕等级与 D/4 返工判定（含 HTTP /api/scratch/evaluate）
 * - 进阶2：双反射法测单面反射率 R 与透射率 T
 * - 进阶3：Gaussian d86.5 有效光斑面积 (πd²/8，隔离平顶 πd²/4) + 1-on-1 LIDT 拟合 + 多步反算 E_p / P_avg
 * - 进阶4：应力双折射定律 δ = B·P·l，验证“应力”不误中“力”且输出 nm/cm 与 D0~D3 判定
 * - 进阶5：BPP、M²、K=1/M²、远场立体角与亮度 B 联合推导
 * - 扩充标准：护目镜 N^(1/4) 法则、JJG 249-2023 不均匀性与相对示值误差
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SOLVE_STATUS } from '../../contracts/src/interfaces.ts';
import { loadLaserCourseSeedPack } from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../../solver/src/chain_solver.ts';
import { evaluateScratchRating } from '../../solver/src/scratch_evaluator.ts';
import { fitLidtLinearLeastSquares } from '../../solver/src/lidt_fitter.ts';
import { startAppServer } from '../../app/src/server.ts';

function buildFullEngine() {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  const report = store.validateAndImport(pack, [], false);
  assert.equal(report.committed, true);
  assert.equal(report.errors.length, 0);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());
  return { pack, store, parser, searcher, solver, chainSolver };
}

test('课程包扩充验证：条目数 >= 55 且包含全部新标准参考卡', () => {
  const { pack, store } = buildFullEngine();
  try {
    assert.ok(pack.formulas.length >= 55, `期望公式/参考卡 >= 55 条，实际 ${pack.formulas.length}`);
    const ids = new Set(pack.formulas.map((f) => f.formulaId));
    for (const reqId of [
      'ref-scratch-rating-rules',
      'ref-gb30863-goggles-guide',
      'ref-gb7247-safety-classes',
      'ref-jjg249-jjf2363-metrology',
      'ref-gb41572-pulse-timing',
      'ref-far-field-beam-quality',
      'ref-near-field-quality-metrics',
      'ref-beam-propagation-measurement',
      'ref-lidt-diagnostics-comparability',
      'ref-uncertainty-evaluation',
    ]) {
      assert.ok(ids.has(reqId), `缺少标准参考卡 ${reqId}`);
    }
  } finally {
    store.close();
  }
});

test('进阶1：矩形 30×10 等效圆直径与 60/40 划痕麻点返工判定', async () => {
  const { store, parser, searcher, solver } = buildFullEngine();
  try {
    const prompt = '矩形光学元件长 30 mm、宽 10 mm，求等效圆直径。';
    const facts = parser.parse(prompt);
    const cands = searcher.search(facts).filter((c) => c.passedEvidenceGate && !c.excludedByConflict);
    assert.ok(cands.length > 0);
    const rectCand = cands.find((c) => c.formulaId === 'formula-optics-rect-equiv-diam');
    assert.ok(rectCand, '应命中矩形等效直径公式');
    const rev = store.getRevision(rectCand.revisionId)!;
    const sr = solver.solve(rectCand, rev, facts);
    assert.equal(sr.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(sr.numericResult!.rawValue - 0.02) < 1e-6);

    const evalRes = evaluateScratchRating({
      shape: 'rectangle',
      widthMm: 30,
      heightMm: 10,
      specPitsGrade: 60,
      specScratchGrade: 40,
      pits: [
        { count: 1, diameterMm: 0.5 },
        { count: 2, diameterMm: 0.2 },
      ],
      scratches: [
        { count: 1, lengthMm: 3.5, grade: 40 },
        { count: 1, lengthMm: 2.0, grade: 30 },
      ],
    });
    assert.equal(evalRes.equivalentDiameterMm, 20);
    assert.equal(evalRes.allowedMaxScratchLengthMm, 5);
    assert.equal(evalRes.measuredTotalScratchLengthMm, 5.5);
    assert.equal(evalRes.passed, false);
    assert.ok(evalRes.failReasons.some((r) => r.includes('D/4')));
  } finally {
    store.close();
  }
});

test('进阶2：双反射法测光学元件反射率 R 与透射率 T', () => {
  const { store, parser, searcher, solver } = buildFullEngine();
  try {
    const prompt =
      '采用双反射法测量光学元件表面反射率，初始入射功率 I₀ = 200 mW，衰减器保留因子 F = 0.80，经两次反射后探测功率 I₂ = 147.92 mW，求反射率 R。';
    const facts = parser.parse(prompt);
    const cands = searcher.search(facts).filter((c) => c.passedEvidenceGate && !c.excludedByConflict);
    const drCand = cands.find((c) => c.formulaId === 'formula-optics-double-reflection');
    assert.ok(drCand, '应命中双反射法公式');
    const rev = store.getRevision(drCand.revisionId)!;
    const sr = solver.solve(drCand, rev, facts);
    assert.equal(sr.status, SOLVE_STATUS.COMPUTABLE);
    const expectedR = Math.sqrt(147.92 / (200 * 0.8));
    assert.ok(Math.abs(sr.numericResult!.rawValue - expectedR) < 1e-4);
    assert.ok(sr.steps.some((s) => s.includes('T ≈ 1 - R')));
  } finally {
    store.close();
  }
});

test('进阶3：Gaussian d86.5 有效光斑面积与反算单脉冲能量/平均功率（绝不误用平顶 πd²/4）', () => {
  const { store, parser, chainSolver } = buildFullEngine();
  try {
    // 1. 线性回归斜率/截距双重标注校验
    const fitRes = fitLidtLinearLeastSquares([
      { fluence: 2.0, probability: 0 },
      { fluence: 4.0, probability: 25 },
      { fluence: 6.0, probability: 75 },
      { fluence: 8.0, probability: 100 },
    ]);
    assert.equal(fitRes.ok, true);
    if (fitRes.ok) {
      assert.ok(fitRes.steps[0]!.includes('p = a·H + b'));
      assert.ok(Math.abs(fitRes.thresholdFluence - 15 / 7) < 1e-4);
    }

    // 2. 高斯光斑 d86.5 = 2.00 mm, H = 4.0 J/cm², f = 30 Hz -> A_eff = π*d^2/8 -> E_p -> P_avg
    const prompt =
      '采用高斯光束做 1-on-1 激光损伤测试，d86.5 = 2.00 mm，损伤阈值能量密度为 4.0 J/cm²，重复频率 30 Hz，计算有效光斑面积、所需单脉冲能量和平均功率。';
    const facts = parser.parse(prompt);
    const chains = chainSolver.solveChains(facts, new Set());
    const epChain = chains.find((c) => c.targetKindId === 'energy');
    assert.ok(epChain, '应多步推导出单脉冲能量 E_p');
    const expectedAreaM2 = (Math.PI * Math.pow(2e-3, 2)) / 8;
    const expectedEp = 4.0e4 * expectedAreaM2; // ≈ 0.06283 J = 62.83 mJ
    assert.ok(
      Math.abs(epChain.finalAnswer.rawValue - expectedEp) < 1e-4,
      `高斯有效面积应按 πd²/8 计算得到 E_p≈${expectedEp} J，实际 ${epChain.finalAnswer.rawValue}`,
    );

    const pChain = chains.find((c) => c.targetKindId === 'power');
    assert.ok(pChain, '应多步推导出平均功率 P_avg');
    assert.ok(Math.abs(pChain.finalAnswer.rawValue - expectedEp * 30) < 1e-3);
  } finally {
    store.close();
  }
});

test('进阶4：应力双折射 δ = B·P·l 与 D0~D3 判定（“应力”不误中力学“力”）', () => {
  const { store, parser, searcher, solver } = buildFullEngine();
  try {
    const prompt = '熔石英材料应力光系数 B = 0.050 nm·cm/kg，机械应力 P = 120 kg/cm²，通光厚度 l = 2 cm，求单位长度光程差 δ/l。';
    const facts = parser.parse(prompt);
    assert.equal(facts.targetKindIds.includes('force'), false, '“应力”不应误触发普通力学 force');
    const cands = searcher.search(facts).filter((c) => c.passedEvidenceGate && !c.excludedByConflict);
    const sbCand = cands.find((c) => c.formulaId === 'formula-optics-stress-birefringence');
    assert.ok(sbCand, '应命中应力双折射定律');
    const rev = store.getRevision(sbCand.revisionId)!;
    const sr = solver.solve(sbCand, rev, facts);
    assert.equal(sr.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(sr.numericResult!.rawValue - 6e-7) < 1e-10);
    assert.ok(sr.steps.some((s) => s.includes('6 nm/cm') || s.includes('6.0 nm/cm')));
    assert.ok(sr.steps.some((s) => s.includes('D2 级')));
  } finally {
    store.close();
  }
});

test('进阶5：BPP、光束质量 M²、传输因子 K 与亮度 B 综合求解', () => {
  const { store, parser, searcher, solver, chainSolver } = buildFullEngine();
  try {
    const prompt =
      '波长 1064 nm 激光器，输出功率 P = 2.5 kW，束腰半径 ω₀ = 0.25 mm，远场半角发散角 θ = 3.2 mrad，计算光束参数乘积 BPP、M² 因子和亮度 B。';
    const facts = parser.parse(prompt);
    const cands = searcher.search(facts).filter((c) => c.passedEvidenceGate && !c.excludedByConflict);

    const bppCand = cands.find((c) => c.formulaId === 'formula-laser-bpp');
    assert.ok(bppCand);
    const bppSr = solver.solve(bppCand, store.getRevision(bppCand.revisionId)!, facts);
    assert.equal(bppSr.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(bppSr.numericResult!.rawValue - 0.8e-6) < 1e-9);

    const m2Cand = cands.find((c) => c.formulaId === 'formula-laser-m2-factor');
    assert.ok(m2Cand);
    const m2Sr = solver.solve(m2Cand, store.getRevision(m2Cand.revisionId)!, facts);
    assert.equal(m2Sr.status, SOLVE_STATUS.COMPUTABLE);
    const expectedM2 = (Math.PI * 0.25e-3 * 3.2e-3) / 1064e-9;
    assert.ok(Math.abs(m2Sr.numericResult!.rawValue - expectedM2) < 1e-3);
    assert.ok(m2Sr.steps.some((s) => s.includes('K = 1/M²')));

    const solvedSingle = new Set(['bpp', 'm2_factor']);
    const chains = chainSolver.solveChains(facts, solvedSingle);
    const briChain = chains.find((c) => c.targetKindId === 'brightness');
    assert.ok(briChain, '由束腰半径转换直径后再链式算得亮度 B');
    const expectedB = (4 * 2500) / (Math.PI * Math.PI * Math.pow(0.5e-3, 2) * Math.pow(3.2e-3, 2));
    assert.ok(Math.abs(briChain.finalAnswer.rawValue - expectedB) < 1e9);
  } finally {
    store.close();
  }
});

test('端到端 HTTP 接口：POST /api/scratch/evaluate 与扩充后 /api/exam/query', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'laser-adv-e2e-'));
  const srv = await startAppServer({ dbPath: join(tmpDir, 'test.sqlite'), port: 0 });
  try {
    const base = `http://127.0.0.1:${srv.port}`;

    const scratchResp = await fetch(`${base}/api/scratch/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shape: 'rectangle',
        widthMm: 30,
        heightMm: 10,
        specPitsGrade: 60,
        specScratchGrade: 40,
        pits: [{ count: 1, diameterMm: 0.4 }],
        scratches: [{ count: 1, lengthMm: 4.5, grade: 40 }],
      }),
    });
    assert.equal(scratchResp.status, 200);
    const scratchJson = (await scratchResp.json()) as {
      ok: boolean;
      passed: boolean;
      equivalentDiameterMm: number;
    };
    assert.equal(scratchJson.ok, true);
    assert.equal(scratchJson.passed, true);
    assert.equal(scratchJson.equivalentDiameterMm, 20);

    // 验证 JJG 249 功率计空间不均匀性可通过端到端检索+计算
    const examResp = await fetch(`${base}/api/exam/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: '激光功率计接收面各点最大读数 102 mW，最小读数 98 mW，平均值 100 mW，求不均匀性。',
      }),
    });
    assert.equal(examResp.status, 200);
    const examJson = (await examResp.json()) as {
      results: Array<{ candidate: { formulaId: string }; solveResult: { status: string; numericResult?: { rawValue: number } } }>;
    };
    const hit = examJson.results.find((r) => r.candidate.formulaId === 'formula-metrology-nonuniformity');
    assert.ok(hit);
    assert.equal(hit.solveResult.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(hit.solveResult.numericResult!.rawValue - 0.04) < 1e-4);
  } finally {
    await srv.close();
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
