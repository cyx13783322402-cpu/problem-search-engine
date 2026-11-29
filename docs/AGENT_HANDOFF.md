# 项目里程碑进度与架构交接总览（M0 → M3 → 多步链式与 128 条课程库）

**更新日期**：2026-11-29  
**当前分支**：`feat/multi-step-chaining`

本文件追踪《激光器件及测试技术》离线开卷考试公式引擎的六个核心模块当前交付进度与维护规范。

## 1. 六大模块当前交付状态

| 模块任务单 | 目录归属 | 当前进度状态（2026-11-28） | 已交付核心能力摘要 |
| --- | --- | --- | --- |
| **A · 主控与契约** | `contracts/`, `docs/`, `scripts/` | **已完成（v1 稳定运行）** | `FormulaPack` v1 数据协议、`SolveResult`（含 `selectedExpression` 求解等式展示）、免安装跨平台引导脚本 `launcher.mjs` / `bootstrap_env.ps1` 与便携打包器 `package-release.ts`。 |
| **B · 存储与交换** | `storage/` | **已完成（M1 全量交付）** | 基于 `node:sqlite` 的完整持久化表结构、FTS5 + 精确符号双表索引、草稿隔离/原子发布/归档恢复事务、`validateAndImport` 冲突三策略与 SHA-256 完整性校验。 |
| **C · 题干与检索** | `retrieval/` | **已完成（M2–P6 深度增强）** | 规则题干解析器 `RuleBasedFormulaParser`（支持 Unicode 科学计数法、无单位连等、Markdown 点数表与数据序列、平行差/分辨力/波片/电容/线功率密度角色消歧）及双索引检索器 `DualIndexCandidateSearcher`。 |
| **D · 物理建模与计算** | `solver/` | **已完成（单步 + 3 步链式 + 课程工作表）** | 安全 AST 求值器、106 项工程单位换算、`GeneralFormulaSolver`、有界最多 3 步自动推导 `MultiStepChainSolver`、1-on-1 LIDT 拟合、表面疵病自动识别与 `evaluateScratchRating`、统计/M² 双曲线拟合、离线简答生成器及新增 `course_worksheets.ts`（EN 207 护目镜课件表 1、GB/T 16601.2 & GJB 1487 损伤点数表）。 |
| **E · 两端交互与平台** | `app/` | **已完成（Windows / macOS / Linux 离线 Web 工作台）** | 本地 `127.0.0.1` HTTP 服务（端口占用自动顺延 `43120~43130`）、三标签页离线工作台、本地 KaTeX `0.19.1` 渲染（60 个字体零外链）、实际求解等式展示与一键复制。 |
| **F · 内容与独立验收** | `content/`, `qa/`, `test/` | **已完成（128 条知识库 + 14 套回归）** | `laser_course_pack.v1.json` 共 **128 条**（**80 条可计算公式** + **48 张附精确 PDF 页码出处的只读知识卡**、36 类物理量、106 种单位、9 项常量）；配套 **14 套验收测试（46 项回归）** 100% 通过，含五大核心高频专题 50 题基准（`core_five_topics_bank.ts`）。 |

## 2. 本轮（`laser-course-study` 合并更新）关键增量
1. **知识库扩充至 128 条**：
   - 新增 6 条可计算公式：光学平行差（`formula-gjb-parallelism`）、角分辨力（`formula-gjb-resolution`）、波片光程差（`formula-gjb-waveplate-opd`）、积分球散射损耗（`formula-gjb-scattering-loss`）、脉冲氙灯电容储能（`formula-laser-capacitor-energy`）、激光线功率密度（`formula-laser-linear-power-density`）。
   - 重构与扩充至 48 张只读参考知识卡（新增表面检验原则、光谱反射监控、Stokes/邦加球、LIDT 诊断可比性、量热响应与损耗、近场光束质量、光束传输测量、电脉冲测量、高斯 BPP 基准、不确定度评定、脉冲能量功率定义等 11 张卡片），并全面核对补充讲义与国标 PDF 精确页码出处。
   - 新增 2 类物理量（`linear_power_density`、`capacitance`）与 11 项单位（角分 `′`、角秒 `″`、`W/m`、`W/cm`、`kW/cm`、`W/mm`、`F`、`mF`、`μF`、`nF`、`pF`）。
   - 物理口径修正：修正护目镜直径缩比折算方向为 $E_{\text{eq}} = E / (d / 1\text{ mm})^{1.1693}$（玻璃）与 $E / (d / 1\text{ mm})^{1.2233}$（塑料），扩充 CRDS 样品镜双衰荡时间（$\tau_0, \tau$）求解分支。
2. **课程专项工作表与题干内联评测**：
   - 新增 `solver/src/course_worksheets.ts`，支持 EN 207 护目镜课件表 1 分项核算与 GB/T 16601.2 / GJB 1487 方法 114 激光损伤点数表对比拟合。
   - 增强 `solver/src/scratch_evaluator.ts`（`autoEvaluateSurfaceDefects`），支持在主问答框直接用自然语言校核表面麻点/划痕与基底疵病。
   - 新增 `test/smoke.test.ts` 端到端冷启动、静态资源、简答页码出处与 Markdown 表格拟合冒烟测试。

## 3. 开发与维护约束
1. 所有模块保持 Node.js 22.18+ / 24 LTS / 26 原生 Type Stripping 兼容（不使用 `enum`、类型导入必须用 `import type`、相对导入保留 `.ts` 后缀）。
2. 修改课程条目后必须通过 `npm.cmd run build:pack` 重新生成 `content/seeds/laser_course_pack.v1.json`，并运行 `npm.cmd run typecheck` 与 `npm.cmd test`（14 套测试 / 46 项回归）全量断言验证。
3. 严禁引入任何外部 CDN、在线字体或外网请求，确保 `127.0.0.1` 100% 离线合规。
