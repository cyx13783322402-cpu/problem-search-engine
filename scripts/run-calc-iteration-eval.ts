/**
 * 60 题计算迭代基准统一评测脚本：
 * - 运行纯自然语言端到端：Parser -> Searcher -> GeneralFormulaSolver -> MultiStepChainSolver -> Stats/Fitters
 * - 统计 A~F 六大组通过率、总数值目标命中率、安全守门拦截率与高置信度误报率
 * - 支持 --verbose 输出每一道未完全通过题目的详细原因与当前求解快照
 */
import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../contracts/src/index.ts';
import { FormulaStorage } from '../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../solver/src/chain_solver.ts';
import { fitLidtLinearLeastSquares } from '../solver/src/lidt_fitter.ts';
import { autoEvaluateDataSeries, fitM2Hyperbola } from '../solver/src/stats_tools.ts';
import {
  CALC_ITERATION_BANK,
  type CalcIterationGroup,
} from '../qa/benchmarks/calc_iteration_bank.ts';

export interface CalcIterationSummary {
  totalCases: number;
  passedCases: number;
  totalTargets: number;
  hitTargets: number;
  guardTotal: number;
  guardPassed: number;
  highConfWrongCount: number;
  byGroup: Record<CalcIterationGroup, { total: number; passed: number; targetsHit: number; targetsTotal: number }>;
  failedDetails: Array<{ id: string; group: CalcIterationGroup; title: string; reason: string }>;
}

export function evaluateCalcIterationBank(verbose = false): CalcIterationSummary {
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

  const byGroup: CalcIterationSummary['byGroup'] = {
    A_inverse: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    B_colloquial: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    C_multistep: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    D_comprehensive: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    E_data_series: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    F_safety_guard: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
  };

  let passedCases = 0;
  let totalTargets = 0;
  let hitTargets = 0;
  let guardTotal = 0;
  let guardPassed = 0;
  let highConfWrongCount = 0;
  const failedDetails: CalcIterationSummary['failedDetails'] = [];

  for (const tc of CALC_ITERATION_BANK) {
    const gStat = byGroup[tc.group];
    gStat.total++;

    const qf = parser.parse(tc.prompt);
    const allCands = searcher.search(qf, undefined, 20);
    const active = allCands.filter((c) => c.passedEvidenceGate && !c.excludedByConflict).slice(0, 8);
    const display = active.length > 0 ? active : allCands.filter((c) => !c.excludedByConflict).slice(0, 8);

    const solvedOutputs: Array<{ formulaId: string; value: number; isTop1: boolean; confLevel?: string }> = [];
    const solvedKinds = new Set<string>();
    let hasHighConfComputable = false;

    display.forEach((cand, idx) => {
      const rev = store.getRevision(cand.revisionId)!;
      const res = solver.solve(cand, rev, qf);
      if (res.status === SOLVE_STATUS.COMPUTABLE && res.numericResult) {
        const level = res.confidence?.level ?? 'high';
        if (idx < 3 && level === 'high') {
          hasHighConfComputable = true;
        }
        solvedOutputs.push({
          formulaId: cand.formulaId,
          value: res.numericResult.rawValue,
          isTop1: idx === 0,
          confLevel: level,
        });
        const sf = rev.solveForms.find((s) => s.solveFormId === res.solveFormId);
        const sl = sf ? rev.slots.find((s) => s.slotId === sf.targetSlotId) : undefined;
        if (sl) solvedKinds.add(sl.kindId);
      }
      if (res.additionalResults) {
        for (const extra of res.additionalResults) {
          if (extra.status === SOLVE_STATUS.COMPUTABLE && extra.numericResult) {
            solvedOutputs.push({
              formulaId: cand.formulaId,
              value: extra.numericResult.rawValue,
              isTop1: idx === 0,
              confLevel: extra.confidence?.level ?? 'high',
            });
          }
        }
      }
    });

    for (const ch of chainSolver.solveChains(qf, solvedKinds)) {
      if (ch.finalAnswer) {
        solvedOutputs.push({
          formulaId: `chain:${ch.targetKindId}`,
          value: ch.finalAnswer.rawValue,
          isTop1: false,
          confLevel: 'high',
        });
      }
    }

    if (qf.dataSeries && qf.dataSeries.length > 0) {
      const cavFact = qf.facts.find((f) => !f.isTarget && f.kindCandidates.includes('distance'));
      const powerFacts = qf.facts
        .filter(
          (f) =>
            !f.isTarget &&
            f.numericValue !== undefined &&
            (f.kindCandidates.includes('power') || f.roleHint === 'ub' || f.roleHint === 'std'),
        )
        .map((f) => ({
          value: f.canonicalValue ?? f.numericValue!,
          roleHint: f.roleHint,
          symbolHint: f.symbolHint,
        }));
      for (const st of autoEvaluateDataSeries(qf.dataSeries, qf.normalizedText, powerFacts, cavFact?.canonicalValue)) {
        for (const m of st.metrics) {
          solvedOutputs.push({
            formulaId: `stats:${st.kind}:${m.symbol}`,
            value: m.value,
            isTop1: false,
            confLevel: 'high',
          });
        }
      }
    }

    let caseOk = true;
    const missReasons: string[] = [];

    if (tc.expectGuardNoHighConfNumeric) {
      guardTotal++;
      if (hasHighConfComputable) {
        caseOk = false;
        highConfWrongCount++;
        missReasons.push(
          `安全守门失效：存在高置信度强算结果 [${solvedOutputs
            .filter((o) => o.confLevel === 'high')
            .map((o) => `${o.formulaId}=${o.value.toPrecision(4)}`)
            .join(', ')}]`,
        );
      } else {
        guardPassed++;
      }
    }

    if (tc.lidtFitCheck) {
      totalTargets++;
      gStat.targetsTotal++;
      const fit = fitLidtLinearLeastSquares(tc.lidtFitCheck.points);
      if (
        fit.ok &&
        Math.abs(fit.thresholdFluence - tc.lidtFitCheck.expectedThreshold) < 0.05 &&
        fit.rSquared >= tc.lidtFitCheck.expectedR2Min
      ) {
        hitTargets++;
        gStat.targetsHit++;
      } else {
        caseOk = false;
        missReasons.push(`LIDT 拟合未命中预期阈值 ${tc.lidtFitCheck.expectedThreshold}`);
      }
    }

    if (tc.m2FitCheck) {
      totalTargets += 2;
      gStat.targetsTotal += 2;
      const fit = fitM2Hyperbola(tc.m2FitCheck.points, tc.m2FitCheck.wavelengthM);
      if (fit.ok) {
        const d0Ok = Math.abs(fit.waistDiameterD0 - tc.m2FitCheck.expectedD0) / tc.m2FitCheck.expectedD0 <= 0.03;
        const m2Ok = Math.abs(fit.m2Factor - tc.m2FitCheck.expectedM2) / tc.m2FitCheck.expectedM2 <= 0.03;
        if (d0Ok) {
          hitTargets++;
          gStat.targetsHit++;
        } else {
          caseOk = false;
          missReasons.push(`M²拟合 d0=${fit.waistDiameterD0} != ${tc.m2FitCheck.expectedD0}`);
        }
        if (m2Ok) {
          hitTargets++;
          gStat.targetsHit++;
        } else {
          caseOk = false;
          missReasons.push(`M²拟合 M2=${fit.m2Factor} != ${tc.m2FitCheck.expectedM2}`);
        }
      } else {
        caseOk = false;
        missReasons.push('M² 双曲线拟合返回失败');
      }
    }

    if (tc.numericTargets && tc.numericTargets.length > 0) {
      for (const t of tc.numericTargets) {
        totalTargets++;
        gStat.targetsTotal++;
        const tol = t.relTol ?? 0.03;
        const absTol = t.absTol ?? 1e-12;
        const ok = solvedOutputs.some(
          (out) => Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, absTol),
        );
        if (ok) {
          hitTargets++;
          gStat.targetsHit++;
        } else {
          caseOk = false;
          missReasons.push(`缺目标 ${t.label}=${t.expected.toPrecision(4)}`);
        }
      }

      // 统计高置信度 Top-1 误算
      const top1High = solvedOutputs.filter((o) => o.isTop1 && o.confLevel === 'high');
      for (const out of top1High) {
        const matchesAny = tc.numericTargets.some((t) => {
          const tol = t.relTol ?? 0.03;
          const absTol = t.absTol ?? 1e-12;
          return Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, absTol);
        });
        if (!matchesAny) {
          highConfWrongCount++;
        }
      }
    }

    if (caseOk) {
      passedCases++;
      gStat.passed++;
    } else {
      const detail = `${missReasons.join('; ')} | solved=[${solvedOutputs
        .slice(0, 6)
        .map((o) => `${o.formulaId}:${o.value.toPrecision(4)}`)
        .join(', ')}]`;
      failedDetails.push({ id: tc.id, group: tc.group, title: tc.title, reason: detail });
      if (verbose) {
        console.log(`[FAIL] ${tc.id} (${tc.group}) ${tc.title} => ${detail}`);
      }
    }
  }

  store.close();
  return {
    totalCases: CALC_ITERATION_BANK.length,
    passedCases,
    totalTargets,
    hitTargets,
    guardTotal,
    guardPassed,
    highConfWrongCount,
    byGroup,
    failedDetails,
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('run-calc-iteration-eval.ts')) {
  const verbose = process.argv.includes('--verbose');
  const s = evaluateCalcIterationBank(verbose);
  console.log('\n=== 60 题计算迭代基准评测结果 ===');
  console.log(`整题全过率: ${s.passedCases} / ${s.totalCases} (${((s.passedCases / s.totalCases) * 100).toFixed(1)}%)`);
  console.log(`数值目标命中率: ${s.hitTargets} / ${s.totalTargets} (${((s.hitTargets / s.totalTargets) * 100).toFixed(1)}%)`);
  console.log(`安全守门通过率: ${s.guardPassed} / ${s.guardTotal}`);
  console.log(`高置信度错误数: ${s.highConfWrongCount}`);
  for (const [grp, g] of Object.entries(s.byGroup)) {
    const tgtStr = g.targetsTotal > 0 ? ` | 目标 ${g.targetsHit}/${g.targetsTotal}` : '';
    console.log(`  - ${grp}: 整题 ${g.passed}/${g.total}${tgtStr}`);
  }
}
