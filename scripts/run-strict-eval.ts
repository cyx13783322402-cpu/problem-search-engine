/**
 * P0 严格评测基线运行脚本（只输入试卷原题原文，统计真实得分与“错误自信率”）。
 */
import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../contracts/src/index.ts';
import { FormulaStorage } from '../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../solver/src/chain_solver.ts';
import { fitLidtLinearLeastSquares } from '../solver/src/lidt_fitter.ts';
import { autoEvaluateDataSeries } from '../solver/src/stats_tools.ts';
import { STRICT_MOCK_EXAM_CASES, type StrictExamQuestion } from '../qa/benchmarks/mock_exams_strict.ts';

function main(): void {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());

  const examScores: Record<number, { fill: number; choice: number; short: number; calc: number; total: number }> = {
    1: { fill: 0, choice: 0, short: 0, calc: 0, total: 0 },
    2: { fill: 0, choice: 0, short: 0, calc: 0, total: 0 },
    3: { fill: 0, choice: 0, short: 0, calc: 0, total: 0 },
    4: { fill: 0, choice: 0, short: 0, calc: 0, total: 0 },
    5: { fill: 0, choice: 0, short: 0, calc: 0, total: 0 },
  };

  let totalNumericTargets = 0;
  let hitNumericTargets = 0;
  let computablePredictions = 0;
  let wrongConfidentPredictions = 0;

  for (const q of STRICT_MOCK_EXAM_CASES) {
    const qf = parser.parse(q.prompt);
    const allCands = searcher.search(qf, undefined, 20);
    const active = allCands.filter((c) => c.passedEvidenceGate && !c.excludedByConflict).slice(0, 5);
    const display = active.length > 0 ? active : allCands.filter((c) => !c.excludedByConflict).slice(0, 5);

    const solvedOutputs: Array<{ formulaId: string; value: number; isTop1: boolean }> = [];
    const solvedKinds = new Set<string>();
    const combinedTexts: string[] = [];

    display.forEach((cand, idx) => {
      const rev = store.getRevision(cand.revisionId)!;
      combinedTexts.push(`${rev.title} ${rev.displayText} ${rev.notes}`);
      const res = solver.solve(cand, rev, qf);
      if (res.status === SOLVE_STATUS.COMPUTABLE && res.numericResult) {
        solvedOutputs.push({
          formulaId: cand.formulaId,
          value: res.numericResult.rawValue,
          isTop1: idx === 0,
        });
        const sf = rev.solveForms.find((s) => s.solveFormId === res.solveFormId);
        const sl = sf ? rev.slots.find((s) => s.slotId === sf.targetSlotId) : undefined;
        if (sl) solvedKinds.add(sl.kindId);
        if (res.additionalResults) {
          for (const extra of res.additionalResults) {
            if (extra.status === SOLVE_STATUS.COMPUTABLE && extra.numericResult) {
              solvedOutputs.push({
                formulaId: cand.formulaId,
                value: extra.numericResult.rawValue,
                isTop1: idx === 0,
              });
            }
          }
        }
      }
    });

    const verbose = process.argv.includes('--verbose');
    const chains = chainSolver.solveChains(qf, solvedKinds);
    for (const ch of chains) {
      if (ch.finalAnswer) {
        solvedOutputs.push({
          formulaId: `chain:${ch.targetKindId}`,
          value: ch.finalAnswer.rawValue,
          isTop1: false,
        });
      }
    }

    if (qf.dataSeries && qf.dataSeries.length > 0) {
      const cavFact = qf.facts.find((f) => !f.isTarget && f.kindCandidates.includes('distance'));
      const powerFacts = qf.facts
        .filter((f) => !f.isTarget && f.numericValue !== undefined && (f.kindCandidates.includes('power') || f.roleHint === 'ub' || f.roleHint === 'std'))
        .map((f) => ({ value: f.canonicalValue ?? f.numericValue!, roleHint: f.roleHint, symbolHint: f.symbolHint }));
      const statsOut = autoEvaluateDataSeries(qf.dataSeries, qf.normalizedText, powerFacts, cavFact?.canonicalValue);
      for (const st of statsOut) {
        for (const m of st.metrics) {
          solvedOutputs.push({
            formulaId: `stats:${st.kind}:${m.symbol}`,
            value: m.value,
            isTop1: false,
          });
        }
      }
    }

    let qScore = 0;
    const textBlob = combinedTexts.join('\n');

    // 1. 知识要点得分
    if (q.knowledgePoints && q.knowledgePoints.length > 0) {
      const kMax = q.knowledgeMaxScore ?? q.maxScore;
      let hits = 0;
      for (const group of q.knowledgePoints) {
        if (group.some((kw) => textBlob.includes(kw))) hits++;
      }
      if (q.section === 'choice' && !q.numericTargets) {
        qScore += hits === q.knowledgePoints.length ? kMax : hits > 0 ? kMax / 2 : 0;
      } else {
        qScore += Math.round((hits / q.knowledgePoints.length) * kMax);
      }
    }

    // 2. 数值求解得分 & 错误自信率统计
    if (q.numericTargets && q.numericTargets.length > 0) {
      const nMax = q.numericMaxScore ?? q.maxScore;
      let nHits = 0;
      for (const t of q.numericTargets) {
        totalNumericTargets++;
        const tol = t.relTol ?? 0.03;
        const absTol = t.absTol ?? 1e-9;
        const ok = solvedOutputs.some(
          (out) => Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, absTol),
        );
        if (ok) {
          nHits++;
          hitNumericTargets++;
        }
      }

      // 统计"错误自信"：Top-1（或单目标）给出 computable 数值却完全不在任何目标容差内
      for (const out of solvedOutputs.filter((o) => o.isTop1)) {
        computablePredictions++;
        const matchesAnyTarget = q.numericTargets.some((t) => {
          const tol = t.relTol ?? 0.03;
          const absTol = t.absTol ?? 1e-9;
          return Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, absTol);
        });
        if (!matchesAnyTarget) {
          wrongConfidentPredictions++;
        }
      }

      qScore += Math.round((nHits / q.numericTargets.length) * nMax);
    }

    // 3. LIDT 表格拟合得分
    if (q.lidtTable) {
      const nMax = q.numericMaxScore ?? q.maxScore;
      const fit = fitLidtLinearLeastSquares(q.lidtTable.points);
      if (
        fit.ok &&
        Math.abs(fit.thresholdFluence - q.lidtTable.expectedThreshold) < 0.05 &&
        Math.abs(fit.rSquared - q.lidtTable.expectedR2) < 0.01
      ) {
        qScore += nMax;
      }
    }

    const bucket = examScores[q.examIndex]!;
    bucket[q.section] += qScore;
    bucket.total += qScore;
    if (verbose && qScore < q.maxScore) {
      console.log(
        `[MISS] ${q.id} (${qScore}/${q.maxScore}) solved=[${solvedOutputs.map((o) => `${o.formulaId}:${o.value.toPrecision(4)}`).join(', ')}]`,
      );
    }
  }

  let sumTotal = 0;
  console.log('=== P0 严格评测基线（纯原题原文输入）===');
  for (const idx of [1, 2, 3, 4, 5] as const) {
    const s = examScores[idx]!;
    sumTotal += s.total;
    console.log(
      `仿真卷(${idx}): 填空 ${s.fill}/20 | 选择 ${s.choice}/20 | 简答 ${s.short}/30 | 计算 ${s.calc}/30 => 总分 ${s.total}/100`,
    );
  }
  const avg = sumTotal / 5;
  const wrongRate = computablePredictions > 0 ? (wrongConfidentPredictions / computablePredictions) * 100 : 0;
  console.log(`\n严格评测平均分: ${avg.toFixed(2)} / 100`);
  console.log(`数值目标命中率: ${hitNumericTargets} / ${totalNumericTargets} (${((hitNumericTargets / totalNumericTargets) * 100).toFixed(1)}%)`);
  console.log(`Top-1 错误自信率: ${wrongConfidentPredictions} / ${computablePredictions} (${wrongRate.toFixed(1)}%)`);

  store.close();
}

main();
