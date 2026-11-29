/**
 * 五大核心高频专题常驻回归测试（50 题）：
 * 覆盖：光束质量分析、损伤阈值、护目镜等级、不确定度计算、激光安全等级分类。
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { CORE_FIVE_TOPICS_BANK } from '../benchmarks/core_five_topics_bank.ts';
import { evaluateCoreFiveTopics } from '../../scripts/run-core-five-eval.ts';

test('五大核心专题（光束质量/损伤阈值/护目镜/不确定度/安全分类）50 题全量回归通过', () => {
  const summary = evaluateCoreFiveTopics(CORE_FIVE_TOPICS_BANK, false);

  assert.equal(summary.totalCases, 50, `期望 50 题，实际 ${summary.totalCases}`);
  assert.deepEqual(
    summary.failedDetails,
    [],
    `五大核心专题存在未通过题目:\n${summary.failedDetails.map((d) => `${d.id} (${d.topic}): ${d.reason}`).join('\n')}`,
  );
  assert.equal(summary.passedCases, 50, `整题通过 ${summary.passedCases}/50`);
  assert.equal(summary.hitTargets, summary.totalTargets, `数值目标命中 ${summary.hitTargets}/${summary.totalTargets}`);
  assert.equal(summary.conceptPassed, summary.conceptTotal, `概念简答命中 ${summary.conceptPassed}/${summary.conceptTotal}`);
  assert.equal(summary.guardPassed, summary.guardTotal, `安全守门 ${summary.guardPassed}/${summary.guardTotal}`);
  assert.equal(summary.guardHighConfBreaches, 0, '不允许出现高置信度越界强算');

  for (const [topic, stat] of Object.entries(summary.byTopic)) {
    assert.equal(stat.total, 10, `专题 ${topic} 应有 10 题，实际 ${stat.total}`);
    assert.equal(stat.passed, 10, `专题 ${topic} 应全部通过 (${stat.passed}/${stat.total})`);
  }
});
