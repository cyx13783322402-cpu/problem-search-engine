# 离线开卷考试公式辅助工具 · 验收与真题测试报告

**日期**：2026-11-26  
**运行时**：Windows x64 + Node.js `v26.13.1` (`node:sqlite` FTS5) + TypeScript `7.0.2` + 本地 KaTeX `0.19.1`

## 1. 数据集与测试集对齐情况
- **课程数据集（`data/`）**：基于 [中国科学院大学课程讲义-激光器件及测试技术-外发.pdf](file:///d:/AI/Antigravity_Work/Class/laser_plug/data/%E4%B8%AD%E5%9B%BD%E7%A7%91%E5%AD%A6%E9%99%A2%E5%A4%A7%E5%AD%A6%E8%AF%BE%E7%A8%8B%E8%AE%B2%E4%B9%89-%E6%BF%80%E5%85%89%E5%99%A8%E4%BB%B6%E5%8F%8A%E6%B5%8B%E8%AF%95%E6%8A%80%E6%9C%AF-%E5%A4%96%E5%8F%91.pdf)（197 页）及基础光学/力学/直流电路，构建标准 JSON 公式包 [laser_course_pack.v1.json](file:///d:/AI/Antigravity_Work/Class/laser_plug/content/seeds/laser_course_pack.v1.json)，共包含 **41 条** 审校条目（含可计算公式与讲义“仅查阅”核心知识卡）、**62 项** 大小写敏感单位定义及 **5 项** 物理常量。
- **真实测试集（`test/`）**：直接读取 [2025_2026(1).md](file:///d:/AI/Antigravity_Work/Class/laser_plug/test/2025_2026(1).md)（2025–2026 学年第一学期《激光器件及测试技术》期末考试题）执行端到端检索与求解校验。

## 2. 自动化测试与类型检查实测结果
- **静态类型检查**：`npx.cmd tsc --noEmit` 退出码 `0`（零错误）。
- **自动化测试套件**：`node --test qa/tests/m0.test.ts qa/tests/m1_storage.test.ts qa/tests/m2_m3_engine.test.ts qa/tests/exam_2025_2026.test.ts` 共 **16/16 全部通过**（0 失败，0 跳过）。
- **整卷原题实测准确率**：直接将 [2025_2026(1).md](file:///d:/AI/Antigravity_Work/Class/laser_plug/test/2025_2026(1).md) 全部 20 道原题单次整题输入离线工具，**综合准确率 100/100（100%）**（填空 20/20、选择 20/20、简答 30/30、计算 30/30）。

| 验收测试模块 | 实测结果 | 关键指标 / 验证内容 |
| --- | --- | --- |
| `m0.test.ts` (7 tests) | PASS | 契约夹具、SQLite 断网重启持久化、FTS5 BM25 + 精确 `λ` 检索、`nm`/`km/h`/`mW`/`MW`/`sin(30°)`、零外部 URL、KaTeX 本地字体与 `/api/health` |
| `m1_storage.test.ts` (3 tests) | PASS | 41 条公式全量 AST 与完整示例回归、草稿隔离/发布原子切换/归档恢复、JSON 往返导出导入及冲突/损坏拒收 |
| `m2_m3_engine.test.ts` (2 tests) | PASS | 短词（`焦距`/`力`/`λ`）、纯描述（`每秒振动多少次`）、否定识别、甲乙双物体速度防串绑、库外干扰题拒答；**1,006 条库 100 次查询 P50 = 6.27 ms，P95 = 8.53 ms**（门槛 ≤ 500 ms） |
| `exam_2025_2026.test.ts` (4 tests) | PASS | 填空 1–5、选择 1–10、简答 1–3 与计算 1–2 端到端通过，HTTP 全量 API 冒烟通过 |

## 3. 2025–2026 期末真题计算题实测输出明细
1. **选择题 6（He-Ne 激光器衍射极限）**：$\lambda = 632.8\text{ nm}$，$D = 3.5\text{ mm} \Rightarrow \theta = \lambda/D = 1.808 \times 10^{-4}\text{ rad} = 0.1808\text{ mrad}$（对应选项 A：$1.8 \times 10^{-1}\text{ mrad}$）。
2. **简答题 3（355 nm 连续激光护目镜选型）**：$d = 3\text{ mm}$，$P = 3\text{ W}$，UVA 连续长期 $\text{MPE} = 10\text{ W/m}^2 \Rightarrow OD = 4.6278$，建议选用 **$OD \ge 5$** 护目镜。
3. **计算题 1（光束质量 $M^2$ 与亮度 $B$）**：$P = 50\text{ mW}$，$\lambda = 0.63\,\mu\text{m}$，$d_0 = 1\text{ mm}$，$\theta = 1.5\text{ mrad}$（半角）$\Rightarrow M^2 \approx 3.740$（精确值 `3.739991`），$B \approx 9.006 \times 10^9\text{ W/(m}^2\cdot\text{sr)}$（精确值 `9006327434.87`）。
4. **计算题 2（表 1 八组 1-on-1 数据线性最小二乘拟合）**：
   - 全数据点线性回归：$p = -1.299505 + 0.042534\,H$（$R^2 = 0.9072$），零损伤概率外推阈值 **$H_{\text{th}} = 30.5520\text{ J/cm}^2$**；
   - 剔除 0%/100% 饱和端点参考对比阈值：**$H_{\text{th}} = 30.3841\text{ J/cm}^2$**。

## 4. 离线启动方式
- 双击根目录 [start_offline.bat](file:///d:/AI/Antigravity_Work/Class/laser_plug/start_offline.bat)（或在终端执行 `node app/src/server.ts`），打开浏览器访问 `http://127.0.0.1:43120`。
- 本地运行数据持久化在 `runtime_data/formulas.sqlite`，静态前端仅加载 `app/public/vendor/katex/` 本地 CSS/JS 与 60 个本地字体文件，无任何外部网络请求。
