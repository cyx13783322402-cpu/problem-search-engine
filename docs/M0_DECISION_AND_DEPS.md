# M0 平台定案、依赖锁定与合规清单

**日期**：2026-11-26  
**里程碑**：M0（技术与平台定案）

## 1. 环境实测与平台决策
1. **本机工具链实测事实**：
   - 未安装 Flutter / Dart SDK 与 Visual Studio C++ 构建工具链（无法在无配置下编译 Flutter Windows 桌面端）。
   - 已就绪 **Node.js `v26.13.1`** 与 **npm `11.20.0`**，且内置 `node:sqlite` 原生支持 **SQLite FTS5 + BM25**（零 C++ 编译依赖）。
2. **平台定案（经用户确认）**：
   - 本期优先交付 **Windows x64 离线版与共享核心引擎**，暂缓 iPhone / Android 真机打包。
   - 技术栈调整为 **TypeScript + Node.js (`node:sqlite` FTS5) + 本地离线 Web UI (KaTeX 本地字体)**。
   - 保持与原规划一致的六大模块目录划分（`contracts/`、`storage/`、`retrieval/`、`solver/`、`app/`、`content/`、`qa/`）以及 **JSON 公式包 v1 协议**，确保后续向 Electron 离线壳或移动端跨端演进时数据与领域规则无缝复用。

## 2. 锁定依赖与许可证清单

| 包 / 运行时组件 | 锁定版本 | 许可证 | 用途与说明 |
| --- | --- | --- | --- |
| **Node.js (`node:sqlite`, `node:http`, `node:test`)** | `v26.13.1` | MIT（内置 SQLite 为公有领域） | 原生执行 `.ts`、本地 SQLite + FTS5 存储与检索、本地 `127.0.0.1` HTTP 服务与自动化测试 |
| **`katex`** | `0.19.1` | MIT | 离线 TeX 公式排版渲染（已同步 CSS/JS 及全套本地字体至 `app/public/vendor/katex/`） |
| **`typescript`**（dev） | `7.0.2` | Apache-2.0 | 静态类型检查（`tsc --noEmit`） |
| **`@types/node`**（dev） | `26.6.11` | MIT | Node.js 内置模块 TypeScript 类型声明 |
| **`undici-types`**（间接 dev） | `8.9.0` | MIT | `@types/node` 传递依赖 |
| **`commander`**（间接） | `^15.0.0` | MIT | `katex` CLI 传递依赖（不打入浏览器运行时资产） |

### 上游参考项目授权记录
- **Omega Phi**（设计参考，未拷贝源码与数据）：代码 GPLv3，公式数据库 ODbL；本项目所有中文条目、例题、词典与求值器均自编实现。
- **SQLite FTS5**（[sqlite.org/copyright.html](https://sqlite.org/copyright.html)）：公有领域。
- **KaTeX**（MIT）：本地分发 `katex.min.css`、`katex.min.js` 及 `app/public/vendor/katex/fonts/` 下全部 60 个字体文件（`.woff2` / `.woff` / `.ttf`，含 `KaTeX_AMS`、`KaTeX_Caligraphic`、`KaTeX_Fraktur`、`KaTeX_Main`、`KaTeX_Math`、`KaTeX_SansSerif`、`KaTeX_Script`、`KaTeX_Size1~4`、`KaTeX_Typewriter`）。

## 3. 离线合规与 M0 退出检查
- **零外部网络请求**：本地界面只加载 `127.0.0.1` 同源静态资源，严禁引用任何 CDN、在线字体、遥测或更新检查。
- **本地数据存储**：SQLite 数据库及导出的公式包存放在本地工程/应用私有数据目录，排除云同步目录。
- **M0 退出条件**：Windows 本地离线服务冷启、SQLite 持久化与 FTS5/精确符号检索、KaTeX 公式渲染、单位换算（含 `500.0 nm → 5e-7 m`、`mW/MW`、`72 km/h → 20 m/s`、`sin(30°) → 0.5`）及光学三题状态机全量测试通过。
