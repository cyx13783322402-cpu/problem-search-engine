/**
 * 生成轻量级可分发便携压缩包（零 node_modules，免 npm install，内置环境自检与缺失自动下载）。
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DIST_DIR = resolve(ROOT_DIR, 'dist');
const BUNDLE_NAME = 'laser-formula-engine-portable';
const BUNDLE_DIR = resolve(DIST_DIR, BUNDLE_NAME);
const ZIP_PATH = resolve(DIST_DIR, `${BUNDLE_NAME}.zip`);

const REQUIRED_PATHS = [
  'content/seeds/laser_course_pack.v1.json',
  'app/public/vendor/katex/katex.min.js',
  'app/public/vendor/katex/katex.min.css',
  'scripts/bootstrap_env.ps1',
  'check_env.bat',
  '使用说明.md',
];

const COPY_DIRS = [
  'app',
  'contracts',
  'retrieval',
  'solver',
  'storage',
  'content/seeds',
  'qa',
  'test',
  'scripts',
];

const COPY_FILES = [
  'package.json',
  'tsconfig.json',
  'start_offline.bat',
  'start_offline.sh',
  'run_self_test.bat',
  'check_env.bat',
  '使用说明.md',
  'README.md',
  'TEST_GUIDE.md',
];

function collectDirectoryStats(dirPath: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = collectDirectoryStats(full);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(full).size;
    }
  }
  return { files, bytes };
}

function sha256File(filePath: string): string {
  const hash = createHash('sha256');
  hash.update(readFileSync(filePath));
  return hash.digest('hex');
}

function main(): void {
  for (const rel of REQUIRED_PATHS) {
    const abs = resolve(ROOT_DIR, rel);
    if (!existsSync(abs)) {
      throw new Error(`缺少打包必需文件：${rel}（请先运行 node scripts/build-course-pack.ts 或 node scripts/sync-vendor.ts）`);
    }
  }

  // 校验课程种子包条目总数
  const seedPackRaw = JSON.parse(
    readFileSync(resolve(ROOT_DIR, 'content/seeds/laser_course_pack.v1.json'), 'utf8'),
  ) as { formulas?: unknown[] };
  const formulaCount = Array.isArray(seedPackRaw.formulas) ? seedPackRaw.formulas.length : 0;
  if (formulaCount !== 128) {
    throw new Error(`课程种子包条目数异常：期望 128 条，实际 ${formulaCount} 条，请先重建课程包。`);
  }

  // 校验 Windows PowerShell 自检引导脚本必须含 UTF-8 BOM（兼容 Windows PowerShell 5.1）
  const ps1Bytes = readFileSync(resolve(ROOT_DIR, 'scripts/bootstrap_env.ps1'));
  if (ps1Bytes.length < 3 || ps1Bytes[0] !== 0xef || ps1Bytes[1] !== 0xbb || ps1Bytes[2] !== 0xbf) {
    throw new Error('scripts/bootstrap_env.ps1 必须以 UTF-8 with BOM 编码保存，否则 Windows PowerShell 5.1 会出现中文乱码！');
  }

  rmSync(BUNDLE_DIR, { recursive: true, force: true });
  rmSync(ZIP_PATH, { force: true });
  mkdirSync(BUNDLE_DIR, { recursive: true });

  for (const dirRel of COPY_DIRS) {
    const src = resolve(ROOT_DIR, dirRel);
    const dst = resolve(BUNDLE_DIR, dirRel);
    if (!existsSync(src)) {
      throw new Error(`缺少目录：${dirRel}`);
    }
    cpSync(src, dst, { recursive: true });
  }

  for (const fileRel of COPY_FILES) {
    const src = resolve(ROOT_DIR, fileRel);
    const dst = resolve(BUNDLE_DIR, fileRel);
    if (!existsSync(src)) {
      throw new Error(`缺少根目录文件：${fileRel}`);
    }
    if (fileRel.endsWith('.bat')) {
      const content = readFileSync(src, 'utf8');
      if (/[^\x00-\x7F]/.test(content)) {
        throw new Error(`批处理文件 ${fileRel} 含非 ASCII 字符，易导致 Windows cmd.exe 乱码！`);
      }
      const crlf = content.replace(/\r?\n/g, '\r\n');
      writeFileSync(dst, crlf, 'ascii');
    } else if (fileRel.endsWith('.sh')) {
      const content = readFileSync(src, 'utf8');
      const lf = content.replace(/\r\n/g, '\n');
      writeFileSync(dst, lf, 'utf8');
    } else {
      cpSync(src, dst);
    }
  }

  const dirStats = collectDirectoryStats(BUNDLE_DIR);
  const dirMb = (dirStats.bytes / (1024 * 1024)).toFixed(2);

  if (process.platform === 'win32') {
    const psCmd = `Compress-Archive -Path '${BUNDLE_DIR}\\*' -DestinationPath '${ZIP_PATH}' -Force`;
    const zipRun = spawnSync('powershell', ['-NoProfile', '-Command', psCmd], {
      encoding: 'utf8',
    });
    if (zipRun.status !== 0) {
      throw new Error(`创建 ZIP 压缩包失败: ${zipRun.stderr || zipRun.stdout}`);
    }
  } else {
    const zipRun = spawnSync('zip', ['-rq', ZIP_PATH, BUNDLE_NAME], {
      cwd: DIST_DIR,
      encoding: 'utf8',
    });
    if (zipRun.status !== 0) {
      throw new Error(`创建 ZIP 压缩包失败: ${zipRun.stderr || zipRun.stdout}`);
    }
  }

  const zipSizeMb = existsSync(ZIP_PATH)
    ? (statSync(ZIP_PATH).size / (1024 * 1024)).toFixed(2)
    : '未知';
  const zipSha256 = existsSync(ZIP_PATH) ? sha256File(ZIP_PATH) : '未知';

  console.log('============================================================');
  console.log('轻量便携分发包构建完成（零 node_modules · 内置环境自检与自动下载）');
  console.log(`- 课程知识库条目: ${formulaCount} 条`);
  console.log(`- 解压测试目录: ${BUNDLE_DIR}`);
  console.log(`  文件数量: ${dirStats.files} 个，未压缩体积: ${dirMb} MB`);
  console.log(`- 分发压缩包: ${ZIP_PATH}`);
  console.log(`  ZIP 体积: ${zipSizeMb} MB`);
  console.log(`  SHA-256: ${zipSha256}`);
  console.log('============================================================');
}

main();
