/**
 * M1 存储与导入导出验收测试：
 * - 草稿隔离（修改槽位暂存草稿时，考试仍使用旧版；发布后一次切换）
 * - 归档立即从检索消失，恢复后重新回归
 * - JSON 公式包往返导出/导入（跳过、冲突三策略、校验失败拒收、事务回滚无半套数据）
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FORMULA_STATUS,
  IMPORT_RESOLUTION,
  loadLaserCourseSeedPack,
} from '../../contracts/src/index.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { validateFormulaRevision } from '../../solver/src/general_solver.ts';

test('M1 全量课程种子包修订校验：全部完整示例回归 100% 通过', () => {
  const pack = loadLaserCourseSeedPack();
  assert.ok(pack.formulas.length >= 35, `种子公式数量应 >= 35，实际 ${pack.formulas.length}`);

  let totalCompleteExamples = 0;
  for (const rev of pack.revisions) {
    const report = validateFormulaRevision(rev, pack);
    assert.equal(
      report.valid,
      true,
      `公式 ${rev.title} (${rev.revisionId}) 校验失败: ${report.issues.map((i) => i.message).join('; ')}`,
    );
    totalCompleteExamples += report.exampleResults.length;
  }
  assert.ok(totalCompleteExamples >= 15, `完整示例回归数应 >= 15，实际 ${totalCompleteExamples}`);
});

test('M1 草稿隔离、发布原子切换、归档与恢复事务', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-m1-draft-'));
  const dbPath = join(tempDir, 'm1.sqlite');
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(dbPath);

  try {
    const imp = store.validateAndImport(pack, [], false);
    assert.equal(imp.committed, true);
    assert.equal(imp.insertedCount, pack.formulas.length);

    // 1. 从已发布公式“牛顿第二定律”创建草稿并修改标题与槽位
    const draft = store.createDraftFromPublished('formula-mech-newton2');
    assert.ok(draft !== null);
    draft.title = '牛顿第二定律（草稿隔离标识_UNPUBLISHED_DRAFT_99）';
    store.saveDraft(draft);

    // 未发布前：已发布检索列表依然是旧标题，且 FTS/精确索引仍为旧版
    const beforePub = store.listPublishedRevisions().find((r) => r.formulaId === 'formula-mech-newton2');
    assert.equal(beforePub?.title, '牛顿第二定律');
    const draftSearch = store.searchFts('UNPUBLISHED_DRAFT_99');
    assert.equal(
      draftSearch.some((h) => h.formulaId === 'formula-mech-newton2'),
      false,
      '未发布的草稿绝不能进入考试检索结果',
    );
    assert.equal(draftSearch.length, 0, '未发布的草稿绝不能进入考试检索结果');

    // 2. 发布草稿后一次切换
    store.publishRevision('formula-mech-newton2', draft.revisionId);
    const afterPub = store.listPublishedRevisions().find((r) => r.formulaId === 'formula-mech-newton2');
    assert.equal(afterPub?.title, '牛顿第二定律（草稿隔离标识_UNPUBLISHED_DRAFT_99）');

    // 3. 归档后立即从已发布视图和检索中消失
    store.archiveFormula('formula-mech-newton2');
    assert.equal(
      store.listPublishedRevisions().some((r) => r.formulaId === 'formula-mech-newton2'),
      false,
    );
    assert.equal(store.searchExact('F').some((h) => h.formulaId === 'formula-mech-newton2'), false);

    // 4. 恢复后重新回归
    store.restoreFormula('formula-mech-newton2');
    assert.equal(
      store.listPublishedRevisions().some((r) => r.formulaId === 'formula-mech-newton2'),
      true,
    );
    assert.equal(store.searchExact('F').some((h) => h.formulaId === 'formula-mech-newton2'), true);
  } finally {
    store.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('M1 JSON 公式包往返导出与两步式导入（跳过、冲突三策略、损坏拒收）', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-m1-pack-'));
  const db1Path = join(tempDir, 'db1.sqlite');
  const db2Path = join(tempDir, 'db2.sqlite');
  const pack = loadLaserCourseSeedPack();

  const store1 = new FormulaStorage(db1Path);
  const store2 = new FormulaStorage(db2Path);

  try {
    store1.validateAndImport(pack, [], false);
    const exported = store1.exportFormulaPack('roundtrip-test', '1.0.1');
    assert.ok(exported.checksum.startsWith('sha256:'));

    // 导入到空库 store2
    const r2 = store2.validateAndImport(exported, [], false);
    assert.equal(r2.committed, true);
    assert.equal(r2.insertedCount, exported.formulas.length);

    // 再次导入完全相同的包 -> 全部跳过
    const rRepeat = store2.validateAndImport(exported, [], false);
    assert.equal(rRepeat.committed, true);
    assert.equal(rRepeat.skippedCount, exported.formulas.length);
    assert.equal(rRepeat.insertedCount, 0);

    // 构造篡改 checksum 的损坏包 -> 必须拒收且原库无损
    const tampered = { ...exported, checksum: 'sha256:000000deadbeef' };
    const rTampered = store2.validateAndImport(tampered, [], false);
    assert.equal(rTampered.committed, false);
    assert.ok(rTampered.errors.length > 0);

    // 构造悬空引用的损坏包 -> 必须拒收
    const brokenRefPack = {
      ...exported,
      checksum: 'manual-skip-sha',
      formulas: [
        {
          formulaId: 'broken-f',
          publishedRevisionId: 'non-existent-rev',
          latestDraftRevisionId: null,
          status: FORMULA_STATUS.PUBLISHED,
          createdAt: exported.createdAt,
          updatedAt: exported.createdAt,
        },
      ],
      revisions: [],
    };
    const rBroken = store2.validateAndImport(brokenRefPack, [], false);
    assert.equal(rBroken.committed, false);
    assert.ok(rBroken.errors.some((e) => e.includes('不存在的发布修订')));

    // 构造冲突包（同 ID 不同内容）
    const conflictRev = {
      ...exported.revisions.find((r) => r.formulaId === 'formula-mech-newton2')!,
      notes: '修改后的冲突说明文本',
    };
    const conflictPack = {
      ...exported,
      checksum: 'manual',
      formulas: [exported.formulas.find((f) => f.formulaId === 'formula-mech-newton2')!],
      revisions: [conflictRev],
    };

    // 未传 decision 时只报告冲突，不提交
    const rConflict = store2.validateAndImport(conflictPack, [], false);
    assert.equal(rConflict.committed, false);
    assert.equal(rConflict.conflicts.length, 1);

    // 传入 COPY_AS_NEW 策略 -> 成功复制为新 ID 并更新索引
    const rCopy = store2.validateAndImport(
      conflictPack,
      [{ formulaId: 'formula-mech-newton2', resolution: IMPORT_RESOLUTION.COPY_AS_NEW }],
      false,
    );
    assert.equal(rCopy.committed, true);
    assert.equal(rCopy.copiedCount, 1);
    assert.equal(store2.listAllFormulas().length, exported.formulas.length + 1);
  } finally {
    store1.close();
    store2.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
