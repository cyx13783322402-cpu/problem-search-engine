/**
 * 五大核心高频专题（光束质量 / 损伤阈值 / 护目镜等级 / 不确定度 / 激光安全分类）端到端评测脚本。
 * 严格对齐 app/src/server.ts 的真实处理流水线：
 * parser -> evaluateCourseWorksheet -> searcher -> solver -> chainSolver -> autoEvaluateDataSeries -> shortAnswer
 *
 * 运行方式：node scripts/run-core-five-eval.ts [--verbose]
 */
import { SOLVE_STATUS, loadLaserCourseSeedPack } from '../contracts/src/index.ts';
import { FormulaStorage } from '../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../retrieval/src/searcher.ts';
import { GeneralFormulaSolver } from '../solver/src/general_solver.ts';
import { MultiStepChainSolver } from '../solver/src/chain_solver.ts';
import { UnitRegistry } from '../solver/src/units.ts';
import { fitLidtLinearLeastSquares } from '../solver/src/lidt_fitter.ts';
import { autoEvaluateDataSeries } from '../solver/src/stats_tools.ts';
import { evaluateCourseWorksheet } from '../solver/src/course_worksheets.ts';
import {
  buildOfflineTemplateShortAnswer,
  type ShortAnswerRefInput,
} from '../solver/src/short_answer_generator.ts';
import {
  CORE_FIVE_TOPICS_BANK,
  type CoreFiveTopic,
  type CoreFiveTopicCase,
} from '../qa/benchmarks/core_five_topics_bank.ts';

export interface CoreFiveTopicsSummary {
  totalCases: number;
  passedCases: number;
  totalTargets: number;
  hitTargets: number;
  conceptTotal: number;
  conceptPassed: number;
  guardTotal: number;
  guardPassed: number;
  guardHighConfBreaches: number;
  byTopic: Record<
    CoreFiveTopic,
    { total: number; passed: number; targetsHit: number; targetsTotal: number }
  >;
  failedDetails: Array<{ id: string; topic: string; title: string; reason: string }>;
}

export function evaluateCoreFiveTopics(
  cases: readonly CoreFiveTopicCase[] = CORE_FIVE_TOPICS_BANK,
  verbose = false,
): CoreFiveTopicsSummary {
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
  const unitRegistry = new UnitRegistry(pack.units);

  const byTopic: CoreFiveTopicsSummary['byTopic'] = {
    beam_quality: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    damage_threshold: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    eyewear_rating: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    uncertainty_eval: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
    laser_safety_class: { total: 0, passed: 0, targetsHit: 0, targetsTotal: 0 },
  };

  let passedCases = 0;
  let totalTargets = 0;
  let hitTargets = 0;
  let conceptTotal = 0;
  let conceptPassed = 0;
  let guardTotal = 0;
  let guardPassed = 0;
  let guardHighConfBreaches = 0;
  const failedDetails: CoreFiveTopicsSummary['failedDetails'] = [];

  for (const tc of cases) {
    const tStat = byTopic[tc.topic];
    tStat.total++;

    const qf = parser.parse(tc.prompt);
    const worksheet = evaluateCourseWorksheet(qf, unitRegistry);
    const allCands = searcher.search(qf, undefined, tc.conceptCheck ? 60 : 20);
    const active = allCands.filter((c) => c.passedEvidenceGate && !c.excludedByConflict).slice(0, 8);
    const display = worksheet
      ? []
      : active.length > 0
        ? active
        : allCands.filter((c) => !c.excludedByConflict).slice(0, 8);

    const solvedOutputs: Array<{ formulaId: string; value: number; confLevel?: string }> = [];
    const solvedKinds = new Set<string>();
    const solvedFormIds = new Set<string>();
    let hasHighConfComputable = false;

    const rawResults = display.map((cand) => {
      const rev = store.getRevision(cand.revisionId)!;
      return {
        cand,
        rev,
        res: solver.solve(cand, rev, qf),
      };
    });

    rawResults.forEach(({ cand, rev, res }, idx) => {
      if (res.status === SOLVE_STATUS.COMPUTABLE && res.numericResult) {
        const level = res.confidence?.level ?? 'high';
        if (idx < 3 && level === 'high') {
          hasHighConfComputable = true;
        }
        solvedOutputs.push({
          formulaId: cand.formulaId,
          value: res.numericResult.rawValue,
          confLevel: level,
        });
        if (res.solveFormId) solvedFormIds.add(res.solveFormId);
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
              confLevel: extra.confidence?.level ?? 'high',
            });
          }
        }
      }
    });

    if (!worksheet) {
      for (const ch of chainSolver.solveChains(qf, solvedKinds, undefined, solvedFormIds)) {
        if (ch.finalAnswer) {
          solvedOutputs.push({
            formulaId: `chain:${ch.targetKindId}`,
            value: ch.finalAnswer.rawValue,
            confLevel: 'high',
          });
        }
      }
    }

    const cavFact = qf.facts.find((f) => !f.isTarget && f.kindCandidates.includes('distance'));
    const wavelengths = new Set(
      qf.facts
        .filter((f) => !f.isTarget && !f.negated && f.kindCandidates.includes('wavelength') && f.canonicalUnitId === 'm')
        .map((f) => f.canonicalValue),
    );
    const powerFacts = qf.facts
      .filter(
        (f) =>
          !f.isTarget &&
          !f.negated &&
          f.numericValue !== undefined &&
          (f.kindCandidates.includes('power') ||
            f.roleHint === 'ub' ||
            f.roleHint === 'std' ||
            f.roleHint === 'k_cov'),
      )
      .map((f) => ({
        value: f.canonicalValue ?? f.numericValue!,
        roleHint: f.roleHint,
        symbolHint: f.symbolHint,
      }));

    const statsResults = worksheet
      ? [worksheet]
      : qf.dataSeries && qf.dataSeries.length > 0
        ? autoEvaluateDataSeries(
            qf.dataSeries,
            qf.normalizedText,
            powerFacts,
            cavFact?.canonicalValue,
            wavelengths.size === 1 ? wavelengths.values().next().value : undefined,
            unitRegistry,
          )
        : [];

    for (const st of statsResults) {
      for (const m of st.metrics) {
        let evalVal = m.value;
        if (m.unit && m.unit !== '1' && m.unit !== '%') {
          const conv = unitRegistry.convertToCanonical(m.value, m.unit);
          if (conv.ok) {
            evalVal = conv.canonicalValue;
          }
        }
        solvedOutputs.push({
          formulaId: `stats:${st.kind}:${m.symbol}`,
          value: evalVal,
          confLevel: 'high',
        });
      }
    }

    let caseOk = true;
    const missReasons: string[] = [];

    if (tc.worksheetKind && !statsResults.some((s) => s.kind === tc.worksheetKind)) {
      caseOk = false;
      missReasons.push(`未触发预期课程工作表 ${tc.worksheetKind}`);
    }
    if (tc.statsKind && !statsResults.some((s) => s.kind === tc.statsKind)) {
      caseOk = false;
      missReasons.push(`未触发预期统计分析 ${tc.statsKind}`);
    }

    if (tc.expectGuardNoHighConfNumeric) {
      guardTotal++;
      if (hasHighConfComputable) {
        caseOk = false;
        guardHighConfBreaches++;
        missReasons.push('安全守门失效：出现高置信度越界强算');
      } else {
        guardPassed++;
      }
    }

    if (tc.lidtFitCheck) {
      totalTargets++;
      tStat.targetsTotal++;
      const fit = fitLidtLinearLeastSquares(tc.lidtFitCheck.points);
      if (
        fit.ok &&
        Math.abs(fit.thresholdFluence - tc.lidtFitCheck.expectedThreshold) < 0.08 &&
        fit.rSquared >= tc.lidtFitCheck.expectedR2Min
      ) {
        hitTargets++;
        tStat.targetsHit++;
      } else {
        caseOk = false;
        missReasons.push(`LIDT 拟合未达预期阈值 ${tc.lidtFitCheck.expectedThreshold}`);
      }
    }

    if (tc.numericTargets && tc.numericTargets.length > 0) {
      for (const t of tc.numericTargets) {
        totalTargets++;
        tStat.targetsTotal++;
        const tol = t.relTol ?? 0.03;
        const absTol = t.absTol ?? 1e-12;
        const ok = solvedOutputs.some(
          (out) => Math.abs(out.value - t.expected) <= Math.max(Math.abs(t.expected) * tol, absTol),
        );
        if (ok) {
          hitTargets++;
          tStat.targetsHit++;
        } else {
          caseOk = false;
          missReasons.push(`缺目标 ${t.label}=${t.expected.toPrecision(4)}`);
        }
      }
    }

    if (tc.conceptCheck) {
      conceptTotal++;
      const topIds = display.map((c) => c.formulaId);
      const top1Hit = tc.conceptCheck.expectedTopFormulaIds.includes(topIds[0] ?? '');
      const top2Hit = topIds
        .slice(0, 2)
        .some((id) => tc.conceptCheck!.expectedTopFormulaIds.includes(id));

      const refCards: ShortAnswerRefInput[] = [];
      const seenRefIds = new Set<string>();
      for (const cand of display) {
        const rev = store.getRevision(cand.revisionId)!;
        if (rev.readOnlyReference && !seenRefIds.has(rev.formulaId)) {
          seenRefIds.add(rev.formulaId);
          refCards.push({
            title: rev.title,
            displayText: rev.displayText,
            notes: rev.notes,
            source: rev.source,
          });
          if (refCards.length >= 4) break;
        }
      }

      const shortAns = buildOfflineTemplateShortAnswer({
        prompt: tc.prompt,
        referenceCards: refCards,
      });
      const hitTerms = tc.conceptCheck.expectedNoteTerms.filter((term) =>
        shortAns.toLowerCase().includes(term.toLowerCase()),
      );
      const reqMin =
        tc.conceptCheck.minNoteHits ?? Math.min(2, tc.conceptCheck.expectedNoteTerms.length);
      const rankOk = tc.conceptCheck.requireTop1 ? top1Hit : top2Hit;
      const termsOk = hitTerms.length >= reqMin;

      if (rankOk && termsOk) {
        conceptPassed++;
      } else {
        caseOk = false;
        missReasons.push(
          `概念简答未达标: 期望 [${tc.conceptCheck.expectedTopFormulaIds.join('/')}]${tc.conceptCheck.requireTop1 ? '(Top-1)' : '(Top-2)'}, 实际 Top-3=[${topIds.slice(0, 3).join(', ')}]; 要点命中 ${hitTerms.length}/${tc.conceptCheck.expectedNoteTerms.length} (需>=${reqMin}, 命中:${hitTerms.join(',')})`,
        );
      }
    }

    if (caseOk) {
      passedCases++;
      tStat.passed++;
    } else {
      const detail = `${missReasons.join('; ')} | solved=[${solvedOutputs
        .slice(0, 6)
        .map((o) => `${o.formulaId}:${o.value.toPrecision(4)}`)
        .join(', ')}]`;
      failedDetails.push({ id: tc.id, topic: tc.topic, title: tc.title, reason: detail });
      if (verbose) {
        console.log(`[FAIL] ${tc.id} (${tc.topic}) ${tc.title} => ${detail}`);
      }
    }
  }

  store.close();
  return {
    totalCases: cases.length,
    passedCases,
    totalTargets,
    hitTargets,
    conceptTotal,
    conceptPassed,
    guardTotal,
    guardPassed,
    guardHighConfBreaches,
    byTopic,
    failedDetails,
  };
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('run-core-five-eval.ts')
) {
  const verbose = process.argv.includes('--verbose');
  const s = evaluateCoreFiveTopics(CORE_FIVE_TOPICS_BANK, verbose);
  console.log('\n=== 五大核心高频专题专项评测结果 (50 题) ===');
  console.log(
    `整题全过率: ${s.passedCases} / ${s.totalCases} (${((s.passedCases / s.totalCases) * 100).toFixed(1)}%)`,
  );
  console.log(
    `数值目标命中: ${s.hitTargets} / ${s.totalTargets} | 概念简答: ${s.conceptPassed} / ${s.conceptTotal} | 安全守门: ${s.guardPassed} / ${s.guardTotal} (越界强算: ${s.guardHighConfBreaches})`,
  );
  for (const [topic, stat] of Object.entries(s.byTopic)) {
    const tgtStr = stat.targetsTotal > 0 ? ` | 数值目标 ${stat.targetsHit}/${stat.targetsTotal}` : '';
    console.log(`  - ${topic}: 整题 ${stat.passed}/${stat.total}${tgtStr}`);
  }
}
