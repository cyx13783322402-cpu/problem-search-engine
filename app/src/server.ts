/**
 * Windows 本地离线 HTTP 服务（仅绑定 127.0.0.1，零外部网络请求）。
 * 整合：M1 SQLite 持久化与导入导出 + M2 解析与双索引检索 + M3 通用求解与 1-on-1 拟合器。
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, extname, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { FormulaPack, FormulaRevision } from '../../contracts/src/models.ts';
import type { ImportDecision, UserOverrides } from '../../contracts/src/interfaces.ts';
import { SOLVE_STATUS } from '../../contracts/src/interfaces.ts';
import { loadLaserCourseSeedPack } from '../../contracts/src/fixtures/optics_samples.ts';
import { FormulaStorage } from '../../storage/src/formula_store.ts';
import { RuleBasedFormulaParser } from '../../retrieval/src/parser.ts';
import { DualIndexCandidateSearcher } from '../../retrieval/src/searcher.ts';
import {
  GeneralFormulaSolver,
  validateFormulaRevision,
} from '../../solver/src/general_solver.ts';
import { MAX_CHAIN_DEPTH, MultiStepChainSolver } from '../../solver/src/chain_solver.ts';
import { fitLidtLinearLeastSquares, type LidtDataPoint } from '../../solver/src/lidt_fitter.ts';
import {
  autoEvaluateSurfaceDefects,
  evaluateScratchRating,
  type ScratchEvaluationInput,
} from '../../solver/src/scratch_evaluator.ts';
import { solveOpticsFrequency, type OpticsSolveInput } from '../../solver/src/optics_demo_solver.ts';
import {
  autoEvaluateDataSeries,
  computeSampleStats,
  evaluateCrdsSeries,
  evaluateMetrologyUncertainty,
  fitM2Hyperbola,
} from '../../solver/src/stats_tools.ts';
import { generateShortAnswer, type ShortAnswerRefInput } from '../../solver/src/short_answer_generator.ts';
import { UnitRegistry } from '../../solver/src/units.ts';
import { evaluateCourseWorksheet } from '../../solver/src/course_worksheets.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(__dirname, '..', 'public');
const DEFAULT_DB_PATH = resolve(__dirname, '..', '..', 'runtime_data', 'formulas.sqlite');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

export interface AppServerOptions {
  dbPath?: string;
  host?: string;
  port?: number;
  seedPack?: FormulaPack;
}

export interface RunningAppServer {
  server: Server;
  store: FormulaStorage;
  port: number;
  host: string;
  close: () => Promise<void>;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, rejectBody) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        rejectBody(new Error('请求体过大（超过 2MB）'));
      }
    });
    req.on('end', () => resolveBody(raw));
    req.on('error', rejectBody);
  });
}

function serveStaticFile(reqPath: string, res: ServerResponse): void {
  const relative = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const safePath = normalize(relative).replace(/^(\.\.[/\\])+/, '');
  const fullPath = resolve(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR) || !existsSync(fullPath) || !statSync(fullPath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
  const content = readFileSync(fullPath);
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control':
      ext === '.woff2' || ext === '.woff' || ext === '.ttf'
        ? 'public, max-age=86400'
        : 'no-store',
  });
  res.end(content);
}

/** 创建并启动本地离线服务实例 */
export async function startAppServer(options: AppServerOptions = {}): Promise<RunningAppServer> {
  const dbPath = options.dbPath ?? DEFAULT_DB_PATH;
  const host = options.host ?? '127.0.0.1';
  const requestedPort = options.port ?? 43120;

  const seedPack = options.seedPack ?? loadLaserCourseSeedPack();
  const store = new FormulaStorage(dbPath);
  if (store.listAllFormulas().length === 0) {
    store.validateAndImport(seedPack, [], false);
  } else if (!options.seedPack) {
    // 随新版程序启动时自动同步内置种子公式（不影响用户自定义新增的其他公式 ID）
    store.validateAndImport(
      seedPack,
      seedPack.formulas.map((f) => ({ formulaId: f.formulaId, resolution: 'replace_existing' })),
      false,
    );
  }

  const getPackRuntime = () => {
    const units = store.listUnits();
    const quantityKinds = store.listQuantityKinds();
    const aliases = store.listAliases();
    const constants = store.listConstants();
    const parser = new RuleBasedFormulaParser({ units, quantityKinds, aliases });
    const searcher = new DualIndexCandidateSearcher(store, { aliases });
    const solver = new GeneralFormulaSolver({ units, quantityKinds, constants });
    const chainSolver = new MultiStepChainSolver(
      { units, quantityKinds, constants },
      store.listPublishedRevisions(),
    );
    return { units, quantityKinds, aliases, constants, parser, searcher, solver, chainSolver };
  };

  const server = createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url ?? '/', `http://${host}:${requestedPort}`);
      const pathname = reqUrl.pathname;

      if (req.method === 'GET' && pathname === '/api/health') {
        const published = store.listPublishedRevisions();
        sendJson(res, 200, {
          status: 'ok',
          offlineMode: true,
          branchMode: 'multi-step-chaining',
          maxChainDepth: MAX_CHAIN_DEPTH,
          bindHost: host,
          sqliteVersion: store.getSqliteVersion(),
          schemaVersion: store.getSchemaVersion(),
          fts5Available: true,
          dbPath: store.dbPath,
          publishedCount: published.length,
          packVersion: seedPack.packVersion,
          constantsVersion: seedPack.constantsVersion,
        });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/search') {
        const q = reqUrl.searchParams.get('q') ?? '';
        if (!q.trim()) {
          const all = store.listPublishedRevisions().slice(0, 10).map((r) => ({
            formulaId: r.formulaId,
            revisionId: r.revisionId,
            title: r.title,
            subject: r.subject,
            displayTex: r.displayTex,
            displayText: r.displayText,
            matchSource: 'published',
            bm25Rank: null,
          }));
          sendJson(res, 200, { query: q, count: all.length, hits: all });
          return;
        }
        const exact = store.searchExact(q);
        const fts = store.searchFts(q, 10);
        const merged = new Map<string, unknown>();
        for (const h of exact) merged.set(h.formulaId, h);
        for (const h of fts) {
          if (!merged.has(h.formulaId)) merged.set(h.formulaId, h);
        }
        const hits = Array.from(merged.values()).slice(0, 5);
        sendJson(res, 200, { query: q, count: hits.length, hits });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/solve/optics') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as Partial<OpticsSolveInput>;
        const solveInput: OpticsSolveInput = {
          wavelengthValue: Number(payload.wavelengthValue),
          wavelengthUnit: typeof payload.wavelengthUnit === 'string' ? payload.wavelengthUnit : 'nm',
          mediumState:
            payload.mediumState === 'vacuum' ||
            payload.mediumState === 'medium' ||
            payload.mediumState === 'unknown'
              ? payload.mediumState
              : 'unknown',
          phaseVelocityValue:
            payload.phaseVelocityValue !== undefined && payload.phaseVelocityValue !== null
              ? Number(payload.phaseVelocityValue)
              : undefined,
          phaseVelocityUnit:
            typeof payload.phaseVelocityUnit === 'string' ? payload.phaseVelocityUnit : 'm/s',
          refractiveIndexValue:
            payload.refractiveIndexValue !== undefined && payload.refractiveIndexValue !== null
              ? Number(payload.refractiveIndexValue)
              : undefined,
        };
        sendJson(res, 200, solveOpticsFrequency(solveInput));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/exam/query') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as {
          text?: string;
          overrides?: UserOverrides;
          subject?: string;
          limit?: number;
          includeShortAnswer?: boolean;
          useLocalLlm?: boolean;
          ollamaModel?: string;
          timeoutMs?: number;
        };
        const text = typeof payload.text === 'string' ? payload.text : '';
        const overrides = payload.overrides;
        const limit = typeof payload.limit === 'number' ? payload.limit : 5;

        const { units, parser, searcher, solver, chainSolver } = getPackRuntime();
        const queryFacts = parser.parse(text, overrides);
        const unitRegistry = new UnitRegistry(units);
        const courseWorksheet = evaluateCourseWorksheet(queryFacts, unitRegistry);
        const allCandidates = searcher.search(
          queryFacts,
          payload.subject ? { subject: payload.subject } : undefined,
          payload.includeShortAnswer ? 60 : 20,
        );

        const activeCandidates = allCandidates
          .filter((c) => c.passedEvidenceGate && !c.excludedByConflict)
          .slice(0, limit);
        const excludedCandidates = allCandidates.filter((c) => c.excludedByConflict);
        const lowEvidenceCandidates = allCandidates
          .filter((c) => !c.passedEvidenceGate && !c.excludedByConflict)
          .slice(0, limit);

        const hasReliableMatch = activeCandidates.length > 0 || text.trim().length === 0;
        const displayCandidates = courseWorksheet ? [] : hasReliableMatch ? activeCandidates : lowEvidenceCandidates;

        const rawResults = displayCandidates.map((cand) => {
          const rev = store.getRevision(cand.revisionId)!;
          return {
            candidate: cand,
            solveResult: solver.solve(cand, rev, queryFacts, overrides),
            revision: rev,
          };
        });

        // P5 可解性重排：已可解且高置信度的结果优先于缺量项，同时保留参考知识卡顺序权重
        const results = [...rawResults].sort((a, b) => {
          const rankStatus = (r: (typeof rawResults)[number]): number => {
            if (r.solveResult.status === SOLVE_STATUS.COMPUTABLE) {
              return (r.solveResult.confidence?.score ?? 90) >= 80 ? 3 : 2;
            }
            if (r.solveResult.status === SOLVE_STATUS.READ_ONLY) return 1.5;
            if (r.solveResult.status === SOLVE_STATUS.AMBIGUOUS_VARIABLE) return 1;
            return 0;
          };
          const diff = rankStatus(b) - rankStatus(a);
          if (Math.abs(diff) > 0.1) return diff;
          return b.candidate.score - a.candidate.score;
        });

        // 对单步尚未算出的目标量执行受限深度的多步自动链式推导
        const solvedTargetKinds = new Set<string>();
        const solvedFormIds = new Set<string>();
        for (const r of results) {
          if (r.solveResult.status === SOLVE_STATUS.COMPUTABLE && r.solveResult.solveFormId) {
            solvedFormIds.add(r.solveResult.solveFormId);
            const sf = r.revision.solveForms.find((s) => s.solveFormId === r.solveResult.solveFormId);
            const targetSlot = sf ? r.revision.slots.find((sl) => sl.slotId === sf.targetSlotId) : undefined;
            if (targetSlot) {
              solvedTargetKinds.add(targetSlot.kindId);
            }
          }
        }
        const chainResults = courseWorksheet ? [] : chainSolver.solveChains(queryFacts, solvedTargetKinds, overrides, solvedFormIds);

        // P3 自动实验数据统计派发
        const cavFact = queryFacts.facts.find((f) => !f.isTarget && f.kindCandidates.includes('distance'));
        const wavelengths = new Set(queryFacts.facts.filter(
          (f) => !f.isTarget && !f.negated && f.kindCandidates.includes('wavelength') && f.canonicalUnitId === 'm',
        ).map((f) => f.canonicalValue));
        const powerFacts = queryFacts.facts
          .filter(
            (f) =>
              !f.isTarget &&
              !f.negated &&
              f.numericValue !== undefined &&
              (f.kindCandidates.includes('power') || f.roleHint === 'ub' || f.roleHint === 'std' || f.roleHint === 'k_cov'),
          )
          .map((f) => ({
            value: f.canonicalValue ?? f.numericValue!,
            roleHint: f.roleHint,
            symbolHint: f.symbolHint,
          }));
        const statsResults = courseWorksheet ? [courseWorksheet] : [
          ...(queryFacts.dataSeries && queryFacts.dataSeries.length > 0
            ? autoEvaluateDataSeries(
                queryFacts.dataSeries, queryFacts.normalizedText, powerFacts, cavFact?.canonicalValue,
                wavelengths.size === 1 ? wavelengths.values().next().value : undefined,
                unitRegistry,
              )
            : []),
          ...[autoEvaluateSurfaceDefects(queryFacts.normalizedText)].filter((x) => x !== null),
        ];

        let shortAnswer = null;
        if (payload.includeShortAnswer) {
          const refCards: ShortAnswerRefInput[] = [];
          const seenRefIds = new Set<string>();
          for (const r of results) {
            if (r.revision.readOnlyReference && !seenRefIds.has(r.revision.formulaId)) {
              seenRefIds.add(r.revision.formulaId);
              refCards.push({
                title: r.revision.title,
                displayText: r.revision.displayText,
                notes: r.revision.notes,
                source: r.revision.source,
              });
            }
          }
          // 复合计算+简答或跨章综合简答大题中，从已过门槛的候选中补足排名前列的高相关参考知识卡（最多 4 张）
          if (!courseWorksheet && refCards.length < 4) {
            for (const cand of allCandidates) {
              if (!cand.passedEvidenceGate || cand.excludedByConflict) continue;
              if (seenRefIds.has(cand.formulaId)) continue;
              if (cand.scoreBreakdown.conceptScore < 12 || cand.score < 24) continue;
              const rev = store.getRevision(cand.revisionId);
              if (!rev || !rev.readOnlyReference) continue;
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
          const summaries: string[] = [];
          for (const r of results) {
            for (const solved of [r.solveResult, ...(r.solveResult.additionalResults ?? [])]) {
              if (solved.status === SOLVE_STATUS.COMPUTABLE && solved.numericResult) {
                summaries.push(
                  `${r.revision.title}：${solved.targetSymbol ?? ''} ≈ ${solved.numericResult.formattedValue} ${solved.numericResult.unitSymbol}`,
                );
              }
            }
          }
          for (const ch of chainResults) {
            summaries.push(`${ch.flowSummary}：${ch.targetSymbol} ≈ ${ch.finalAnswer.formattedValue} ${ch.targetUnitSymbol}`);
          }
          for (const st of statsResults) {
            summaries.push(...st.steps);
          }
          shortAnswer = await generateShortAnswer({
            prompt: text,
            referenceCards: refCards,
            solveSummaries: summaries,
            useLocalLlm: Boolean(payload.useLocalLlm),
            ollamaModel: payload.ollamaModel,
            timeoutMs: payload.timeoutMs,
          });
        }

        sendJson(res, 200, {
          hasReliableMatch: hasReliableMatch || chainResults.length > 0 || statsResults.length > 0,
          queryFacts,
          results,
          excludedCandidates,
          chainResults,
          statsResults,
          shortAnswer,
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/data/stats') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as {
          mode?: 'sample_stats' | 'metrology_uncertainty' | 'crds' | 'm2_hyperbola';
          values?: number[];
          refValue?: number;
          uB?: number;
          k?: number;
          unit?: string;
          cavityLengthM?: number;
          points?: Array<{ z: number; d: number }>;
          wavelengthM?: number;
        };
        if (payload.mode === 'metrology_uncertainty') {
          sendJson(
            res,
            200,
            evaluateMetrologyUncertainty(
              payload.values ?? [],
              payload.refValue ?? 0,
              payload.uB ?? 0,
              payload.k ?? 2,
              payload.unit ?? 'W',
            ),
          );
          return;
        }
        if (payload.mode === 'crds') {
          sendJson(res, 200, evaluateCrdsSeries(payload.values ?? [], payload.cavityLengthM ?? 0));
          return;
        }
        if (payload.mode === 'm2_hyperbola') {
          sendJson(res, 200, fitM2Hyperbola(payload.points ?? [], payload.wavelengthM ?? 1064e-9));
          return;
        }
        sendJson(res, 200, computeSampleStats(payload.values ?? [], payload.unit ?? ''));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/exam/short-answer') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as {
          prompt?: string;
          useLocalLlm?: boolean;
          ollamaModel?: string;
          timeoutMs?: number;
        };
        const text = typeof payload.prompt === 'string' ? payload.prompt : '';
        const { parser, searcher, solver } = getPackRuntime();
        const queryFacts = parser.parse(text);
        const cands = searcher.search(queryFacts, undefined, 5);
        const refCards: ShortAnswerRefInput[] = [];
        const summaries: string[] = [];
        for (const c of cands) {
          const rev = store.getRevision(c.revisionId)!;
          if (rev.readOnlyReference) {
            refCards.push({ title: rev.title, displayText: rev.displayText, notes: rev.notes, source: rev.source });
          } else {
            const sr = solver.solve(c, rev, queryFacts);
            for (const solved of [sr, ...(sr.additionalResults ?? [])]) {
              if (solved.status === SOLVE_STATUS.COMPUTABLE && solved.numericResult) {
                summaries.push(`${rev.title}：${solved.targetSymbol ?? ''} ≈ ${solved.numericResult.formattedValue} ${solved.numericResult.unitSymbol}`);
              }
            }
          }
        }
        const sa = await generateShortAnswer({
          prompt: text,
          referenceCards: refCards,
          solveSummaries: summaries,
          useLocalLlm: Boolean(payload.useLocalLlm),
          ollamaModel: payload.ollamaModel,
          timeoutMs: payload.timeoutMs,
        });
        sendJson(res, 200, sa);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/lidt/fit') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as {
          points?: LidtDataPoint[];
          excludeSaturated?: boolean;
        };
        const out = fitLidtLinearLeastSquares(payload.points ?? [], {
          excludeSaturated: Boolean(payload.excludeSaturated),
        });
        sendJson(res, 200, out);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/scratch/evaluate') {
        const bodyText = await readRequestBody(req);
        const payload = JSON.parse(bodyText || '{}') as ScratchEvaluationInput;
        try {
          const out = evaluateScratchRating(payload);
          sendJson(res, 200, out);
        } catch (err) {
          sendJson(res, 400, { ok: false, message: (err as Error).message });
        }
        return;
      }

      if (req.method === 'GET' && pathname === '/api/library/formulas') {
        sendJson(res, 200, {
          formulas: store.listFormulaSummaries(),
          quantityKinds: store.listQuantityKinds(),
          units: store.listUnits(),
        });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/draft') {
        const bodyText = await readRequestBody(req);
        const rev = JSON.parse(bodyText) as FormulaRevision;
        const saved = store.saveDraft(rev);
        sendJson(res, 200, { formula: saved });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/validate') {
        const bodyText = await readRequestBody(req);
        const rev = JSON.parse(bodyText) as FormulaRevision;
        const report = validateFormulaRevision(rev, {
          units: store.listUnits(),
          quantityKinds: store.listQuantityKinds(),
          constants: store.listConstants(),
        });
        sendJson(res, 200, report);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/publish') {
        const bodyText = await readRequestBody(req);
        const { formulaId, revisionId } = JSON.parse(bodyText) as {
          formulaId: string;
          revisionId: string;
        };
        const updated = store.publishRevision(formulaId, revisionId);
        sendJson(res, 200, { formula: updated });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/archive') {
        const bodyText = await readRequestBody(req);
        const { formulaId } = JSON.parse(bodyText) as { formulaId: string };
        const updated = store.archiveFormula(formulaId);
        sendJson(res, 200, { formula: updated });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/restore') {
        const bodyText = await readRequestBody(req);
        const { formulaId } = JSON.parse(bodyText) as { formulaId: string };
        const updated = store.restoreFormula(formulaId);
        sendJson(res, 200, { formula: updated });
        return;
      }

      if (req.method === 'GET' && pathname === '/api/library/export') {
        const pack = store.exportFormulaPack();
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="formula_pack_v1.json"',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify(pack, null, 2));
        return;
      }

      if (req.method === 'POST' && pathname === '/api/library/import') {
        const bodyText = await readRequestBody(req);
        const { pack, decisions, dryRun } = JSON.parse(bodyText) as {
          pack: FormulaPack;
          decisions?: ImportDecision[];
          dryRun?: boolean;
        };
        const report = store.validateAndImport(pack, decisions ?? [], Boolean(dryRun));
        sendJson(res, 200, report);
        return;
      }

      if (req.method === 'GET') {
        serveStaticFile(pathname, res);
        return;
      }

      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(requestedPort, host, () => {
      server.removeListener('error', rejectListen);
      resolveListen();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort;

  return {
    server,
    store,
    port: actualPort,
    host,
    close: async () => {
      await new Promise<void>((resolveClose) => {
        server.close(() => resolveClose());
      });
      store.close();
    },
  };
}

function openBrowserQuietly(url: string): void {
  try {
    if (process.platform === 'win32') {
      const child = spawn('cmd', ['/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    }
  } catch {
    // 浏览器拉起失败时静默降级，用户可直接复制终端中的本地地址访问
  }
}

const isDirectEntry =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectEntry) {
  const hasExplicitPort = process.env.PORT !== undefined && process.env.PORT.trim() !== '';
  const basePort = Number(hasExplicitPort ? process.env.PORT : 43120);
  const maxPort = hasExplicitPort ? basePort : 43130;
  const shouldOpenBrowser =
    process.argv.includes('--open') || process.env.OPEN_BROWSER === '1';

  (async () => {
    let running: RunningAppServer | null = null;
    for (let candidatePort = basePort; candidatePort <= maxPort; candidatePort += 1) {
      try {
        running = await startAppServer({ port: candidatePort });
        break;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === 'EADDRINUSE' && !hasExplicitPort && candidatePort < maxPort) {
          console.log(`端口 ${candidatePort} 已被占用，自动尝试下一端口 ${candidatePort + 1}...`);
          continue;
        }
        throw err;
      }
    }

    if (!running) {
      throw new Error(`端口范围 ${basePort}~${maxPort} 均被占用，请通过环境变量 PORT 指定空闲端口。`);
    }

    const url = `http://${running.host}:${running.port}`;
    const publishedCount = running.store.listPublishedRevisions().length;
    console.log('============================================================');
    console.log('开卷考试公式辅助工具（100% 本地离线 · 多步自动链式推导版）');
    console.log(`访问地址: ${url}`);
    console.log(`已加载内置公式与参考卡片: ${publishedCount} 条`);
    console.log(`本地 SQLite 数据库: ${running.store.dbPath}`);
    console.log('提示: 保持此窗口开启即可使用；测试结束后按 Ctrl+C 关闭服务。');
    console.log('============================================================');

    if (shouldOpenBrowser) {
      openBrowserQuietly(url);
    }
  })().catch((err) => {
    console.error('启动本地服务失败:', err);
    process.exit(1);
  });
}
