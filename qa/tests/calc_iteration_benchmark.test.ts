/**
 * 60 题计算迭代基准常驻回归测试：
 * 覆盖 A_inverse(12)、B_colloquial(14)、C_multistep(14)、D_comprehensive(8)、E_data_series(6)、F_safety_guard(6)。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateCalcIterationBank } from '../../scripts/run-calc-iteration-eval.ts';

test('60 题计算迭代基准：六大题型整题全过率与 98 项数值目标 100% 命中，安全守门 100% 拦截', () => {
  const summary = evaluateCalcIterationBank(false);

  assert.equal(summary.totalCases, 60, `期望 60 题，实际 ${summary.totalCases}`);
  assert.deepEqual(
    summary.failedDetails,
    [],
    `存在计算迭代未通过题目:\n${summary.failedDetails.map((d) => `${d.id}: ${d.reason}`).join('\n')}`,
  );
  assert.equal(summary.passedCases, 60, `整题通过 ${summary.passedCases}/60`);
  assert.equal(summary.hitTargets, summary.totalTargets, `数值目标命中 ${summary.hitTargets}/${summary.totalTargets}`);
  assert.equal(summary.guardPassed, summary.guardTotal, `安全守门 ${summary.guardPassed}/${summary.guardTotal}`);

  for (const [grp, gStat] of Object.entries(summary.byGroup)) {
    assert.equal(gStat.passed, gStat.total, `分组 ${grp} 应全部通过 (${gStat.passed}/${gStat.total})`);
  }
});
