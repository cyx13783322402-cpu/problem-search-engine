/**
 * 多步自动链式推导引擎专项验收测试套件：
 * - 2 步链（脉冲能量+重频+光束直径 -> 辐照度 E 与护目镜 OD）
 * - 2 步链（焦距+焦面光斑半径+束腰直径+波长 -> M²）
 * - 3 步链（脉冲能量+重频+束腰半径+焦距+焦面光斑 -> 亮度 B）
 * - 3 步链（波长+束腰半径+焦距+焦面光斑 -> β 因子）
 * - 缺量安全红线与 /api/exam/query 端到端冒烟测试
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadLaserCourseSeedPack } from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { MultiStepChainSolver } from '../../solver/src/chain_solver.ts';
import { startAppServer } from '../../app/src/server.ts';

function createChainPipeline() {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());
  return { store, parser, chainSolver };
}

test('2步链：脉冲能量 + 重频 + 光束直径 -> 平均辐照度 E 与护目镜 OD', () => {
  const { store, parser, chainSolver } = createChainPipeline();
  try {
    const prompt =
      '某 355 nm 重复脉冲紫外激光器，单脉冲能量 0.3 mJ，重复频率 10 kHz，光束直径 3 mm，求平均辐照度 E 和所需护目镜 OD 值。';
    const facts = parser.parse(prompt);
    const chains = chainSolver.solveChains(facts, new Set());

    const irrChain = chains.find((c) => c.targetKindId === 'irradiance');
    assert.ok(irrChain !== undefined, '应推导出辐照度 E 多步链');
    assert.equal(irrChain.totalSteps, 2);
    // P_avg = 0.3mJ * 10kHz = 3 W; E = 4*3/(pi*0.003^2) ≈ 424413.18 W/m^2
    const expectedE = (4 * 3) / (Math.PI * 9e-6);
    assert.ok(Math.abs(irrChain.finalAnswer.rawValue - expectedE) < 10);

    const odChain = chains.find((c) => c.targetKindId === 'dimensionless');
    assert.ok(odChain !== undefined, '应推导出护目镜 OD 多步链');
    assert.equal(odChain.totalSteps, 2);
    assert.ok(Math.abs(odChain.finalAnswer.rawValue - Math.log10(expectedE / 10)) < 0.01);
    assert.ok(odChain.combinedSteps.some((s) => s.includes('OD ≥ 5')));
  } finally {
    store.close();
  }
});

test('2步链：焦距 + 焦面光斑半径 + 束腰直径 + 波长 -> 光束质量因子 M²', () => {
  const { store, parser, chainSolver } = createChainPipeline();
  try {
    const prompt =
      '某 1064 nm 激光器束腰直径 0.8 mm，经焦距 250 mm 透镜聚焦后焦面光斑半径 0.5 mm，求光束质量因子 M²。';
    const facts = parser.parse(prompt);
    const chains = chainSolver.solveChains(facts, new Set());

    const m2Chain = chains.find((c) => c.targetKindId === 'm2_factor');
    assert.ok(m2Chain !== undefined, '应推导出 M² 多步链');
    assert.equal(m2Chain.totalSteps, 2);
    // θ = 0.5mm / 250mm = 0.002 rad; M² = pi * 0.8e-3 * 0.002 / (2 * 1064e-9) ≈ 2.362
    const expectedM2 = (Math.PI * 0.8e-3 * 0.002) / (2 * 1064e-9);
    assert.ok(Math.abs(m2Chain.finalAnswer.rawValue - expectedM2) < 1e-4);
  } finally {
    store.close();
  }
});

test('3步链：单脉冲能量 + 重频 + 束腰半径 + 焦距 + 焦面光斑 -> 亮度 B（含半径转直径）', () => {
  const { store, parser, chainSolver } = createChainPipeline();
  try {
    const prompt =
      '某激光器单脉冲能量 0.2 mJ，重复频率 1 kHz，束腰半径 0.4 mm，经焦距 250 mm 透镜聚焦后焦面光斑半径 0.5 mm，求激光亮度 B。';
    const facts = parser.parse(prompt);
    const chains = chainSolver.solveChains(facts, new Set());

    const briChain = chains.find((c) => c.targetKindId === 'brightness');
    assert.ok(briChain !== undefined, '应推导出亮度 B 多步链');
    assert.equal(briChain.totalSteps, 4); // P_avg + d0=2*w0 + theta=wf/f + B
    // P_avg = 0.2 W, d0 = 0.8 mm, theta = 0.002 rad -> B = 4*0.2 / (pi^2 * 0.8e-3^2 * 0.002^2) ≈ 3.166e10
    const expectedB = (4 * 0.2) / (Math.PI * Math.PI * 0.64e-6 * 4e-6);
    assert.ok(Math.abs(briChain.finalAnswer.rawValue - expectedB) < 1e5);
    assert.ok(briChain.combinedSteps.some((s) => s.includes('W/(cm²·sr)')));
  } finally {
    store.close();
  }
});

test('多步链：波长 + 束腰半径 + 焦距 + 焦面光斑 -> 衍射极限倍率因子 β（理想角与实际角防混）', () => {
  const { store, parser, chainSolver } = createChainPipeline();
  try {
    const prompt =
      '某 1064 nm 激光器束腰半径 0.4 mm，用焦距 250 mm 透镜聚焦测得焦面光斑半径 0.5 mm，求衍射极限倍率因子 β。';
    const facts = parser.parse(prompt);
    const chains = chainSolver.solveChains(facts, new Set());

    const betaChain = chains.find((c) => c.targetKindId === 'dimensionless');
    assert.ok(betaChain !== undefined, '应推导出 β 因子多步链');
    assert.equal(betaChain.totalSteps, 3);
    const thetaReal = 0.5e-3 / 0.25;
    const thetaIdeal = 1064e-9 / (Math.PI * 0.4e-3);
    const expectedBeta = thetaReal / thetaIdeal;
    assert.ok(Math.abs(betaChain.finalAnswer.rawValue - expectedBeta) < 1e-3);
  } finally {
    store.close();
  }
});

test('安全红线与 HTTP /api/exam/query 端到端多步推导冒烟测试', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-chain-srv-'));
  const dbPath = join(tempDir, 'chain.sqlite');
  const running = await startAppServer({ dbPath, port: 0 });

  try {
    const baseUrl = `http://${running.host}:${running.port}`;

    // 1. /api/health 报告分支模式
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = (await healthRes.json()) as { branchMode: string; maxChainDepth: number };
    assert.equal(health.branchMode, 'multi-step-chaining');
    assert.equal(health.maxChainDepth, 3);

    // 2. 多步题通过 API 正确返回 chainResults
    const qRes = await fetch(`${baseUrl}/api/exam/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: '某 1064 nm 激光器束腰直径 0.8 mm，经焦距 250 mm 透镜聚焦后焦面光斑半径 0.5 mm，求光束质量因子 M²。',
      }),
    });
    assert.equal(qRes.status, 200);
    const qData = (await qRes.json()) as {
      hasReliableMatch: boolean;
      chainResults: Array<{ targetKindId: string; totalSteps: number; finalAnswer: { rawValue: number } }>;
    };
    assert.equal(qData.hasReliableMatch, true);
    assert.equal(qData.chainResults.length, 1);
    assert.equal(qData.chainResults[0]!.targetKindId, 'm2_factor');
    assert.ok(Math.abs(qData.chainResults[0]!.finalAnswer.rawValue - 2.362) < 1e-2);

    // 3. 缺关键量时绝不编造多步答案
    const missingRes = await fetch(`${baseUrl}/api/exam/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: '某 1064 nm 激光器束腰直径 0.8 mm，求光束质量因子 M²。',
      }),
    });
    const missingData = (await missingRes.json()) as { chainResults: unknown[] };
    assert.equal(missingData.chainResults.length, 0);
  } finally {
    await running.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
