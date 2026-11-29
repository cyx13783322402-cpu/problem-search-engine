/**
 * 全版本兼容的离线启动与自检引导脚本（ESM .mjs，支持 Node 22.18+ / 24 LTS / 26 LTS）。
 * 用于避免 Windows cmd.exe 批处理解析 UTF-8 中文与特殊字符时的错位/乱码问题。
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');

const TEST_FILES = [
  'qa/tests/m0.test.ts',
  'qa/tests/m1_storage.test.ts',
  'qa/tests/m2_m3_engine.test.ts',
  'qa/tests/exam_2025_2026.test.ts',
  'qa/tests/multi_step_chain.test.ts',
  'qa/tests/advanced_5_problems.test.ts',
  'qa/tests/generalization_suite.test.ts',
  'qa/tests/p1_p6_enhancements.test.ts',
  'qa/tests/full_db_formula_coverage.test.ts',
  'qa/tests/calc_iteration_benchmark.test.ts',
  'qa/tests/calc_scale_v2_benchmark.test.ts',
  'qa/tests/board_focus_benchmark.test.ts',
  'qa/tests/core_five_topics.test.ts',
  'test/smoke.test.ts',
];

function checkEnvironment() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 18)) {
    console.error('============================================================');
    console.error(`[错误] 当前 Node.js 版本为 v${process.versions.node}，版本过低！`);
    console.error('本工具需要 Node.js 22.18.0 或更高版本（推荐 24 LTS）以直接运行 .ts 与内置 node:sqlite。');
    console.error('请前往 https://nodejs.org/ 下载安装新版 Node.js 后重试，或直接双击 start_offline.bat 自动下载便携版。');
    console.error('============================================================');
    return false;
  }

  const requiredFiles = [
    'app/public/vendor/katex/katex.min.js',
    'app/public/vendor/katex/katex.min.css',
    'content/seeds/laser_course_pack.v1.json',
  ];
  for (const rel of requiredFiles) {
    if (!existsSync(resolve(ROOT_DIR, rel))) {
      console.error(`[错误] 缺少本地离线资源文件: ${rel}`);
      console.error('请确认压缩包已完整解压后再运行。');
      return false;
    }
  }

  return true;
}

const mode = process.argv[2] || 'start';

if (mode === 'probe') {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 18)) {
    process.exit(2);
  }
  try {
    await import('node:sqlite');
    console.log(process.versions.node);
    process.exit(0);
  } catch {
    process.exit(3);
  }
}

if (!checkEnvironment()) {
  process.exit(1);
}

if (mode === 'start') {
  console.log('============================================================');
  console.log('环境检查通过 (Node.js v' + process.versions.node + ')');
  console.log('正在启动开卷考试公式辅助工具（100% 本地离线 · 免 npm install）...');
  console.log('服务就绪后将自动打开默认浏览器。');
  console.log('============================================================');

  const res = spawnSync(process.execPath, ['app/src/server.ts', '--open'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  process.exit(res.status ?? 1);
} else if (mode === 'test') {
  console.log('============================================================');
  console.log('环境检查通过 (Node.js v' + process.versions.node + ')');
  console.log(`正在运行离线全量自检测试（全部 ${TEST_FILES.length} 套验收测试，无需联网/node_modules）...`);
  console.log('============================================================');

  const res = spawnSync(process.execPath, ['--test', ...TEST_FILES], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });

  console.log('');
  if (res.status === 0) {
    console.log(`[自检通过] 全部 ${TEST_FILES.length} 套测试套件（46 项回归）运行成功，可放心用于离线测试！`);
    process.exit(0);
  } else {
    console.error('[自检失败] 存在未通过的测试用例，请截图反馈上方日志。');
    process.exit(res.status ?? 1);
  }
} else {
  console.error(`[错误] 未知命令模式: ${mode}，仅支持 start 或 test`);
  process.exit(1);
}
