/**
 * 泛化训练基准评估脚本：
 * 对 qa/benchmarks/generalization_cases.ts 中的 84 道多场景题目运行端到端解析、检索、单步与多步链求解，
 * 输出各维度分类准确率与详细失败原因，用于驱动解析器与检索引擎迭代优化。
 */
import { SOLVE_STATUS } from '../contracts/src/interfaces.ts';
import { loadLaserCourseSeedPack } from '../contracts/src/index.ts';
import { FormulaStorage } from '../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../solver/src/chain_solver.ts';
import { GENERALIZATION_CASES, type EvalCategory, type GeneralizationCase } from '../qa/benchmarks/generalization_cases.ts';

export interface CaseEvaluationReport {
  id: string;
  category: EvalCategory;
  passed: boolean;
  reason?: string;
  topFormulaIds: string[];
  solvedNumeric?: number;
  chainCount: number;
}

export function evaluateGeneralizationSuite(): {
  total: number;
  passedCount: number;
  accuracy: number;
  byCategory: Record<EvalCategory, { total: number; passed: number }>;
  failures: CaseEvaluationReport[];
} {
  const pack = loadLaserCourseSeedPack();
  const store = new FormulaStorage(':memory:');
  store.validateAndImport(pack, [], false);
  const parser = new RuleBasedFormulaParser(pack);
  const searcher = DualIndexCandidateSearcher.fromStorage(store);
  const solver = new GeneralFormulaSolver(pack);
  const chainSolver = new MultiStepChainSolver(pack, store.listPublishedRevisions());

  const byCategory: Record<EvalCategory, { total: number; passed: number }> = {
    single_calc: { total: 0, passed: 0 },
    expr_variant: { total: 0, passed: 0 },
    reverse_calc: { total: 0, passed: 0 },
    multi_chain: { total: 0, passed: 0 },
    concept_ref: { total: 0, passed: 0 },
    safety_guard: { total: 0, passed: 0 },
  };
  const failures: CaseEvaluationReport[] = [];

  try {
    for (const tc of GENERALIZATION_CASES) {
      byCategory[tc.category].total += 1;
      const evalOne = evaluateSingleCase(tc, store, parser, searcher, solver, chainSolver);
      if (evalOne.passed) {
        byCategory[tc.category].passed += 1;
      } else {
        failures.push(evalOne);
      }
    }
  } finally {
    store.close();
  }

  const total = GENERALIZATION_CASES.length;
  const passedCount = total - failures.length;
  return {
    total,
    passedCount,
    accuracy: total > 0 ? passedCount / total : 0,
    byCategory,
    failures,
  };
}

function evaluateSingleCase(
  tc: GeneralizationCase,
  store: FormulaStorage,
  parser: RuleBasedFormulaParser,
  searcher: DualIndexCandidateSearcher,
  solver: GeneralFormulaSolver,
  chainSolver: MultiStepChainSolver,
): CaseEvaluationReport {
  const facts = parser.parse(tc.prompt);
  const cands = searcher
    .search(facts, undefined, 5)
    .filter((c) => c.passedEvidenceGate && !c.excludedByConflict);
  const topFormulaIds = cands.map((c) => c.formulaId);

  const singleRuns = cands.map((c) => {
    const rev = store.getRevision(c.revisionId)!;
    const sr = solver.solve(c, rev, facts);
    const sf = sr.solveFormId ? rev.solveForms.find((s) => s.solveFormId === sr.solveFormId) : undefined;
    const targetSlot = sf ? rev.slots.find((sl) => sl.slotId === sf.targetSlotId) : undefined;
    return { candidate: c, rev, sr, targetKindId: targetSlot?.kindId };
  });

  const solvedKinds = new Set<string>();
  for (const r of singleRuns) {
    if (r.sr.status === SOLVE_STATUS.COMPUTABLE && r.targetKindId) {
      solvedKinds.add(r.targetKindId);
    }
  }
  const chains = chainSolver.solveChains(facts, solvedKinds);

  if (tc.expectNonComputable) {
    const anySingleComp = singleRuns.some((r) => r.sr.status === SOLVE_STATUS.COMPUTABLE);
    if (anySingleComp || chains.length > 0) {
      return {
        id: tc.id,
        category: tc.category,
        passed: false,
        reason: `安全红线失守：缺条件/歧义题不应直接出数值，实际 computable=${anySingleComp}, chains=${chains.length}`,
        topFormulaIds,
        chainCount: chains.length,
      };
    }
    return { id: tc.id, category: tc.category, passed: true, topFormulaIds, chainCount: 0 };
  }

  if (tc.expectedFormulaIds && tc.expectedFormulaIds.length > 0) {
    const hitExpected =
      topFormulaIds.some((id) => tc.expectedFormulaIds!.includes(id)) ||
      chains.some((ch) => ch.stepChain.some((st) => tc.expectedFormulaIds!.includes(st.formulaId)));
    if (!hitExpected) {
      return {
        id: tc.id,
        category: tc.category,
        passed: false,
        reason: `未命中预期条目 ${tc.expectedFormulaIds.join('/')}, 实际 Top=${topFormulaIds.join(',') || '空'}`,
        topFormulaIds,
        chainCount: chains.length,
      };
    }
  }

  if (tc.minChainSteps) {
    const okChain = chains.some((ch) => ch.totalSteps >= tc.minChainSteps!);
    if (!okChain) {
      return {
        id: tc.id,
        category: tc.category,
        passed: false,
        reason: `未达到多步推导步数 >= ${tc.minChainSteps}, 实际 chains=${chains.map((c) => `${c.targetKindId}:${c.totalSteps}`).join(',') || '空'}`,
        topFormulaIds,
        chainCount: chains.length,
      };
    }
  }

  if (tc.expectedNumeric) {
    const exp = tc.expectedNumeric;
    const relTol = exp.relTol ?? 1e-2;
    const absTol = exp.absTol ?? 1e-12;
    const isClose = (v: number): boolean =>
      Math.abs(v - exp.value) <= Math.max(absTol, Math.abs(exp.value) * relTol);

    const matchedSingle = singleRuns.find(
      (r) =>
        r.sr.status === SOLVE_STATUS.COMPUTABLE &&
        r.sr.numericResult !== null &&
        (!exp.targetKindId || r.targetKindId === exp.targetKindId) &&
        isClose(r.sr.numericResult.rawValue),
    );
    const matchedChain = chains.find(
      (ch) =>
        (!exp.targetKindId || ch.targetKindId === exp.targetKindId) &&
        isClose(ch.finalAnswer.rawValue),
    );

    if (!matchedSingle && !matchedChain) {
      const actualSingles = singleRuns
        .filter((r) => r.sr.status === SOLVE_STATUS.COMPUTABLE && r.sr.numericResult)
        .map((r) => `${r.rev.formulaId}[${r.targetKindId}]=${r.sr.numericResult!.rawValue}`);
      const actualChains = chains.map(
        (ch) => `chain[${ch.targetKindId}:${ch.totalSteps}]=${ch.finalAnswer.rawValue}`,
      );
      return {
        id: tc.id,
        category: tc.category,
        passed: false,
        reason: `数值未命中期望 ${exp.value}(${exp.targetKindId ?? '*'})；实际单步=[${actualSingles.join('; ')}], 多步=[${actualChains.join('; ')}], targetIds=${facts.targetKindIds.join(',')}`,
        topFormulaIds,
        chainCount: chains.length,
      };
    }

    if (tc.expectStepIncludes && tc.expectStepIncludes.length > 0) {
      const stepsText = (matchedSingle?.sr.steps ?? matchedChain?.combinedSteps ?? []).join('\n');
      for (const needle of tc.expectStepIncludes) {
        if (!stepsText.includes(needle)) {
          return {
            id: tc.id,
            category: tc.category,
            passed: false,
            reason: `步骤文本缺少关键字 "${needle}"`,
            topFormulaIds,
            chainCount: chains.length,
          };
        }
      }
    }

    return {
      id: tc.id,
      category: tc.category,
      passed: true,
      topFormulaIds,
      solvedNumeric: matchedSingle?.sr.numericResult?.rawValue ?? matchedChain?.finalAnswer.rawValue,
      chainCount: chains.length,
    };
  }

  return { id: tc.id, category: tc.category, passed: true, topFormulaIds, chainCount: chains.length };
}

if (import.meta.url === `file:///${process.argv[1]!.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('run-generalization-eval.ts')) {
  const report = evaluateGeneralizationSuite();
  console.log('============================================================');
  console.log(
    `泛化评估总计: ${report.passedCount} / ${report.total} (${(report.accuracy * 100).toFixed(2)}%)`,
  );
  console.log('------------------------------------------------------------');
  for (const [cat, stat] of Object.entries(report.byCategory)) {
    const pct = stat.total > 0 ? ((stat.passed / stat.total) * 100).toFixed(1) : '0.0';
    console.log(`- ${cat.padEnd(14)}: ${stat.passed} / ${stat.total} (${pct}%)`);
  }
  if (report.failures.length > 0) {
    console.log('------------------------------------------------------------');
    console.log(`失败案例详情 (${report.failures.length} 项):`);
    for (const f of report.failures) {
      console.log(`  [${f.id} | ${f.category}] ${f.reason}`);
    }
  }
  console.log('============================================================');
}
