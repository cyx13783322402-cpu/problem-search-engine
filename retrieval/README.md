# 题干解析与候选检索模块（retrieval/）

本目录归属 **任务单 C（题干与检索）**，当前为 M0 交接占位说明，将在 M2 阶段展开完整实现。

## 契约入口
- 实现 `contracts/src/interfaces.ts` 中的 `FormulaParser.parse` 与 `CandidateSearcher.search`。
- 早期开发可直接使用 `contracts/src/in_memory_repo.ts` 提供的 `InMemoryFormulaRepository` 及 `contracts/src/fixtures/optics_samples.ts` 固定样题。
- 待 `storage/` 在 M1 完成持久化查询接口后接入真实 SQLite FTS5 与精确别名索引。
