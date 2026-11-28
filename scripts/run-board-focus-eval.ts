/**
 * 黑板 18 大考前串讲重点专项评测脚本（40 题：28 概念检索与简答 + 12 关联计算）。
 * 运行方式：node scripts/run-board-focus-eval.ts [--verbose]
 */
import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../contracts/src/index.ts';
import { FormulaStorage } from '../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../solver/src/chain_solver.ts';
import { buildOfflineTemplateShortAnswer } from '../solver/src/short_answer_generator.ts';
import { BOARD_FOCUS_BANK, type BoardFocusCase } from '../qa/benchmarks/board_focus_bank.ts';

export interface BoardFocusSummary {
  totalCases: number;
  passedCases: number;
  conceptTotal: number;
  conceptPassed: number;
  conceptTop1Hits: number;
  calcTotal: number;
  calcPassed: number;
  calcTargetsTotal: number;
  calcTargetsHit: number;
  failedDetails: Array<{ id: string; nodeTag: string; title: string; reason: string }>;
}

export function evaluateBoardFocusBank(
  cases: readonly BoardFocusCase[] = BOARD_FOCUS_BANK,
  verbose = false,
): BoardFocusSummary {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  const decisions = pack.formulas.map((f) => ({
    formulaId: f.formulaId,
    resolution: 'replace_existing' as const,
  }));
  store.validateAndImport(pack, decisions, false);

  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());

  let passedCases = 0;
  let conceptTotal = 0;
  let conceptPassed = 0;
  let conceptTop1Hits = 0;
  let calcTotal = 0;
  let calcPassed = 0;
  let calcTargetsTotal = 0;
  let calcTargetsHit = 0;
  const failedDetails: BoardFocusSummary['failedDetails'] = [];

  for (const tc of cases) {
    const qf = parser.parse(tc.prompt);
    const allCands = searcher.search(qf, undefined, 20);
    const active = allCands.filter((c) => c.passedEvidenceGate && !c.excludedByConflict).slice(0, 8);
    const display = active.length > 0 ? active : allCands.filter((c) => !c.excludedByConflict).slice(0, 8);

    if (tc.kind === 'concept') {
      conceptTotal++;
      const topIds = display.map((c) => c.formulaId);
      const top1Hit = tc.expectedTopFormulaIds.includes(topIds[0] ?? '');
      const top2Hit = topIds.slice(0, 2).some((id) => tc.expectedTopFormulaIds.includes(id));
      if (top1Hit) conceptTop1Hits++;

      const refCards = display
        .map((c) => store.getRevision(c.revisionId))
        .filter((r): r is NonNullable<typeof r> => Boolean(r && r.readOnlyReference))
        .slice(0, 2)
        .map((r) => ({ title: r.title, displayText: r.displayText, notes: r.notes }));

      const shortAns = buildOfflineTemplateShortAnswer({
        prompt: tc.prompt,
        referenceCards: refCards,
      });
      const hitTerms = tc.expectedNoteTerms.filter((t) =>
        shortAns.toLowerCase().includes(t.toLowerCase()),
      );
      const reqMin = tc.minNoteHits ?? Math.min(2, tc.expectedNoteTerms.length);
      const rankOk = tc.requireTop1 ? top1Hit : top2Hit;
      const termsOk = hitTerms.length >= reqMin;
      const ok = rankOk && termsOk;

      if (ok) {
        conceptPassed++;
        passedCases++;
      } else {
        const reason = `期望命中 [${tc.expectedTopFormulaIds.join('/')}]${tc.requireTop1 ? ' (Top-1)' : ' (Top-2)'}, 实际 Top-3=[${topIds.slice(0, 3).join(', ')}]; 要点词命中 ${hitTerms.length}/${tc.expectedNoteTerms.length} (要求 >= ${reqMin}, 命中: ${hitTerms.join(',')})`;
        failedDetails.push({ id: tc.id, nodeTag: tc.nodeTag, title: tc.title, reason });
        if (verbose) {
          console.log(`[FAIL] ${tc.id} (${tc.nodeTag}) ${tc.title} => ${reason}`);
        }
      }
      continue;
    }

    // 计算题评估
    calcTotal++;
    const solvedOutputs: Array<{ formulaId: string; value: number }> = [];
    const solvedKinds = new Set<string>();

    for (const cand of display) {
      const rev = store.getRevision(cand.revisionId)!;
      const res = solver.solve(cand, rev, qf);
      if (res.status === SOLVE_STATUS.COMPUTABLE && res.numericResult) {
        solvedOutputs.push({ formulaId: cand.formulaId, value: res.numericResult.rawValue });
        const sf = rev.solveForms.find((s) => s.solveFormId === res.solveFormId);
        const sl = sf ? rev.slots.find((s) => s.slotId === sf.targetSlotId) : undefined;
        if (sl) solvedKinds.add(sl.kindId);
      }
      if (res.additionalResults) {
        for (const extra of res.additionalResults) {
          if (extra.status === SOLVE_STATUS.COMPUTABLE && extra.numericResult) {
            solvedOutputs.push({ formulaId: cand.formulaId, value: extra.numericResult.rawValue });
          }
        }
      }
    }

    for (const ch of chainSolver.solveChains(qf, solvedKinds)) {
      if (ch.finalAnswer) {
        solvedOutputs.push({ formulaId: `chain:${ch.targetKindId}`, value: ch.finalAnswer.rawValue });
      }
    }

    let allTargetsOk = true;
    const missReasons: string[] = [];
    for (const t of tc.numericTargets) {
      calcTargetsTotal++;
      const tol = t.relTol ?? 0.03;
      const ok = solvedOutputs.some(
        (out) => Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, 1e-12),
      );
      if (ok) {
        calcTargetsHit++;
      } else {
        allTargetsOk = false;
        missReasons.push(`缺目标 ${t.label}=${t.expected.toPrecision(4)}`);
      }
    }

    if (allTargetsOk) {
      calcPassed++;
      passedCases++;
    } else {
      const reason = `${missReasons.join('; ')} | solved=[${solvedOutputs
        .slice(0, 5)
        .map((o) => `${o.formulaId}:${o.value.toPrecision(4)}`)
        .join(', ')}]`;
      failedDetails.push({ id: tc.id, nodeTag: tc.nodeTag, title: tc.title, reason });
      if (verbose) {
        console.log(`[FAIL] ${tc.id} (${tc.nodeTag}) ${tc.title} => ${reason}`);
      }
    }
  }

  store.close();
  return {
    totalCases: cases.length,
    passedCases,
    conceptTotal,
    conceptPassed,
    conceptTop1Hits,
    calcTotal,
    calcPassed,
    calcTargetsTotal,
    calcTargetsHit,
    failedDetails,
  };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('run-board-focus-eval.ts')
) {
  const verbose = process.argv.includes('--verbose');
  const s = evaluateBoardFocusBank(BOARD_FOCUS_BANK, verbose);
  console.log('\n=== 黑板 18 大核心重点专项评测结果 (40 题) ===');
  console.log(
    `总通过率: ${s.passedCases} / ${s.totalCases} (${((s.passedCases / s.totalCases) * 100).toFixed(1)}%)`,
  );
  console.log(
    `概念/选型/简答 (${s.conceptTotal} 题): 通过 ${s.conceptPassed}/${s.conceptTotal} (${((s.conceptPassed / s.conceptTotal) * 100).toFixed(1)}%) | Top-1 精准命中 ${s.conceptTop1Hits}/${s.conceptTotal}`,
  );
  console.log(
    `关联计算 (${s.calcTotal} 题): 整题 ${s.calcPassed}/${s.calcTotal} | 数值目标 ${s.calcTargetsHit}/${s.calcTargetsTotal}`,
  );
}
