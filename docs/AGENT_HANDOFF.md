# Agent 分工与交接规范（M0 → M1）

本文件将项目规划第 5 节的六个任务单映射到当前 TypeScript + Node.js (`node:sqlite` FTS5) 仓库目录结构中。

| 任务单 | 目录归属 | 当前状态（M0） | 下一步（M1）核心交接物 |
| --- | --- | --- | --- |
| **A · 主控与契约** | `contracts/`, `docs/`, `scripts/` | **已完成** | 维护契约 v1 稳定性；审查跨模块变更；合并各任务单交接成果。 |
| **B · 存储与交换** | `storage/` | **M0 探针已就绪** | 扩展完整 Drift/SQLite 表结构、草稿/发布/归档事务、旧版迁移、`validateAndImport` 冲突预检与本地 JSON 包导入导出。 |
| **C · 题干与检索** | `retrieval/` | **占位（README 已就绪）** | M2 介入：接入 A 的 `QueryFacts` 与 FTS5/精确别名索引，实现 35/25/25/15 评分与证据门槛。 |
| **D · 物理建模与计算** | `solver/` | **M0 小样已就绪** | M1 交付编辑器表达式 AST 校验、固定方向试算与示例回归；M2 扩展题干槽位绑定、多路径缺项与条件状态机。 |
| **E · 两端交互与平台** | `app/` | **M0 离线桌面样机已就绪** | M1 交付 Windows 建库/编辑/预览/试算/发布/归档/导入导出界面与打包；保持 100% 离线零外链。 |
| **F · 内容与独立验收** | `content/`, `qa/` | **种子包与 M0 验收已就绪** | M1 交付 6 条自编公式及迁移样库；M2–M3 扩展三科共 30 条审校公式、30 道开发题与隔离的 60 道留出题集。 |

## 派工口令与交接要求
1. 所有新模块优先读取 `contracts/src/models.ts`、`contracts/src/interfaces.ts` 与 `contracts/src/fixtures/optics_samples.ts`。
2. 禁止破坏 `node --test` 与 `tsc --noEmit` 兼容的 Node 26 Type Stripping 语法约束（不使用 `enum`、类型导入必须用 `import type`、相对导入保留 `.ts` 后缀）。
3. 任何未在 Windows 实测通过的端能力（如后续 Android/iOS 打包）必须标明“待验”。
