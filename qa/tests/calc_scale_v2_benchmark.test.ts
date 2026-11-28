/**
 * +120 题大规模计算基准 V2（及 V1+V2 合计 180 题总集）常驻回归测试：
 * 覆盖 G_inverse_full(30)、H_units_variants(30)、I_deep_chains(25)、J_batch_stats(20)、K_boundary_guards(15)。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { CALC_ITERATION_BANK } from '../benchmarks/calc_iteration_bank.ts';
import { CALC_SCALE_BANK_V2 } from '../benchmarks/calc_scale_bank_v2.ts';
import { evaluateCalcScaleCases } from '../../scripts/run-calc-scale-eval.ts';

test('120 题大规模计算基准 V2：五大高压分组整题与 164 项数值目标 100% 命中，安全守门 10/10 零越界', () => {
  const summary = evaluateCalcScaleCases(CALC_SCALE_BANK_V2, false);

  assert.equal(summary.totalCases, 120, `期望 120 题，实际 ${summary.totalCases}`);
  assert.deepEqual(
    summary.failedDetails,
    [],
    `V2 基准存在未通过题目:\n${summary.failedDetails.map((d) => `${d.id}: ${d.reason}`).join('\n')}`,
  );
  assert.equal(summary.passedCases, 120, `V2 整题通过 ${summary.passedCases}/120`);
  assert.equal(summary.hitTargets, summary.totalTargets, `V2 目标命中 ${summary.hitTargets}/${summary.totalTargets}`);
  assert.equal(summary.guardPassed, 10, `V2 安全守门 ${summary.guardPassed}/10`);
  assert.equal(summary.guardHighConfBreaches, 0, '不允许出现高置信度越界强算');

  for (const [grp, gStat] of Object.entries(summary.byGroup)) {
    assert.equal(gStat.passed, gStat.total, `V2 分组 ${grp} 应全部通过 (${gStat.passed}/${gStat.total})`);
  }
});

test('V1(60) + V2(120) 合计 180 题计算基准总集全量回归通过', () => {
  const all180 = [...CALC_ITERATION_BANK, ...CALC_SCALE_BANK_V2];
  const summary = evaluateCalcScaleCases(all180, false);

  assert.equal(summary.totalCases, 180, `期望 180 题，实际 ${summary.totalCases}`);
  assert.equal(summary.passedCases, 180, `180 题全集通过 ${summary.passedCases}/180`);
  assert.equal(summary.hitTargets, summary.totalTargets, `180 题全集目标命中 ${summary.hitTargets}/${summary.totalTargets}`);
  assert.equal(summary.guardHighConfBreaches, 0, '180 题全集不允许出现高置信度越界强算');
});
