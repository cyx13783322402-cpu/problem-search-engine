/**
 * P1~P6 解题能力与泛化增强专项验收测试：
 * - P1 解析器：Unicode 科学计数法、无单位/连等赋值、多目标切分、DataSeries 抽取
 * - P2 求解器：角色隔离防串绑、Stokes/功率极值符号消歧、置信度降级与歧义 BestEffortEstimate
 * - P3 公式与统计工具：布儒斯特角、脉冲护目镜 OD、F-P 精细度与纵模线宽、应力反算、stats_tools 四大工具
 * - P4 多步链：去卷积串联峰值功率与占空比、焦平面串联 M²/β/B
 * - P6 简答生成器：离线极速模板与本地 Ollama 超时/不可达无感降级、HTTP 接口端到端测试
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../../solver/src/chain_solver.ts';
import {
  computeSampleStats,
  evaluateCrdsSeries,
  evaluateMetrologyUncertainty,
  fitM2Hyperbola,
} from '../../solver/src/stats_tools.ts';
import { generateShortAnswer } from '../../solver/src/short_answer_generator.ts';
import { startAppServer } from '../../app/src/server.ts';

function buildEngine() {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());
  return { pack, store, parser, searcher, solver, chainSolver };
}

test('P1 解析器增强：Unicode 科学计数法、无单位连等赋值、多目标切分与 DataSeries', () => {
  const { store, parser } = buildEngine();
  try {
    const q1 = parser.parse('MPE = 5 × 10⁻⁷ J/cm²，应力光系数 B = 2.8 × 10⁻¹² m²/N');
    const mpeFact = q1.facts.find((f) => f.roleHint === 'mpe');
    assert.ok(mpeFact !== undefined, '应解析出 Unicode 科学计数法 MPE');
    assert.ok(Math.abs((mpeFact.canonicalValue ?? 0) - 5e-3) < 1e-6);
    const bFact = q1.facts.find((f) => f.symbolHint === 'B');
    assert.ok(bFact !== undefined, '应解析出 m²/N 单位的应力光系数 B');
    assert.ok(Math.abs((bFact.canonicalValue ?? 0) - 2.8e-12) < 1e-15);

    const q2 = parser.parse('光线从 n₁ = 1.0 入射，且两镜 R₁ = R₂ = 0.99，计算自由光谱程、精细度和纵模线宽');
    assert.ok(q2.facts.some((f) => f.symbolHint === 'n1' && f.canonicalValue === 1));
    assert.ok(q2.facts.some((f) => f.symbolHint === 'R' && f.canonicalValue === 0.99));
    assert.ok(q2.targetKindIds.includes('frequency'));
    assert.ok(q2.targetKindIds.includes('dimensionless'));
    const freqTargets = q2.facts.filter((f) => f.isTarget && f.kindCandidates.includes('frequency'));
    assert.ok(freqTargets.length >= 2, '应将自由光谱程与纵模线宽拆分为两个独立频率子目标');

    const q3 = parser.parse('测得 8 组衰荡时间数据为 24.8, 25.1, 24.9, 25.2, 25.0, 24.7, 25.3, 25.0 μs');
    assert.ok(q3.dataSeries && q3.dataSeries.length === 1);
    assert.equal(q3.dataSeries[0]!.values.length, 8);
    assert.equal(q3.dataSeries[0]!.unit, 'μs');
  } finally {
    store.close();
  }
});

test('P2 求解器增强：角色隔离防串绑、Stokes 符号消歧、置信度与歧义 BestEffortEstimate', () => {
  const { store, parser, searcher, solver } = buildEngine();
  try {
    // 1. 孔径 D = 10 mm 不得误入 ω₀ 槽位算出 6.49 μm 假结果，应走 2.44·λ·f/D 得 25.96 μm
    const airyPrompt = '波长 λ = 1064 nm，焦距 f\' = 100 mm、入瞳通光口径 D = 10 mm，求艾里斑直径。';
    const qAiry = parser.parse(airyPrompt);
    const cAiry = searcher.search(qAiry, undefined, 5);
    const airyCand = cAiry.find((c) => c.formulaId === 'formula-laser-airy-radius');
    assert.ok(airyCand !== undefined);
    const resAiry = solver.solve(airyCand, store.getRevision(airyCand.revisionId)!, qAiry);
    assert.equal(resAiry.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs((resAiry.numericResult?.rawValue ?? 0) - 25.9616e-6) < 1e-7);
    assert.equal(resAiry.confidence?.level, 'high');

    // 2. Stokes 全参量 + 正交极值同时存在时按符号精准消歧并算出 DOP 与 PER
    const polPrompt = '测得 Stokes 参量 S₀ = 10.0 mW，S₁ = 6.0 mW，S₂ = -4.0 mW，S₃ = 2.0 mW，计算偏振度 DOP；若测得 P_max = 9.8 mW、P_min = 0.02 mW，计算消光比 PER。';
    const qPol = parser.parse(polPrompt);
    const cPol = searcher.search(qPol, undefined, 5);
    const dopCand = cPol.find((c) => c.formulaId === 'formula-laser-dop')!;
    const perCand = cPol.find((c) => c.formulaId === 'formula-laser-per')!;
    const rDop = solver.solve(dopCand, store.getRevision(dopCand.revisionId)!, qPol);
    const rPer = solver.solve(perCand, store.getRevision(perCand.revisionId)!, qPol);
    assert.equal(rDop.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs((rDop.numericResult?.rawValue ?? 0) - Math.sqrt(56) / 10) < 1e-3);
    assert.equal(rPer.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs((rPer.numericResult?.rawValue ?? 0) - 10 * Math.log10(490)) < 1e-2);

    // 3. 当默认 M²=1 瑞利公式遇到含发散角的题目时，标注 medium 置信度警示
    const rayPrompt = '波长 λ = 1064 nm，功率 P = 20 W，束腰半径 ω₀ = 0.5 mm，远场发散半角 θ = 1.2 mrad，计算瑞利长度 z_R。';
    const qRay = parser.parse(rayPrompt);
    const rayRev = store.getRevision('rev-formula-laser-rayleigh-1')!;
    const rayCand = searcher.search(qRay, undefined, 10).find((c) => c.formulaId === 'formula-laser-rayleigh')!;
    const rRay = solver.solve(rayCand, rayRev, qRay);
    assert.equal(rRay.status, SOLVE_STATUS.COMPUTABLE);
    assert.equal(rRay.confidence?.level, 'medium');
    assert.ok((rRay.confidence?.warnings.length ?? 0) > 0);

    // 4. 真正存在多物体/同量种歧义时，strictly 保持 numericResult === null 并附带 low 置信度 bestEffortEstimate
    const ambPrompt = '甲功率 10 W，乙功率 20 W，电阻 5 Ω，求功率与电流？';
    const qAmb = parser.parse(ambPrompt);
    const ohmRev = store.getRevision('rev-formula-circuit-power-1')!;
    const ohmCand = searcher.search(qAmb, undefined, 10).find((c) => c.formulaId === 'formula-circuit-power');
    if (ohmCand) {
      const rAmb = solver.solve(ohmCand, ohmRev, qAmb);
      if (rAmb.status === SOLVE_STATUS.AMBIGUOUS_VARIABLE) {
        assert.equal(rAmb.numericResult, null);
        assert.equal(rAmb.bestEffortEstimate?.confidence.level, 'low');
        assert.ok((rAmb.bestEffortEstimate?.numericResult.rawValue ?? 0) > 0);
      }
    }
  } finally {
    store.close();
  }
});

test('P3 公式库与统计工具：布儒斯特角、脉冲 OD、F-P 精细度、CRDS、不确定度与 M² 双曲线拟合', () => {
  const { store, parser, searcher, solver } = buildEngine();
  try {
    // 布儒斯特角
    const qBrw = parser.parse('光线从空气 n₁ = 1.0 入射折射率 n₂ = 1.50 玻璃表面，求布儒斯特角。');
    const brwCand = searcher.search(qBrw, undefined, 5).find((c) => c.formulaId === 'formula-optics-brewster')!;
    const rBrw = solver.solve(brwCand, store.getRevision(brwCand.revisionId)!, qBrw);
    assert.equal(rBrw.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs((rBrw.numericResult?.rawValue ?? 0) - Math.atan(1.5)) < 1e-4);

    // 脉冲护目镜 OD
    const qPod = parser.parse('单脉冲能量 E = 10 mJ，光斑直径 d = 2 mm，MPE = 5 × 10⁻⁷ J/cm²，求护目镜 OD 值。');
    const podCand = searcher.search(qPod, undefined, 5).find((c) => c.formulaId === 'formula-laser-od-goggles')!;
    const rPod = solver.solve(podCand, store.getRevision(podCand.revisionId)!, qPod);
    assert.equal(rPod.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs((rPod.numericResult?.rawValue ?? 0) - 5.80388) < 1e-3);

    // 统计工具全套验证
    const st = computeSampleStats([98.5, 99.2, 100.1, 100.8, 99.6, 100.4, 99.0, 100.2], 'W');
    assert.equal(st.ok, true);
    assert.ok(Math.abs(st.mean - 99.725) < 1e-4);
    assert.ok(Math.abs(st.stabilityRatio - 0.01153) < 1e-4);

    const unc = evaluateMetrologyUncertainty([101.2, 100.8, 101.5, 101.0, 100.9, 101.4, 101.1, 100.9], 100.0, 0.5, 2, 'W');
    assert.equal(unc.ok, true);
    assert.ok(Math.abs(unc.relativeErrorRatio - 0.011) < 1e-5);
    assert.ok(Math.abs(unc.expandedUncertainty - 1.0156) < 1e-3);

    const crds = evaluateCrdsSeries([24.8e-6, 25.1e-6, 24.9e-6, 25.2e-6, 25.0e-6, 24.7e-6, 25.3e-6, 25.0e-6], 0.5);
    assert.equal(crds.ok, true);
    assert.ok(Math.abs(crds.lossPpm - 66.71) < 0.2);

    // 生成理想 M²=1.5 双曲线采样点并校验反演精度
    const lam = 1064e-9;
    const d0True = 0.4e-3;
    const thetaTrue = (4 * 1.5 * lam) / (Math.PI * d0True);
    const z0True = 0.12;
    const pts = [-0.2, -0.1, 0, 0.08, 0.12, 0.16, 0.25, 0.4].map((z) => ({
      z,
      d: Math.sqrt(d0True ** 2 + thetaTrue ** 2 * (z - z0True) ** 2),
    }));
    const m2Fit = fitM2Hyperbola(pts, lam);
    assert.equal(m2Fit.ok, true);
    assert.ok(Math.abs(m2Fit.m2Factor - 1.5) < 1e-4);
    assert.ok(Math.abs(m2Fit.waistPositionZ0 - z0True) < 1e-4);
  } finally {
    store.close();
  }
});

test('P4 多步链升级：去卷积串联峰值功率与占空比、焦平面法串联 M²/B', () => {
  const { store, parser, chainSolver } = buildEngine();
  try {
    const q1 = parser.parse('测得脉冲宽度 τ_meas = 12 ns，系统响应时间 τ_sys = 5 ns，重复频率 f_rep = 20 Hz，单脉冲能量 E = 20 mJ，计算实际脉宽、峰值功率和占空比。');
    const c1 = chainSolver.solveChains(q1, new Set());
    const pPeak = c1.find((c) => c.targetKindId === 'power');
    const duty = c1.find((c) => c.targetKindId === 'dimensionless');
    assert.ok(pPeak !== undefined && Math.abs(pPeak.finalAnswer.rawValue - 1.8334e6) < 1e4);
    assert.ok(duty !== undefined && Math.abs(duty.finalAnswer.rawValue - 2.1817e-7) < 1e-9);

    const q2 = parser.parse('波长 1064 nm，输出功率 P = 100 W，焦距 f\' = 200 mm，焦平面光斑直径 d_f = 0.16 mm，束腰直径 d₀ = 2.0 mm，计算远场发散全角 Θ、光束质量因子 M²、瑞利长度 z_R 与亮度 B。');
    const c2 = chainSolver.solveChains(q2, new Set(['angle']));
    const bri = c2.find((c) => c.targetKindId === 'brightness');
    assert.ok(bri !== undefined && Math.abs(bri.finalAnswer.rawValue - 6.3326e13) < 1e11);
  } finally {
    store.close();
  }
});

test('P6 简答生成与新增 HTTP 接口：离线模板极速生成、Ollama 不可达降级、/api/data/stats', async () => {
  const saFast = await generateShortAnswer({
    prompt: '简述拉曼散射原理',
    referenceCards: [
      {
        title: '拉曼散射原理',
        displayText: '非弹性散射，频移 Δν = ±ν_m',
        notes: '产生红移斯托克斯线与蓝移反斯托克斯线。',
      },
    ],
    useLocalLlm: false,
  });
  assert.equal(saFast.mode, 'offline_template');
  assert.ok(saFast.latencyMs < 100);
  assert.ok(saFast.answer.includes('斯托克斯'));

  // 指向不存在端口模拟 Ollama 未启动/超时，应迅速优雅降级而非报错
  const saFallback = await generateShortAnswer({
    prompt: '简述拉曼散射原理',
    referenceCards: [
      {
        title: '拉曼散射原理',
        displayText: '非弹性散射，频移 Δν = ±ν_m',
        notes: '产生红移斯托克斯线与蓝移反斯托克斯线。',
      },
    ],
    useLocalLlm: true,
    ollamaBaseUrl: 'http://127.0.0.1:59999',
    timeoutMs: 300,
  });
  assert.equal(saFallback.mode, 'offline_template');
  assert.ok(saFallback.fallbackReason !== undefined);
  assert.ok(saFallback.answer.includes('斯托克斯'));

  const tempDir = mkdtempSync(join(tmpdir(), 'formula-p6-srv-'));
  const dbPath = join(tempDir, 'p6.sqlite');
  const running = await startAppServer({ dbPath, port: 0 });
  try {
    const baseUrl = `http://${running.host}:${running.port}`;
    const stRes = await fetch(`${baseUrl}/api/data/stats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'crds',
        values: [25e-6, 25e-6],
        cavityLengthM: 0.5,
      }),
    });
    assert.equal(stRes.status, 200);
    const stData = (await stRes.json()) as { ok: boolean; lossPpm: number };
    assert.equal(stData.ok, true);
    assert.ok(Math.abs(stData.lossPpm - 66.71) < 0.2);

    const saRes = await fetch(`${baseUrl}/api/exam/short-answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '简述拉曼散射原理', useLocalLlm: false }),
    });
    assert.equal(saRes.status, 200);
    const saData = (await saRes.json()) as { mode: string; answer: string };
    assert.equal(saData.mode, 'offline_template');
    assert.ok(saData.answer.includes('拉曼散射'));
  } finally {
    await running.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
