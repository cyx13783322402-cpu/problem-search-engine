/**
 * 84 题全场景泛化能力自动化回归验收测试：
 * 断言 6 大题型分类（单步、表达/单位变体、反向求解、多步链、概念简答、安全红线）全部 100% 通过。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateGeneralizationSuite } from '../../scripts/run-generalization-eval.ts';

test('84题泛化训练基准：6大类题型全覆盖 100% 通过', () => {
  const report = evaluateGeneralizationSuite();
  assert.ok(report.total >= 80, `期望评测用例 >= 80 道，实际 ${report.total}`);
  assert.equal(
    report.failures.length,
    0,
    `存在泛化失败项：\n${report.failures.map((f) => `[${f.id}|${f.category}] ${f.reason}`).join('\n')}`,
  );
  assert.equal(report.passedCount, report.total);
  for (const [category, stat] of Object.entries(report.byCategory)) {
    assert.equal(stat.passed, stat.total, `分类 ${category} 存在未通过用例`);
  }
});
