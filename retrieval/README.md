# 题干解析与候选检索模块（retrieval/）

本目录归属 **任务单 C（题干与检索）**，实现 `contracts/src/interfaces.ts` 中的 `FormulaParser` 与 `CandidateSearcher` 契约。

## 核心源码
- `src/parser.ts`（`RuleBasedFormulaParser`）：离线规则解析器，负责从中文/符号混合题干及 Markdown 表格中提取物理量数值、单位标准化、角色提示（`roleHint`，严格区分全角/半角、高斯 $d_{86.5}$/平顶口径、应力/力、激光雷达距离/反射率、平行差/角分辨力等）、否定条件与多组数据序列（`DataSeries`）。
- `src/searcher.ts`（`DualIndexCandidateSearcher`）：融合 SQLite FTS5 BM25 全文检索、精确符号别名匹配、目标物理量/已知量槽位覆盖度与考前黑板重点权重的双索引评分与证据守门引擎。
