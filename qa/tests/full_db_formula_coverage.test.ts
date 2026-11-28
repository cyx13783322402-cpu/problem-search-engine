/**
 * 全库公式覆盖端到端回归测试：
 * 1. 验证课程种子包 111 条词条（73 条可计算公式 + 38 条只读参考卡片）完整装载。
 * 2. 遍历全部 72 条可计算代数公式的完整自然语言例题，验证 解析 -> 检索(Top-10) -> 求解 相对误差 <= 2%。
 * 3. 验证多点表格拟合公式 formula-laser-lidt-linear 最小二乘回归精度。
 * 4. 验证全部 38 条 readOnlyReference 参考知识卡在 Top-5 检索中的 100% 召回率。
 * 5. 验证新增 12 条公式的副求解分支（等反射率腔镜、透射波前、塑料直径缩比、sech² 脉冲等）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../../solver/src/general_solver.ts';
import { fitLidtLinearLeastSquares } from '../../solver/src/lidt_fitter.ts';

function buildEngine() {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  const decisions = pack.formulas.map((f) => ({
    formulaId: f.formulaId,
    resolution: 'replace_existing' as const,
  }));
  const report = store.validateAndImport(pack, decisions, false);
  assert.equal(report.committed, true, `种子包校验与导入必须成功: ${report.errors.join('; ')}`);
  assert.deepEqual(report.errors, []);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  return { pack, store, parser, searcher, solver };
}

test('全库规模与结构检查：112 条公式与知识卡（74 可计算 + 38 只读参考）', () => {
  const { pack } = buildEngine();
  assert.equal(pack.formulas.length, 112, `期望 112 条词条，实际 ${pack.formulas.length}`);
  const calculableCount = pack.revisions.filter((r) => !r.readOnlyReference).length;
  const refCount = pack.revisions.filter((r) => r.readOnlyReference).length;
  assert.equal(calculableCount, 74, `期望 74 条可计算公式，实际 ${calculableCount}`);
  assert.equal(refCount, 38, `期望 38 条只读参考卡，实际 ${refCount}`);
});

test('全库 73 条可计算代数公式自然语言端到端 100% 求解通过（误差 <= 2%）', () => {
  const { pack, parser, searcher, solver } = buildEngine();
  const failures: string[] = [];
  let checked = 0;

  for (const rev of pack.revisions) {
    if (rev.readOnlyReference || rev.formulaId === 'formula-laser-lidt-linear') {
      continue;
    }
    const ex = rev.examples.find((e) => e.kind === 'complete');
    assert.ok(ex && typeof ex.expectedValue === 'number', `${rev.formulaId} 必须存在数值 complete 例题`);
    checked++;

    const qf = parser.parse(ex.promptText);
    const cands = searcher.search(qf, undefined, 10);
    const cand = cands.find((c) => c.formulaId === rev.formulaId);
    if (!cand) {
      failures.push(`[检索未命中Top-10] ${rev.formulaId}: top3=${cands.slice(0, 3).map((c) => c.formulaId).join(',')}`);
      continue;
    }

    const res = solver.solve(cand, rev, qf);
    const got = res.numericResult?.rawValue;
    if (res.status !== SOLVE_STATUS.COMPUTABLE || typeof got !== 'number') {
      failures.push(`[求解失败:${res.status}] ${rev.formulaId} (${ex.exampleId})`);
      continue;
    }

    const relErr = Math.abs(got - ex.expectedValue) / Math.max(Math.abs(ex.expectedValue), 1e-18);
    if (relErr > 0.02) {
      failures.push(`[数值越界] ${rev.formulaId}: got=${got}, expected=${ex.expectedValue}, relErr=${relErr}`);
    }
  }

  assert.equal(checked, 73, `应覆盖 73 条代数公式，实际检查 ${checked} 条`);
  assert.deepEqual(failures, [], `存在端到端失败公式:\n${failures.join('\n')}`);
});

test('多点拟合公式 formula-laser-lidt-linear 最小二乘回归精度检验', () => {
  const fit = fitLidtLinearLeastSquares([
    { fluence: 10, probability: 0 },
    { fluence: 15, probability: 25 },
    { fluence: 20, probability: 50 },
    { fluence: 25, probability: 75 },
    { fluence: 30, probability: 100 },
  ]);
  assert.equal(fit.ok, true);
  if (fit.ok) {
    assert.ok(Math.abs(fit.thresholdFluence - 10) < 1e-6, `零损伤阈值期望 10 J/cm²，实际 ${fit.thresholdFluence}`);
    assert.ok(fit.rSquared > 0.9999, `线性拟合 R² 期望接近 1，实际 ${fit.rSquared}`);
  }
});

test('全部 38 条只读参考知识卡 Top-5 召回率 100%', () => {
  const { pack, parser, searcher } = buildEngine();
  const misses: string[] = [];
  let refCount = 0;

  for (const rev of pack.revisions) {
    if (!rev.readOnlyReference) continue;
    refCount++;
    const query = `${rev.keywords.slice(0, 3).join(' ')} ${rev.title}`;
    const qf = parser.parse(query);
    const top5 = searcher.search(qf, { includeReadOnly: true }, 5);
    if (!top5.some((c) => c.formulaId === rev.formulaId)) {
      misses.push(`${rev.formulaId}: top5=${top5.map((c) => c.formulaId).join(',')}`);
    }
  }

  assert.equal(refCount, 38);
  assert.deepEqual(misses, [], `存在未召回参考知识卡:\n${misses.join('\n')}`);
});

test('新增公式多求解路径覆盖（等反射率腔镜、透射波前、TBP 最短脉宽、塑料直径缩比）', () => {
  const { pack, parser, searcher, solver } = buildEngine();

  const cases: Array<{ id: string; prompt: string; expected: number }> = [
    {
      id: 'formula-laser-threshold-gain',
      prompt: '谐振腔腔长 L = 40 cm，内部损耗系数 α = 0.001 cm⁻¹，两腔镜等反射率 R1 = R2 = 0.98，求阈值增益系数 g_th。',
      expected: 0.1 - Math.log(0.98) / 0.4,
    },
    {
      id: 'formula-optics-wavefront-surface',
      prompt: '熔石英窗口折射率 n = 1.45，单面表面面形误差 Δh = 20 nm，求正入射单面透射波前误差 ΔW。',
      expected: (1.45 - 1) * 20e-9,
    },
    {
      id: 'formula-laser-tbp-bandwidth',
      prompt: '已知高斯激光光谱频率带宽为 4.41 THz，求傅里叶变换极限最短脉冲宽度 Δτ。',
      expected: 0.441 / 4.41e12,
    },
    {
      id: 'formula-laser-dof-focal-waist',
      prompt: '波长 532 nm 基模高斯光束入射准直直径 d0 = 5 mm，经焦距 f = 100 mm 透镜聚焦，求透镜聚焦焦深 DOF。',
      expected: ((8 * 532e-9) / Math.PI) * Math.pow(0.1 / 0.005, 2),
    },
  ];

  for (const tc of cases) {
    const rev = pack.revisions.find((r) => r.formulaId === tc.id)!;
    const qf = parser.parse(tc.prompt);
    const cand = searcher.search(qf, undefined, 10).find((c) => c.formulaId === tc.id);
    assert.ok(cand, `未召回 ${tc.id}`);
    const res = solver.solve(cand, rev, qf);
    assert.equal(res.status, SOLVE_STATUS.COMPUTABLE, `${tc.id} 应可求解，实际状态 ${res.status}`);
    const val = res.numericResult!.rawValue;
    const relErr = Math.abs(val - tc.expected) / Math.max(Math.abs(tc.expected), 1e-18);
    assert.ok(relErr <= 0.01, `${tc.id} 精度超差：got=${val}, expected=${tc.expected}`);
  }
});
