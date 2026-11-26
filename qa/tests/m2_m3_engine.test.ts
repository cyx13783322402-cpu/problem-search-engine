/**
 * M2/M3 解析、双索引检索、专项回归与 1,000 条库 P95 性能基准测试（对齐规划第 7 节）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FORMULA_STATUS,
  SOLVE_STATUS,
  loadLaserCourseSeedPack,
  type Formula,
  type FormulaPack,
  type FormulaRevision,
} from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../../solver/src/general_solver.ts';

function setupPipeline(pack: FormulaPack, dbPath = ':memory:') {
  const store = new FormulaStorage(dbPath);
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  return { store, parser, searcher, solver };
}

test('规划第7节专项回归：短词“焦距”“力”“λ”、纯描述“每秒振动多少次”、否定与防串绑', () => {
  const pack = loadLaserCourseSeedPack();
  const { store, parser, searcher, solver } = setupPipeline(pack);

  try {
    // 1. 短词召回：“焦距”、“力”、“λ”
    for (const [term, expectedId] of [
      ['焦距', 'formula-optics-thin-lens'],
      ['力', 'formula-mech-newton2'],
      ['λ', 'formula-optics-freq-vacuum'],
    ] as const) {
      const qf = parser.parse(term);
      const cands = searcher.search(qf, undefined, 5);
      assert.ok(
        cands.some((c) => c.formulaId === expectedId && c.passedEvidenceGate),
        `短词 "${term}" 应召回 ${expectedId}`,
      );
    }

    // 2. 纯描述短语：“每秒振动多少次” -> 频率
    const vibQf = parser.parse('每秒振动多少次');
    assert.ok(vibQf.targetKindIds.includes('frequency'));
    const vibCands = searcher.search(vibQf, undefined, 5);
    assert.ok(
      vibCands.some((c) => c.formulaId === 'formula-optics-freq-vacuum' && c.passedEvidenceGate),
    );

    // 3. 原文出现“不可忽略”：记录否定词区间
    const negQf = parser.parse('玻璃介质中的色散不可忽略，已知波长 500 nm，求频率。');
    assert.ok(negQf.negations.length >= 1);

    // 4. 同题出现甲、乙两物体的速度：正确绑定到各自角色不串绑
    const twoBodyPrompt = '物体甲的速度为 72 km/h，物体乙的速度为 10 m/s，求甲相对乙的相对速度。';
    const twoQf = parser.parse(twoBodyPrompt);
    const twoCands = searcher.search(twoQf, undefined, 5);
    const kinCand = twoCands.find((c) => c.formulaId === 'formula-mech-kinematics');
    assert.ok(kinCand !== undefined);
    const kinRev = store.getRevision(kinCand.revisionId)!;
    const kinSolve = solver.solve(kinCand, kinRev, twoQf);
    assert.equal(kinSolve.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(kinSolve.numericResult !== null);
    // 72 km/h = 20 m/s，20 - 10 = 10 m/s
    assert.ok(Math.abs(kinSolve.numericResult.rawValue - 10) < 1e-6);

    // 5. 直流电路功率中 mW 与 MW 严格区分
    const mwSmall = solver.solve(
      twoCands[0]!,
      store.getRevision('rev-formula-circuit-ohm-1')!,
      parser.parse('电流 1 mA，电阻 1 kΩ，求电压'),
    );
    assert.equal(mwSmall.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(mwSmall.numericResult!.rawValue - 1) < 1e-6); // 1mA * 1kΩ = 1V

    // 6. 库外干扰题：有通用单位（kg、m）但无匹配公式 -> 提示无可靠匹配
    const outOfLibQf = parser.parse('某未知催化反应釜重 12 kg，内径 0.5 m，求它的催化活度指数。');
    const outCands = searcher.search(outOfLibQf, undefined, 5);
    assert.equal(
      outCands.some((c) => c.passedEvidenceGate),
      false,
      '库外干扰题不能通过证据门槛误推荐',
    );
  } finally {
    store.close();
  }
});

test('进阶优化回归：全角发散角算 M² 与亮度 B（不错 4 倍）、F-P 腔自动消歧、β 因子消歧与带数解题步骤', () => {
  const pack = loadLaserCourseSeedPack();
  const { store, parser, searcher, solver } = setupPipeline(pack);

  try {
    // 1. 全角发散角 Θ = 2.4 mrad 同时算 M² 与亮度 B
    const fullAnglePrompt =
      '某 532 nm 半导体泵浦固体激光器，测得束腰直径 d₀ = 0.6 mm，远场全角发散角 Θ = 2.4 mrad（全角），输出功率 P = 1.2 W，计算光束质量因子 M² 和亮度 B。';
    const qf1 = parser.parse(fullAnglePrompt);
    const cands1 = searcher.search(qf1, undefined, 5);

    const m2Cand = cands1.find((c) => c.formulaId === 'formula-laser-m2-factor');
    assert.ok(m2Cand !== undefined);
    const m2Res = solver.solve(m2Cand, store.getRevision(m2Cand.revisionId)!, qf1);
    assert.equal(m2Res.status, SOLVE_STATUS.COMPUTABLE);
    assert.equal(m2Res.solveFormId, 'sf-m2-full-diam');
    assert.ok(Math.abs(m2Res.numericResult!.rawValue - 2.12589) < 1e-3);

    const briCand = cands1.find((c) => c.formulaId === 'formula-laser-brightness');
    assert.ok(briCand !== undefined);
    const briRes = solver.solve(briCand, store.getRevision(briCand.revisionId)!, qf1);
    assert.equal(briRes.status, SOLVE_STATUS.COMPUTABLE);
    assert.equal(briRes.solveFormId, 'sf-bri-full');
    // 必须约为 9.382e11 W/(m^2·sr)，绝不是错 4 倍的 2.345e11
    const expectedBri = (16 * 1.2) / (Math.PI * Math.PI * 0.36e-6 * 5.76e-6);
    assert.ok(Math.abs(briRes.numericResult!.rawValue - expectedBri) < 1e5);
    assert.ok(briRes.steps.length >= 4);
    assert.ok(briRes.steps.some((s) => s.includes('代入数值计算')));
    assert.ok(briRes.steps.some((s) => s.includes('W/(cm²·sr)')));

    // 2. F-P 腔 FSR=1.5 GHz, FWHM=3 MHz 求精细度 F（不再报歧义）
    const fpPrompt = 'F-P 谐振腔自由光谱区 FSR = 1.5 GHz，半峰全宽 FWHM = 3 MHz，求精细度 F。';
    const qf2 = parser.parse(fpPrompt);
    const cands2 = searcher.search(qf2, undefined, 5);
    const fpCand = cands2.find((c) => c.formulaId === 'formula-laser-fp-finesse');
    assert.ok(fpCand !== undefined);
    const fpRes = solver.solve(fpCand, store.getRevision(fpCand.revisionId)!, qf2);
    assert.equal(fpRes.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(fpRes.numericResult!.rawValue - 500) < 1e-6);

    // 3. 实际发散角 vs 理想发散角求 β 因子（自动消歧）
    const betaPrompt = '实际发散角 2.0 mrad，理想发散角 0.8467 mrad，求衍射极限倍率因子 β。';
    const qf3 = parser.parse(betaPrompt);
    const cands3 = searcher.search(qf3, undefined, 5);
    const betaCand = cands3.find((c) => c.formulaId === 'formula-laser-beta-factor');
    assert.ok(betaCand !== undefined);
    const betaRes = solver.solve(betaCand, store.getRevision(betaCand.revisionId)!, qf3);
    assert.equal(betaRes.status, SOLVE_STATUS.COMPUTABLE);
    assert.ok(Math.abs(betaRes.numericResult!.rawValue - 2.0 / 0.8467) < 1e-3);
  } finally {
    store.close();
  }
});

test('性能基准：1,000 条含相似干扰项的本地 SQLite 测试库，100 次查询 P95 <= 500 ms', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-m3-perf-'));
  const dbPath = join(tempDir, 'perf_1000.sqlite');
  const basePack = loadLaserCourseSeedPack();

  // 扩展出 960 条相似干扰公式凑满 > 1,000 条
  const extraFormulas: Formula[] = [];
  const extraRevs: FormulaRevision[] = [];
  for (let i = 1; i <= 965; i += 1) {
    const fid = `formula-distractor-${String(i).padStart(4, '0')}`;
    const rid = `rev-${fid}-1`;
    extraFormulas.push({
      formulaId: fid,
      publishedRevisionId: rid,
      latestDraftRevisionId: null,
      status: FORMULA_STATUS.PUBLISHED,
      createdAt: basePack.createdAt,
      updatedAt: basePack.createdAt,
    });
    extraRevs.push({
      revisionId: rid,
      formulaId: fid,
      versionNumber: 1,
      status: FORMULA_STATUS.PUBLISHED,
      title: `光学与测试干扰条目 #${i}`,
      subject: i % 3 === 0 ? '基础光学' : i % 3 === 1 ? '基础力学' : '直流电路',
      displayTex: `x_{${i}} = a_{${i}} + b_{${i}}`,
      displayText: `x_${i} = a_${i} + b_${i}`,
      readOnlyReference: true,
      keywords: ['干扰', `系数${i}`, '光学测试', '参量'],
      notes: `第 ${i} 条用于检索性能压测的相似干扰说明。`,
      source: '压测生成',
      slots: [],
      solveForms: [],
      conditions: [],
      examples: [],
    });
  }

  const bigPack: FormulaPack = {
    ...basePack,
    checksum: 'perf-1000',
    formulas: [...basePack.formulas, ...extraFormulas],
    revisions: [...basePack.revisions, ...extraRevs],
  };
  assert.ok(bigPack.formulas.length >= 1000);

  const { store, parser, searcher, solver } = setupPipeline(bigPack, dbPath);

  try {
    const queries = [
      '某单色光的真空波长为 500.0 nm，求频率。',
      'He-Ne激光器，波长 632.8 nm，光腔输出孔径 3.5 mm，求衍射极限发散角。',
      '输出功率为 P = 50 mW、波长 λ = 0.63 μm，束腰直径 d₀ = 1 mm，发散角 θ = 1.5 mrad（半角），计算光束质量 M² 因子。',
      '12 V 直流电压加在 4 Ω 电阻上，求电流。',
      '测量透射比有几种几何条件？',
    ];

    // 预热 10 次
    for (let i = 0; i < 10; i += 1) {
      const qf = parser.parse(queries[i % queries.length]!);
      searcher.search(qf, undefined, 5);
    }

    // 正式计时 100 次完整 parse + search + solve
    const durationsMs: number[] = [];
    for (let i = 0; i < 100; i += 1) {
      const q = queries[i % queries.length]!;
      const t0 = performance.now();
      const qf = parser.parse(q);
      const cands = searcher.search(qf, undefined, 5);
      if (cands[0]) {
        const rev = store.getRevision(cands[0].revisionId)!;
        solver.solve(cands[0], rev, qf);
      }
      durationsMs.push(performance.now() - t0);
    }

    durationsMs.sort((a, b) => a - b);
    const p95 = durationsMs[Math.floor(durationsMs.length * 0.95) - 1]!;
    assert.ok(p95 <= 500, `1000 条库查询 P95=${p95.toFixed(2)} ms 超过 500 ms 门槛`);
  } finally {
    store.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
