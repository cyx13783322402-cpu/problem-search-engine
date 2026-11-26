/**
 * 将 node_modules 中的 KaTeX 本地静态资源同步至 app/public/vendor/katex，
 * 确保离线打包发行时不依赖外部 CDN 也不需要分发整个 node_modules。
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const katexDist = resolve(rootDir, 'node_modules', 'katex', 'dist');
const targetDir = resolve(rootDir, 'app', 'public', 'vendor', 'katex');

if (!existsSync(katexDist)) {
  throw new Error(`未找到 KaTeX 发行目录: ${katexDist}，请先执行 npm install`);
}

rmSync(targetDir, { recursive: true, force: true });
mkdirSync(targetDir, { recursive: true });

cpSync(resolve(katexDist, 'katex.min.css'), resolve(targetDir, 'katex.min.css'));
cpSync(resolve(katexDist, 'katex.min.js'), resolve(targetDir, 'katex.min.js'));
cpSync(resolve(katexDist, 'fonts'), resolve(targetDir, 'fonts'), { recursive: true });

console.log(`已同步 KaTeX 本地离线资源到: ${targetDir}`);
