# 课程公式内容与种子数据包（content/）

本目录归属 **任务单 F（内容与独立验收）**，存放标准化 `FormulaPack` v1 种子数据。

## 目录结构
- `seeds/optics_m0_pack.v1.json`：M0 阶段光学基础最小验收种子包（含 BIPM 光速常量 `c`、基础单位映射与两条光学频率公式）。
- `seeds/laser_course_pack.v1.json`：完整课程与国标生产种子包（由 `scripts/build-course-pack.ts` 与 `scripts/course_pack_v128_updates.ts` 生成），共包含 **128 条审校条目**（**80 条可计算公式** + **48 张附精确资料页码出处的只读知识卡**）、**36 类物理量**、**64 项别名**、**106 项工程单位**与 **9 项物理常量**。
