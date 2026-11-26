/**
 * M0 阶段自动化验收测试套件（node:test）。
 * 覆盖：契约夹具完整性、SQLite 持久化与 FTS5/精确符号检索、
 *       单位换算与受限 AST 求值器、光学三题状态机、离线零外链检查与本地服务冒烟测试。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  InMemoryFormulaRepository,
  OPTICS_SAMPLE_CASES,
  SOLVE_STATUS,
  loadOpticsSeedPack,
} from '../../contracts/src/index.ts';
import {
  UnitRegistry,
  evaluateRestrictedExpression,
  formatSignificant,
  solveOpticsFrequency,
  ZERO_DIMENSION,
} from '../../solver/src/index.ts';
import { SqliteFormulaStore } from '../../storage/src/index.ts';
import { startAppServer } from '../../app/src/server.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');

test('契约与光学三题样题夹具校验：非 computable 状态绝不允许输出 numericResult', () => {
  const repo = InMemoryFormulaRepository.createWithOpticsSeed();
  const published = repo.listPublishedRevisions();
  assert.equal(published.length, 2);

  for (const sample of OPTICS_SAMPLE_CASES) {
    assert.ok(sample.promptText.length > 0);
    if (sample.expectedSolveResult.status === SOLVE_STATUS.COMPUTABLE) {
      assert.ok(sample.expectedSolveResult.numericResult !== null);
    } else {
      assert.equal(sample.expectedSolveResult.numericResult, null);
    }
  }
});

test('SQLite 持久化与 FTS5 + 精确索引：写入磁盘→关闭→重启重开数据仍在', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-m0-sqlite-'));
  const dbPath = join(tempDir, 'test.sqlite');
  const seedPack = loadOpticsSeedPack();

  try {
    const store1 = new SqliteFormulaStore(dbPath);
    store1.upsertFormulaPack(seedPack);
    assert.equal(store1.listPublishedRevisions().length, 2);
    store1.close();

    // 模拟断网重启后重新打开同一个本地 SQLite 文件
    const store2 = new SqliteFormulaStore(dbPath);
    const reloaded = store2.listPublishedRevisions();
    assert.equal(reloaded.length, 2);

    const exactLambda = store2.searchExact('λ');
    assert.ok(exactLambda.length >= 1, '单符号 λ 必须能精确召回');

    const ftsHits = store2.searchFts('真空波长 频率');
    assert.ok(ftsHits.length >= 1, 'FTS5 BM25 必须能召回光学公式');
    assert.equal(ftsHits[0]!.formulaId, 'formula-optics-freq-vacuum');
    store2.close();
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('单位换算引擎：nm、km/h、deg 与 mW/MW 大小写严格区分', () => {
  const registry = UnitRegistry.createDefault();

  const nmRes = registry.convertToCanonical(500.0, 'nm');
  assert.equal(nmRes.ok, true);
  if (nmRes.ok) {
    assert.ok(Math.abs(nmRes.canonicalValue - 5e-7) < 1e-18);
    assert.equal(nmRes.canonicalUnitId, 'm');
  }

  const kmhRes = registry.convertToCanonical(72, 'km/h');
  assert.equal(kmhRes.ok, true);
  if (kmhRes.ok) {
    assert.ok(Math.abs(kmhRes.canonicalValue - 20) < 1e-12);
    assert.equal(kmhRes.canonicalUnitId, 'm/s');
  }

  const mwSmall = registry.convertToCanonical(1, 'mW');
  const mwLarge = registry.convertToCanonical(1, 'MW');
  assert.equal(mwSmall.ok, true);
  assert.equal(mwLarge.ok, true);
  if (mwSmall.ok && mwLarge.ok) {
    assert.equal(mwSmall.canonicalValue, 1e-3);
    assert.equal(mwLarge.canonicalValue, 1e6);
    assert.notEqual(mwSmall.canonicalValue, mwLarge.canonicalValue);
  }

  const unknownRes = registry.convertToCanonical(10, 'weird_unit');
  assert.equal(unknownRes.ok, false);
});

test('安全 AST 求值器：sin(30°)、量纲校验、除零、负数开方与长度上限诊断', () => {
  const registry = UnitRegistry.createDefault();
  const deg = registry.convertToCanonical(30, 'deg');
  assert.equal(deg.ok, true);
  if (deg.ok) {
    const sinOut = evaluateRestrictedExpression(
      'sin(theta)',
      new Map([['theta', { value: deg.canonicalValue, dimension: deg.dimension, semanticCategory: deg.semanticCategory }]]),
      ZERO_DIMENSION,
    );
    assert.equal(sinOut.ok, true);
    if (sinOut.ok) {
      assert.ok(Math.abs(sinOut.value - 0.5) < 1e-12);
    }
  }

  // 普通无量纲数传入 sin() 必须因角度语义不匹配被拦截
  const plainSin = evaluateRestrictedExpression(
    'sin(x)',
    new Map([['x', { value: 0.5, dimension: ZERO_DIMENSION, semanticCategory: 'plain' }]]),
  );
  assert.equal(plainSin.ok, false);
  if (!plainSin.ok) {
    assert.equal(plainSin.code, 'SEMANTIC_MISMATCH');
  }

  // 长度 + 时间必须拦截量纲不匹配
  const dimMismatch = evaluateRestrictedExpression(
    'l + t',
    new Map([
      ['l', { value: 1, dimension: { ...ZERO_DIMENSION, length: 1 }, semanticCategory: 'plain' }],
      ['t', { value: 2, dimension: { ...ZERO_DIMENSION, time: 1 }, semanticCategory: 'plain' }],
    ]),
  );
  assert.equal(dimMismatch.ok, false);
  if (!dimMismatch.ok) {
    assert.equal(dimMismatch.code, 'DIMENSION_MISMATCH');
  }

  // 除零与负数开方
  const divZero = evaluateRestrictedExpression(
    'a / b',
    new Map([
      ['a', { value: 10, dimension: ZERO_DIMENSION, semanticCategory: 'plain' }],
      ['b', { value: 0, dimension: ZERO_DIMENSION, semanticCategory: 'plain' }],
    ]),
  );
  assert.equal(divZero.ok, false);
  if (!divZero.ok) {
    assert.equal(divZero.code, 'DIVISION_BY_ZERO');
  }

  const negSqrt = evaluateRestrictedExpression(
    'sqrt(x)',
    new Map([['x', { value: -4, dimension: ZERO_DIMENSION, semanticCategory: 'plain' }]]),
  );
  assert.equal(negSqrt.ok, false);
  if (!negSqrt.ok) {
    assert.equal(negSqrt.code, 'OUT_OF_DOMAIN');
  }

  // 未登记函数
  const badFn = evaluateRestrictedExpression('eval(1)', new Map());
  assert.equal(badFn.ok, false);
  if (!badFn.ok) {
    assert.equal(badFn.code, 'UNREGISTERED_FUNCTION');
  }

  // 超长表达式上限
  const tooLong = evaluateRestrictedExpression('1+'.repeat(150) + '1', new Map());
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) {
    assert.equal(tooLong.code, 'EXPRESSION_TOO_LONG');
  }
});

test('光学三题状态机：完整题实算、介质缺量“或”分组、缺条件提问与确认后出值', () => {
  // 1. 完整题：500.0 nm 真空波长求频率
  const res1 = solveOpticsFrequency({
    wavelengthValue: 500.0,
    wavelengthUnit: 'nm',
    mediumState: 'vacuum',
  });
  assert.equal(res1.status, SOLVE_STATUS.COMPUTABLE);
  assert.ok(res1.numericResult !== null);
  assert.ok(Math.abs(res1.numericResult.rawValue - 599584916000000) < 1);
  assert.equal(formatSignificant(res1.numericResult.rawValue, 4), '5.996 × 10^14');

  // 2. 缺物理量：介质中波长 500.0 nm，不输出数值，返回两条“或”路径
  const res2 = solveOpticsFrequency({
    wavelengthValue: 500.0,
    wavelengthUnit: 'nm',
    mediumState: 'medium',
  });
  assert.equal(res2.status, SOLVE_STATUS.MISSING_QUANTITY);
  assert.equal(res2.numericResult, null);
  assert.equal(res2.missingPaths.length, 2);

  // 补充折射率 n = 1.5 后应可算出约 3.997e14 Hz
  const res2WithN = solveOpticsFrequency({
    wavelengthValue: 500.0,
    wavelengthUnit: 'nm',
    mediumState: 'medium',
    refractiveIndexValue: 1.5,
  });
  assert.equal(res2WithN.status, SOLVE_STATUS.COMPUTABLE);
  assert.ok(res2WithN.numericResult !== null);
  assert.ok(Math.abs(res2WithN.numericResult.rawValue - 599584916000000 / 1.5) < 1);

  // 3. 缺条件：未知介质时禁止输出数值，提示确认参考介质
  const res3 = solveOpticsFrequency({
    wavelengthValue: 500.0,
    wavelengthUnit: 'nm',
    mediumState: 'unknown',
  });
  assert.equal(res3.status, SOLVE_STATUS.MISSING_CONDITION);
  assert.equal(res3.numericResult, null);
  assert.equal(res3.missingPaths.length, 1);
  assert.equal(res3.missingPaths[0]!.requirements[0]!.type, 'condition');
});

test('离线合规与本地资源检查：零外部 URL、KaTeX 本地 CSS/JS 与 woff2 字体完备', () => {
  const publicDir = resolve(ROOT_DIR, 'app', 'public');
  const katexDir = resolve(publicDir, 'vendor', 'katex');
  assert.equal(existsSync(resolve(katexDir, 'katex.min.css')), true);
  assert.equal(existsSync(resolve(katexDir, 'katex.min.js')), true);

  const fontFiles = readdirSync(resolve(katexDir, 'fonts'));
  const woff2Count = fontFiles.filter((f) => f.endsWith('.woff2')).length;
  assert.ok(woff2Count >= 20, `本地 woff2 字体数量不足: ${woff2Count}`);

  // 扫描自己编写的前端源码，确保零 http:// / https:// / 常见 CDN 外链
  for (const fileName of ['index.html', 'app.js', 'styles.css']) {
    const content = readFileSync(resolve(publicDir, fileName), 'utf8');
    assert.equal(/https?:\/\//i.test(content), false, `${fileName} 禁止包含任何外部 http/https 链接`);
    assert.equal(/(unpkg|jsdelivr|cdnjs|googleapis)/i.test(content), false, `${fileName} 禁止引用 CDN`);
  }
});

test('本地 127.0.0.1 HTTP 服务冒烟测试：/api/health、/api/search 与 /api/solve/optics', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'formula-m0-srv-'));
  const dbPath = join(tempDir, 'srv.sqlite');
  const running = await startAppServer({ dbPath, port: 0, seedPack: loadOpticsSeedPack() });

  try {
    const baseUrl = `http://${running.host}:${running.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { fts5Available: boolean; publishedCount: number; offlineMode: boolean };
    assert.equal(health.offlineMode, true);
    assert.equal(health.fts5Available, true);
    assert.equal(health.publishedCount, 2);

    const searchRes = await fetch(`${baseUrl}/api/search?q=${encodeURIComponent('λ')}`);
    assert.equal(searchRes.status, 200);
    const searchData = (await searchRes.json()) as { count: number };
    assert.ok(searchData.count >= 1);

    const solveRes = await fetch(`${baseUrl}/api/solve/optics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wavelengthValue: 500.0,
        wavelengthUnit: 'nm',
        mediumState: 'vacuum',
      }),
    });
    assert.equal(solveRes.status, 200);
    const solveData = (await solveRes.json()) as { status: string; numericResult: { formattedValue: string } | null };
    assert.equal(solveData.status, 'computable');
    assert.equal(solveData.numericResult?.formattedValue, '5.996 × 10^14');

    const indexHtmlRes = await fetch(`${baseUrl}/`);
    assert.equal(indexHtmlRes.status, 200);
    const html = await indexHtmlRes.text();
    assert.ok(html.includes('/vendor/katex/katex.min.css'));
  } finally {
    await running.close();
    rmSync(tempDir, { recursive: true, force: true });
  }
});
