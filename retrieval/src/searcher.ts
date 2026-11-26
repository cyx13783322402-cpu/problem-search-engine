/**
 * 双索引（精确符号/别名 + SQLite FTS5 BM25）候选检索与评分排序引擎。
 * 实现 contracts/src/interfaces.ts 中的 CandidateSearcher 契约。
 */
import type {
  Candidate,
  CandidateSearcher,
  ConditionEvaluation,
  EvidenceItem,
  QueryFacts,
  ScoreWeights,
  SearchScope,
} from '../../contracts/src/interfaces.ts';
import { DEFAULT_SCORE_WEIGHTS } from '../../contracts/src/interfaces.ts';
import type { FormulaPack, FormulaRevision } from '../../contracts/src/models.ts';
import { CONDITION_TRUTH_STATE } from '../../contracts/src/models.ts';
import type { FormulaStorage } from '../../storage/src/formula_store.ts';
import type { StorageHit } from '../../storage/src/sqlite_probe.ts';

export interface SearchIndexProvider {
  listPublishedRevisions(): FormulaRevision[];
  searchExact?(term: string): StorageHit[];
  searchFts?(query: string, limit?: number): StorageHit[];
}

export class DualIndexCandidateSearcher implements CandidateSearcher {
  private readonly provider: SearchIndexProvider;
  private readonly pack: Pick<FormulaPack, 'aliases'>;
  private readonly weights: ScoreWeights;

  constructor(
    provider: SearchIndexProvider,
    pack: Pick<FormulaPack, 'aliases'>,
    weights: ScoreWeights = DEFAULT_SCORE_WEIGHTS,
  ) {
    this.provider = provider;
    this.pack = pack;
    this.weights = weights;
  }

  static fromStorage(
    storage: FormulaStorage,
    weights: ScoreWeights = DEFAULT_SCORE_WEIGHTS,
  ): DualIndexCandidateSearcher {
    return new DualIndexCandidateSearcher(
      storage,
      { aliases: storage.listAliases() },
      weights,
    );
  }

  search(facts: QueryFacts, scope?: SearchScope, limit = 5): Candidate[] {
    const allPublished = this.provider.listPublishedRevisions();
    const revByFormula = new Map<string, FormulaRevision>();
    for (const rev of allPublished) {
      if (scope?.subject && rev.subject !== scope.subject) continue;
      if (scope?.includeReadOnly === false && rev.readOnlyReference) continue;
      revByFormula.set(rev.formulaId, rev);
    }

    const rawTrimmed = facts.normalizedText.trim();
    if (!rawTrimmed) {
      // 空输入进入分类浏览
      return Array.from(revByFormula.values())
        .slice(0, limit)
        .map((rev) => ({
          formulaId: rev.formulaId,
          revisionId: rev.revisionId,
          title: rev.title,
          subject: rev.subject,
          displayTex: rev.displayTex,
          displayText: rev.displayText,
          bestSolveFormId: rev.solveForms[0]?.solveFormId ?? null,
          alternateSolveFormIds: rev.solveForms.slice(1).map((s) => s.solveFormId),
          score: 0,
          scoreBreakdown: {
            targetScore: 0,
            conceptScore: 0,
            inputScore: 0,
            contextScore: 0,
            totalScore: 0,
          },
          passedEvidenceGate: true,
          excludedByConflict: false,
          exclusionReasons: [],
          matchedEvidences: [],
          conditionEvaluations: [],
        }));
    }

    // 1. 并行召回：精确索引 + FTS5 BM25
    const ftsRankByFormula = new Map<string, number>();
    const exactHitFormulas = new Set<string>();

    if (this.provider.searchExact) {
      // 先查完整短词，再查题干中的符号/概念词
      const queryTokens = new Set<string>([rawTrimmed, ...facts.conceptTerms]);
      for (const tok of queryTokens) {
        if (tok.length > 24) continue;
        for (const h of this.provider.searchExact(tok)) {
          exactHitFormulas.add(h.formulaId);
        }
      }
    }

    if (this.provider.searchFts) {
      const ftsQuery = [rawTrimmed, ...facts.conceptTerms].join(' ');
      const ftsHits = this.provider.searchFts(ftsQuery, Math.max(limit * 8, 40));
      ftsHits.forEach((h, idx) => {
        if (!ftsRankByFormula.has(h.formulaId)) {
          ftsRankByFormula.set(h.formulaId, idx + 1);
        }
      });
    }

    // 若精准或 FTS 已召回候选集合，仅对该并集 + 与目标量种相关的公式评分（避免 1000 条库时全表慢扫）
    const candidateRevPool = new Map<string, FormulaRevision>();
    for (const fid of exactHitFormulas) {
      const rev = revByFormula.get(fid);
      if (rev) candidateRevPool.set(fid, rev);
    }
    for (const fid of ftsRankByFormula.keys()) {
      const rev = revByFormula.get(fid);
      if (rev) candidateRevPool.set(fid, rev);
    }
    // 补充同目标量种且具备明确输入量种交集的已发布公式，以保障纯“已知/求”无关键字检索
    if (facts.targetKindIds.length > 0 || !this.provider.searchFts) {
      for (const rev of revByFormula.values()) {
        if (candidateRevPool.has(rev.formulaId)) continue;
        const hitsTarget = rev.solveForms.some((sf) => {
          const targetSlot = rev.slots.find((s) => s.slotId === sf.targetSlotId);
          return targetSlot && facts.targetKindIds.includes(targetSlot.kindId);
        });
        if (hitsTarget || !this.provider.searchFts) {
          candidateRevPool.set(rev.formulaId, rev);
        }
      }
    }

    const candidates: Candidate[] = [];
    const isShortLookup = rawTrimmed.length <= 12 && facts.facts.filter((f) => !f.isTarget).length === 0;

    for (const rev of candidateRevPool.values()) {
      const evaluation = this.scoreRevision(
        rev,
        facts,
        exactHitFormulas.has(rev.formulaId),
        ftsRankByFormula.get(rev.formulaId) ?? Number.MAX_SAFE_INTEGER,
        isShortLookup,
      );
      if (evaluation.score > 0 || evaluation.matchedEvidences.length > 0) {
        candidates.push(evaluation);
      }
    }

    // 排序：1) 是否通过证据门槛；2) 未冲突优先于已冲突；3) 总分降序；4) 目标命中；5) FTS 名次；6) 稳定 formulaId
    candidates.sort((a, b) => {
      if (a.passedEvidenceGate !== b.passedEvidenceGate) {
        return a.passedEvidenceGate ? -1 : 1;
      }
      if (a.excludedByConflict !== b.excludedByConflict) {
        return a.excludedByConflict ? 1 : -1;
      }
      if (Math.abs(a.score - b.score) > 1e-6) {
        return b.score - a.score;
      }
      if (Math.abs(a.scoreBreakdown.targetScore - b.scoreBreakdown.targetScore) > 1e-6) {
        return b.scoreBreakdown.targetScore - a.scoreBreakdown.targetScore;
      }
      const rankA = ftsRankByFormula.get(a.formulaId) ?? Number.MAX_SAFE_INTEGER;
      const rankB = ftsRankByFormula.get(b.formulaId) ?? Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return a.formulaId.localeCompare(b.formulaId);
    });

    // 复合题（同时含计算问与概念简答问）时，保底保留 1 条高概念匹配的仅查阅知识卡进入 Top-limit
    const topSlice = candidates.slice(0, limit);
    const hasRefInTop = topSlice.some(
      (c) => revByFormula.get(c.formulaId)?.readOnlyReference,
    );
    if (!hasRefInTop && limit >= 2 && candidates.length > limit) {
      const topRef = candidates
        .slice(limit)
        .find(
          (c) =>
            c.passedEvidenceGate &&
            !c.excludedByConflict &&
            revByFormula.get(c.formulaId)?.readOnlyReference &&
            c.scoreBreakdown.conceptScore >= 20,
        );
      if (topRef) {
        topSlice[limit - 1] = topRef;
      }
    }
    return topSlice;
  }

  private scoreRevision(
    rev: FormulaRevision,
    facts: QueryFacts,
    hitExact: boolean,
    _ftsRank: number,
    isShortLookup: boolean,
  ): Candidate {
    const evidences: EvidenceItem[] = [];
    const slotById = new Map(rev.slots.map((s) => [s.slotId, s]));
    const numericFacts = facts.facts.filter((f) => !f.isTarget && !f.negated && f.numericValue !== undefined);

    // A. 目标量吻合度 (35)
    let bestTargetRatio = 0;
    let bestSolveFormId: string | null = rev.solveForms[0]?.solveFormId ?? null;
    const matchedTargetFacts = facts.facts.filter((f) => f.isTarget);

    if (facts.targetKindIds.length > 0 && rev.solveForms.length > 0) {
      let bestFormCombined = -1;
      for (const sf of rev.solveForms) {
        const targetSlot = slotById.get(sf.targetSlotId);
        const targetHit = targetSlot && facts.targetKindIds.includes(targetSlot.kindId) ? 1 : 0;

        // 同时评估该方向下输入槽位覆盖率与角色匹配（如半角 vs 全角、FSR vs FWHM），同一 factId 不重复计分
        let coveredInputs = 0;
        let roleBonus = 0;
        const usedFactIds = new Set<string>();
        for (const inId of sf.inputSlotIds) {
          const inSlot = slotById.get(inId);
          if (!inSlot) continue;
          const matched = numericFacts.find((f) => {
            if (usedFactIds.has(f.factId)) return false;
            if (!f.kindCandidates.includes(inSlot.kindId)) return false;
            if (inSlot.objectRole === 'full_angle') return f.roleHint === 'full_angle';
            if (inSlot.objectRole === 'half_angle') return f.roleHint !== 'full_angle';
            if (inSlot.objectRole) {
              if (f.objectLabel && f.objectLabel !== inSlot.objectRole) return false;
              if (f.roleHint && f.roleHint !== inSlot.objectRole) return false;
            }
            return true;
          });
          if (matched) {
            usedFactIds.add(matched.factId);
            coveredInputs += 1;
            if (inSlot.objectRole && (matched.roleHint === inSlot.objectRole || matched.objectLabel === inSlot.objectRole)) {
              roleBonus += 0.25;
            }
          }
        }
        const inputRatio = sf.inputSlotIds.length > 0 ? coveredInputs / sf.inputSlotIds.length : 0;

        // 额外微调：半角/全角方向匹配
        const hasHalfFact = numericFacts.some((f) => f.roleHint === 'half_angle');
        const hasFullFact = numericFacts.some((f) => f.roleHint === 'full_angle');
        if (hasHalfFact && sf.title.includes('半角')) roleBonus += 0.2;
        if (hasFullFact && sf.title.includes('全角')) roleBonus += 0.2;

        const combined = targetHit * 2 + inputRatio + roleBonus;
        if (combined > bestFormCombined) {
          bestFormCombined = combined;
          bestSolveFormId = sf.solveFormId;
          bestTargetRatio = targetHit;
        }
      }
      if (bestTargetRatio > 0) {
        evidences.push({
          category: 'target',
          description: `目标物理量命中 (${facts.targetKindIds.join(', ')})`,
          span: matchedTargetFacts[0]?.span ?? null,
        });
      }
    }

    // B. 概念/关键词/公式名匹配度 (25)
    let hitFormulaName = false;
    const normPrompt = facts.normalizedText;
    if (normPrompt.includes(rev.title) || rev.title === normPrompt) {
      hitFormulaName = true;
      evidences.push({
        category: 'formula_name',
        description: `命中公式名称「${rev.title}」`,
        span: null,
      });
    }

    const matchedKeywordSet = new Set<string>();
    for (const kw of rev.keywords) {
      // 单个 ASCII 字母（如 m/f/a/v）仅在精确短查找或明确赋值/独立符号（且非前接数字的单位）时匹配
      if (/^[a-zA-Z]$/.test(kw)) {
        if (normPrompt === kw || new RegExp(`(?<![\\d.\\s])[${kw}]\\s*=`).test(normPrompt)) {
          matchedKeywordSet.add(kw);
        }
        continue;
      }
      if (normPrompt.includes(kw) || facts.conceptTerms.includes(kw)) {
        matchedKeywordSet.add(kw);
      }
    }
    if (hitExact) {
      matchedKeywordSet.add('精确索引命中');
    }

    // 针对纯“仅查阅”条目或长文本匹配，检查标题拆分词与笔记专有词命中情况
    const titleWords = rev.title.split(/[与和、（）()\s]+/).filter((w) => w.length >= 2);
    for (const tw of titleWords) {
      if (normPrompt.includes(tw)) {
        matchedKeywordSet.add(tw);
      }
    }

    // 对短词描述如“每秒振动多少次”通过 aliases 映射到槽位量种
    for (const al of this.pack.aliases) {
      if (/^[a-zA-Z]$/.test(al.term)) continue;
      if (normPrompt.includes(al.term) && rev.slots.some((s) => s.kindId === al.kindId)) {
        matchedKeywordSet.add(al.term);
      }
    }

    const conceptDenominator = Math.min(Math.max(rev.keywords.length, 2), 4);
    const conceptRatio = hitFormulaName
      ? 1
      : Math.min(1, matchedKeywordSet.size / conceptDenominator);

    if (matchedKeywordSet.size > 0 && !hitFormulaName) {
      evidences.push({
        category: 'concept',
        description: `命中概念/关键词：${Array.from(matchedKeywordSet).slice(0, 4).join('、')}`,
        span: null,
      });
    }

    // C. 已知输入槽位覆盖率 (25) —— 仅算绑定清楚（非纯通用单位猜想）的题设量
    let inputRatio = 0;
    const chosenSf = rev.solveForms.find((s) => s.solveFormId === bestSolveFormId);
    const matchedInputSpans: EvidenceItem[] = [];

    if (chosenSf && chosenSf.inputSlotIds.length > 0) {
      let covered = 0;
      const usedFactIds = new Set<string>();
      for (const inId of chosenSf.inputSlotIds) {
        const slot = slotById.get(inId);
        if (!slot) continue;
        const matched = numericFacts.find((f) => {
          if (usedFactIds.has(f.factId)) return false;
          if (!f.kindCandidates.includes(slot.kindId)) return false;
          if (slot.objectRole === 'full_angle') return f.roleHint === 'full_angle';
          if (slot.objectRole === 'half_angle') return f.roleHint !== 'full_angle';
          if (slot.objectRole) {
            if (f.objectLabel && f.objectLabel !== slot.objectRole) return false;
            if (f.roleHint && f.roleHint !== slot.objectRole) return false;
          }
          return true;
        });
        if (matched) {
          usedFactIds.add(matched.factId);
          covered += 1;
          if (matched.state === 'resolved') {
            matchedInputSpans.push({
              category: 'input',
              description: `输入 ${slot.displaySymbol} ← ${matched.span?.rawText ?? matched.numericValue}`,
              span: matched.span,
            });
          }
        }
      }
      inputRatio = covered / chosenSf.inputSlotIds.length;
      if (matchedInputSpans.length > 0) {
        evidences.push(...matchedInputSpans);
      }
    }

    // D. 适用情境正证据 & 条件冲突审查 (15)
    let contextRatio = 0;
    let excludedByConflict = false;
    const exclusionReasons: string[] = [];
    const conditionEvaluations: ConditionEvaluation[] = [];

    if (rev.conditions.length > 0) {
      let satisfiedCount = 0;
      for (const cond of rev.conditions) {
        let state: ConditionEvaluation['state'] = CONDITION_TRUTH_STATE.UNKNOWN;
        if (cond.predicate.type === 'slot_medium_equals') {
          const targetSlot = slotById.get(cond.predicate.targetSlotId);
          const wlFact = numericFacts.find(
            (f) => targetSlot && f.kindCandidates.includes(targetSlot.kindId),
          );
          if (wlFact?.referenceMedium) {
            state =
              wlFact.referenceMedium === cond.predicate.expectedMedium
                ? CONDITION_TRUTH_STATE.SATISFIED
                : CONDITION_TRUTH_STATE.CONFLICTED;
          }
        }
        if (state === CONDITION_TRUTH_STATE.SATISFIED) {
          satisfiedCount += 1;
          evidences.push({
            category: 'condition',
            description: `满足适用条件：${cond.promptText}`,
            span: null,
          });
        } else if (state === CONDITION_TRUTH_STATE.CONFLICTED && cond.required) {
          excludedByConflict = true;
          exclusionReasons.push(cond.conflictText);
        }
        conditionEvaluations.push({
          conditionId: cond.conditionId,
          promptText: cond.promptText,
          conflictText: cond.conflictText,
          required: cond.required,
          state,
        });
      }
      contextRatio = satisfiedCount / rev.conditions.length;
    } else if (
      normPrompt.includes(rev.subject) ||
      (rev.keywords.some((k) => facts.contextTags.includes(k) || normPrompt.includes(k)))
    ) {
      contextRatio = matchedKeywordSet.size >= 2 ? 0.6 : 0.2;
    }

    const targetScore = Number((bestTargetRatio * this.weights.targetMatch).toFixed(2));
    const conceptScore = Number((conceptRatio * this.weights.conceptMatch).toFixed(2));
    const inputScore = Number((inputRatio * this.weights.inputCoverage).toFixed(2));
    const contextScore = Number((contextRatio * this.weights.contextPositive).toFixed(2));
    const totalScore = Number(
      (targetScore + conceptScore + inputScore + contextScore).toFixed(2),
    );

    // 证据门槛校验：
    // 1. 命中专属公式名；2. 独立证据类别 >= 2；3. 短词精确查公式模式命中 2+ 词或精确符号；4. 仅查阅专有知识点命中 >= 2 关键词
    const distinctEvidenceCats = new Set(evidences.map((e) => e.category));
    const passedEvidenceGate =
      hitFormulaName ||
      distinctEvidenceCats.size >= 2 ||
      (isShortLookup && (hitExact || matchedKeywordSet.size >= 1)) ||
      (rev.readOnlyReference && matchedKeywordSet.size >= 2);

    return {
      formulaId: rev.formulaId,
      revisionId: rev.revisionId,
      title: rev.title,
      subject: rev.subject,
      displayTex: rev.displayTex,
      displayText: rev.displayText,
      bestSolveFormId,
      alternateSolveFormIds: rev.solveForms
        .filter((s) => s.solveFormId !== bestSolveFormId)
        .map((s) => s.solveFormId),
      score: totalScore,
      scoreBreakdown: {
        targetScore,
        conceptScore,
        inputScore,
        contextScore,
        totalScore,
      },
      passedEvidenceGate,
      excludedByConflict,
      exclusionReasons,
      matchedEvidences: evidences,
      conditionEvaluations,
    };
  }
}
