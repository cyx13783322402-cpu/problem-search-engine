# Problem Search Engine（习题查找引擎）

可 100% 本地离线运行的开卷考试习题与公式辅助引擎（私有仓库）。

> **分支说明**：
> - `main`：单步求解稳定主线；
> - `feat/multi-step-chaining`：多步自动链式推导引擎分支（支持最多 3 步受限自动串联推导中间物理量，保留严格量纲、角色与防环路校验）。

## 快速离线启动（Windows）

1. 双击根目录 `start_offline.bat`（或在终端执行 `node app/src/server.ts`）。
2. 浏览器访问 `http://127.0.0.1:43120`。
3. 断网状态下即可直接使用全部功能：本地 SQLite (`node:sqlite`) + FTS5 检索、KaTeX 本地字体公式排版、SI 单位与量纲校验求值，以及 1-on-1 激光损伤阈值线性最小二乘拟合器。

## 目录结构

| 目录 | 职责说明 |
| --- | --- |
| `contracts/` | 数据模型、核心接口契约与光学样题夹具 |
| `storage/` | SQLite + FTS5 存储、草稿/发布/归档事务及 JSON 导入导出 |
| `retrieval/` | 中文/LaTeX 题干解析与双索引评分排序 |
| `solver/` | SI 量纲换算、受限 AST 安全求值、通用求解器与 1-on-1 拟合器 |
| `app/` | 本地 `127.0.0.1` HTTP 服务与多标签离线工作台界面（含本地 KaTeX 资源） |
| `content/` | 课程种子公式包（`laser_course_pack.v1.json`） |
| `scripts/` | 种子库构建脚本与离线静态资源同步脚本 |
| `qa/` | 自动化回归测试与真题端到端测试套件 |
| `data/` | 课程参考讲义与国家标准数据集 |
| `test/` | 期末真题测试集 |
| `docs/` | 平台决策、Agent 交接说明与验收报告 |

## 常用开发与验收命令

```powershell
# 重新构建课程公式种子包（含 SHA-256 校验）
npm.cmd run build:pack

# 静态类型检查
npm.cmd run typecheck

# 运行全量自动化验收测试
npm.cmd test
```
