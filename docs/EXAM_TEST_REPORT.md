# 离线开卷考试公式辅助工具 · 项目进度与验收测试报告

**更新日期**：2026-11-29  
**运行时**：Windows x64 + Node.js `v26.13.1`（兼容 `>= 22.18.0` / `24 LTS`）+ `node:sqlite` FTS5 + TypeScript `7.0.2` + 本地 KaTeX `0.19.1`

## 1. 数据集与知识库建设进度
- **课程与国标数据源（`data/`）**：覆盖 [中国科学院大学课程讲义-激光器件及测试技术-外发.pdf](file:///d:/AI/Antigravity_Work/Class/laser_plug/data/%E4%B8%AD%E5%9B%BD%E7%A7%91%E5%AD%A6%E9%99%A2%E5%A4%A7%E5%AD%A6%E8%AF%BE%E7%A8%8B%E8%AE%B2%E4%B9%89-%E6%BF%80%E5%85%89%E5%99%A8%E4%BB%B6%E5%8F%8A%E6%B5%8B%E8%AF%95%E6%8A%80%E6%9C%AF-%E5%A4%96%E5%8F%91.pdf)、麻云凤激光护目镜课件，以及 `GB/T 15175`、`GB/T 16601.1~4`、`GB/T 27666`、`GB/T 32831`、`GB/T 41572`、`GB/T 7247.1/13`、`GJB 1487`、`GJB 7367`、`JJF 1059.1`、`JJG 249`、`JJF 2363` 等全套标准及三科基础物理。
- **标准化种子包（[laser_course_pack.v1.json](file:///d:/AI/Antigravity_Work/Class/laser_plug/content/seeds/laser_course_pack.v1.json)）**：
  - 总条目数：**128 条**（**80 条可计算公式** + **48 张附精确 PDF 页码与章节出处的只读知识卡**）；
  - 物理量与单位体系：**36 类物理量**、**64 项符号别名**、**106 项大小写敏感工程单位**（含角分 `′`、角秒 `″`、线功率密度 `W/m`~`kW/cm`、电容 `F`~`pF`）及 **9 项物理常量**。
- **真实期末卷测试集（`test/`）**：直接读取 [2025_2026(1).md](file:///d:/AI/Antigravity_Work/Class/laser_plug/test/2025_2026(1).md)（2025–2026 学年第一学期《激光器件及测试技术》期末真题）执行端到端检索与求解校验。

## 2. 自动化测试与类型检查实测结果
- **静态类型检查**：`npm.cmd run typecheck`（`tsc --noEmit`）退出码 `0`（零错误）。
- **全量自动化测试套件**：`npm.cmd test` 共 **14 套测试套件、46 项回归测试全部通过（46/46 PASS，0 失败）**。
- **整卷原题实测准确率**：[2025_2026(1).md](file:///d:/AI/Antigravity_Work/Class/laser_plug/test/2025_2026(1).md) 全部 20 道原题端到端检索与求解综合准确率 **100/100（100%）**。

| 验收测试模块 | 实测结果 | 关键指标 / 验证内容 |
| --- | --- | --- |
| `m0.test.ts` (7 tests) | PASS | 契约夹具、SQLite 断网重启持久化、FTS5 BM25 + 精确 `λ` 检索、`nm`/`km/h`/`mW`/`MW`/`sin(30°)`、零外部 URL、KaTeX 本地字体与 `/api/health` |
| `m1_storage.test.ts` (3 tests) | PASS | 128 条条目全量 AST 与完整示例回归、草稿隔离/发布原子切换/归档恢复、JSON 往返导出导入及冲突/损坏拒收 |
| `m2_m3_engine.test.ts` (3 tests) | PASS | 短词（`焦距`/`力`/`λ`）、否定识别、甲乙双物体防串绑、全角/半角防 4 倍误差；**1,000+ 条库 100 次查询 P95 远低于 500 ms 门槛** |
| `exam_2025_2026.test.ts` (4 tests) | PASS | 填空 1–5、选择 1–10、简答 1–3 与计算 1–2 端到端通过，HTTP 全量 API 冒烟通过 |
| `multi_step_chain.test.ts` (5 tests) | PASS | 2~3 步受限自动链式推导（脉冲能量+重频+直径→OD、焦平面法→M²/B/β 因子）与安全边界校核 |
| `advanced_5_problems.test.ts` (7 tests) | PASS | 矩形 30×10 麻点划痕 `D/4` 判定、双反射法测 $R/T$、高斯 $d_{86.5}$ 防 2 倍误差、应力双折射 `D0~D3` 分级、BPP/M²/亮度联合求解 |
| `generalization_suite.test.ts` (1 test) | PASS | 84 题泛化训练基准（6 大类题型）100% 通过 |
| `p1_p6_enhancements.test.ts` (5 tests) | PASS | Unicode 科学计数法、Stokes 消歧、角色隔离、统计/不确定度/M² 双曲线拟合、去卷积链式推导、离线简答模板与降级 |
| `full_db_formula_coverage.test.ts` (5 tests) | PASS | **128 条规模核验**、**79 条代数公式自然语言端到端 100% 命中（误差 ≤ 2%）**、`lidt` 线性回归精度、**48 张参考卡 Top-5 召回率 100%** |
| `calc_iteration_benchmark.test.ts` (1 test) | PASS | 60 题计算迭代基准整题与数值目标 100% 命中，缺条件安全守门 100% 拦截 |
| `calc_scale_v2_benchmark.test.ts` (2 tests) | PASS | V1(60) + V2(120) 合计 **180 题大规模计算基准总集 180/180 通过**，零高置信度越界强算 |
| `board_focus_benchmark.test.ts` (1 test) | PASS | 考前黑板 18 大核心重点 40 题概念 Top-1 召回与关联计算 100% 通过 |
| `core_five_topics.test.ts` (1 test) | PASS | **五大核心高频专题 50 题基准（光束质量 / 损伤阈值 / 护目镜等级 / 不确定度 / 激光安全分类，每专题 10 题）50/50 100% 通过** |
| `test/smoke.test.ts` (1 test) | PASS | 离线冷启动（`publishedCount === 128`）、KaTeX 资源、简答精确页码出处（`p26`）与 Markdown 1-on-1 损伤点数表自动拟合冒烟通过 |

## 3. 核心专项计算与真题验算亮点
1. **2025–2026 期末真题计算题**：
   - **选择题 6（He-Ne 衍射极限）**：$\lambda = 632.8\text{ nm}, D = 3.5\text{ mm} \Rightarrow \theta = 0.1808\text{ mrad}$。
   - **简答题 3（355 nm 连续激光护目镜）**：$d = 3\text{ mm}, P = 3\text{ W}, \text{MPE} = 10\text{ W/m}^2 \Rightarrow OD = 4.6278$（选用 $OD \ge 5$）。
   - **计算题 1（光束质量 $M^2$ 与亮度 $B$）**：半角 $\theta = 1.5\text{ mrad} \Rightarrow M^2 \approx 3.740$，$B \approx 9.006 \times 10^9\text{ W/(m}^2\cdot\text{sr)}$。
   - **计算题 2（1-on-1 线性最小二乘拟合）**：全点拟合 $H_{\text{th}} = 30.5520\text{ J/cm}^2$，剔除饱和端点上升段拟合 $H_{\text{th}} = 30.3841\text{ J/cm}^2$。
2. **新增课程工作表（`course_worksheets.ts`）与内联疵病校核**：
   - 支持直接粘贴 Markdown 损伤点数表，自动剔除 0%/100% 饱和锚点拟合零概率阈值，并同步对比 GB/T 16601.2 与 GJB 1487 方法 114 端点中值法差异。
   - 支持 EN 207 护目镜课件表 1 模式（D/I/R/M）判定、课堂重复脉冲 $N^{1/4}$ 修正、玻璃/塑料直径修正 $F(d)$ 及脉冲间隔 $T_i$ 校核。

## 4. 离线启动与打包方式
- 双击根目录 [start_offline.bat](file:///d:/AI/Antigravity_Work/Class/laser_plug/start_offline.bat)（macOS/Linux 执行 `bash start_offline.sh`），自动自检环境并打开 `http://127.0.0.1:43120`。
- 执行 `npm.cmd run pack:release` 可一键生成免 `node_modules` 的轻量便携分发包 `dist/laser-formula-engine-portable.zip`。
