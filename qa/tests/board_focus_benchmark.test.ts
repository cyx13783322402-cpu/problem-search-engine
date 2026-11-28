/**
 * 黑板板书 18 大考前串讲重点常驻回归测试（共 40 题）：
 * - 概念/选型/设备/材料简答检索 24 题：断言核心重点卡片命中 Top-1 与离线简答要点覆盖；
 * - 关联计算 16 题（含远场指向稳定性与激光雷达飞行时间测距正逆算）：断言 100% 精准求解。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { BOARD_FOCUS_BANK } from '../benchmarks/board_focus_bank.ts';
import { evaluateBoardFocusBank } from '../../scripts/run-board-focus-eval.ts';

test('黑板 18 大核心重点 40 题全量回归：概念 Top-1 精准召回与关联计算 100% 通过', () => {
  const summary = evaluateBoardFocusBank(BOARD_FOCUS_BANK, false);

  assert.equal(summary.totalCases, 40, `期望 40 题，实际 ${summary.totalCases}`);
  assert.deepEqual(
    summary.failedDetails,
    [],
    `存在黑板重点未通过题目:\n${summary.failedDetails.map((d) => `${d.id}: ${d.reason}`).join('\n')}`,
  );
  assert.equal(summary.passedCases, 40, `黑板重点总通过 ${summary.passedCases}/40`);
  assert.equal(summary.conceptPassed, summary.conceptTotal);
  assert.ok(
    summary.conceptTop1Hits >= summary.conceptTotal - 1,
    `Top-1 精准命中期望 >= ${summary.conceptTotal - 1}/${summary.conceptTotal}，实际 ${summary.conceptTop1Hits}`,
  );
  assert.equal(summary.calcPassed, summary.calcTotal);
  assert.equal(summary.calcTargetsHit, summary.calcTargetsTotal);
});
