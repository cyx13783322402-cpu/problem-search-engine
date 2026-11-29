import assert from 'node:assert/strict';
import test from 'node:test';
import { startAppServer } from '../app/src/server.ts';

test('离线知识库冷启动、网页资源及课程查询', async () => {
  const app = await startAppServer({ dbPath: ':memory:', port: 0 });
  const base = `http://${app.host}:${app.port}`;
  try {
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    const status = await health.json();
    assert.equal(status.bindHost, '127.0.0.1');
    assert.equal(status.publishedCount, 128);
    for (const path of ['/', '/vendor/katex/katex.min.js', '/vendor/katex/katex.min.css', '/vendor/katex/fonts/KaTeX_Main-Regular.woff2']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.ok((await response.arrayBuffer()).byteLength > 0, path);
    }

    const query = async (text: string) => {
      const response = await fetch(base + '/api/exam/query', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, includeShortAnswer: true }),
      });
      assert.equal(response.status, 200);
      return response.json();
    };
    const short = await query('共线干涉自相关有 8:1 的峰背比，能否唯一得到脉冲相位？');
    assert.match(short.shortAnswer.answer, /不能唯一/);
    assert.match(short.shortAnswer.answer, /p26/);
    assert.equal(short.statsResults.length, 0);

    const stats = await query([
      '按 1-on-1 损伤概率求零概率外推的损伤阈值。',
      '| H / J/cm² | 10 | 11 | 12 | 13 | 14 |',
      '|---|---|---|---|---|---|',
      '| 每档总点数 | 10 | 10 | 10 | 10 | 10 |',
      '| 每档损伤点数 | 0 | 2 | 4 | 6 | 10 |',
    ].join('\n'));
    const curve = stats.statsResults.find((result: { kind: string }) => result.kind === 'lidt_course_table');
    const threshold = curve?.metrics.find((metric: { symbol: string }) => metric.symbol === 'H_th')?.value;
    assert.ok(threshold !== undefined && Math.abs(threshold - 100_000) < 1e-6);
  } finally {
    await app.close();
  }
});
