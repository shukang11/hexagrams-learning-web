---
nav:
  title: 内容地图
---

# 内容地图：目录 ↔ 簇映射与管线覆盖

本页是**内容侧的施工图**：回答"新增一篇内容该放哪、归哪个簇、会不会被站点消费"。

它是 [clusters](./clusters.md)（簇是什么）与 [data-pipeline](./data-pipeline.md)（管线怎么跑）之间的**对照表**——把"物理目录"与"语义簇"这两个不同维度的东西显式对齐，避免每写一篇都要重新推断。

## 范围

解决：`gua/` 物理目录与 cluster 语义簇的对应关系、各目录的管线覆盖状态、新增内容的落位判据。
不解决：簇的语义与依赖层级（见 [clusters](./clusters.md)）；frontmatter 字段 schema（见 [nodes-and-links](./nodes-and-links.md)）；管线解析与产物契约（见 [data-pipeline](./data-pipeline.md)）。

## 目录 ↔ 簇映射

`gua/` 按**主题**分目录，`cluster` 按**依赖层级**分簇，两者维度不同，**不是一一对应**。对应关系如下：

| `gua/` 目录 | 对应 cluster | 已进管线 | 说明 |
|-------------|--------------|----------|------|
| `01_基础概念/` | `philosophy` + `symbol` + `space-time` | ❌ 未进 | **一个目录跨三个簇**，见下方拆分 |
| `02_八卦/` | `symbol` | ⚠️ 部分 | 仅"画象字段"进管线（`trigrams.generated.json`），**文章本体未上线** |
| `03_64卦/` | `text` | ✅ 已进 | 唯一完整进管线的目录，产出 detail / summary / 单卦按需文件 |
| `04_应用系统/` | `application` | ❌ 未进 | 首批明确不做，内容本身也不全 |
| `05_实践记录/` | `practice` | ❌ 未进 | 空壳（仅 README），首批不做 |
| `06_工具箱/` | `practice` | ❌ 未进 | 空壳（仅 README），首批不做 |
| `gua/` 根 | — | ❌ 未进 | 导航壳（`README.md`、`🗺️ 八卦总览.md`），非知识节点 |

### `01_基础概念/` 的簇拆分

该目录是**唯一跨多簇**的目录，落位时须逐篇判断，不能按目录一刀切：

| 文件 | cluster | order | 判据 |
|------|---------|-------|------|
| `阴阳.md` | `philosophy` | 1 | 最根本的对立统一模型，无前置 |
| `五行.md` | `philosophy` | 2 | 结构与关系模型，依赖阴阳 |
| `河图与洛书.md` | `philosophy` | 3 | 数与象的底层模型（簇归属裁决见 [clusters](./clusters.md)） |
| `先天与后天八卦.md` | `symbol` | 4 | 符号体系的本体/应用两面 |
| `八卦爻与爻变.md` | `symbol` | 5 | 爻 → 卦的生成与变化规则 |
| `天干地支.md` | `space-time` | 6 | 给世界标定坐标（裁决见 [clusters](./clusters.md)） |
| `八卦方位与九宫.md` | `space-time` | 7 | 空间坐标结构 |
| `六十四卦与卦序.md` | `text` | 8 | 从符号进入文本经典的入口 |
| `起卦方法总览.md` | `application` | — | 应用系统簇，首批不建篇（定位见下） |
| `README.md` | — | — | 导航壳，非知识节点 |

> `order` 为**建议值**，用于聚合派生同簇阅读顺序；实际以文件 frontmatter 为准（见 [nodes-and-links](./nodes-and-links.md)）。

## 管线覆盖状态

`gua/` 共 98 篇 md，拆分为：

| 类别 | 篇数 | 进管线 |
|------|------|--------|
| 64 卦正文（`03_64卦/NN_卦名.md`） | 64 | ✅ |
| 其余实质内容篇 | 18 | ❌（八卦 8 篇仅画象字段进） |
| 导航壳（README / 模板 / 总览） | 16 | ❌ |

**当前管线盲区**：`01_基础概念/` 与 `02_八卦/` 的文章本体**未被任何页面消费**，属于 roadmap 的"内容全量上线"里程碑（见 [overview/roadmap](../overview/roadmap.md)）。

**由此产生的两个已知缺口**：

1. **非-64卦内容没有正文格式契约。** [data-pipeline](./data-pipeline.md) 的"正文小节 = 内容 schema"表（卦辞/爻辞/彖传/象传…）是 **64 卦专用**；基础概念/八卦类文章的正文小节尚未定义。该类文章当前只受 [content-standards](./content-standards.md) 的通用约束。
2. **`[[]]` gate 已实现，存量在基线中。** [content-standards](./content-standards.md) 规定 `gua/` 禁止 `[[]]`；现已由 `packages/data/scripts/gua-content.test.ts` 随 `bun test` 执行，存量 97 篇列入基线白名单（`packages/data/legacy-obsidian-baseline.json`），基线外内容含 `[[]]` 即失败。

## 新增内容落位判据

新增一篇时，按顺序判断：

1. **是知识节点还是导航壳？** 目录级 `README.md`、模板、总览图归后者，不写 frontmatter。
2. **依赖层级在哪？** 依 [clusters](./clusters.md) 的 `philosophy → symbol / space-time → text → application`，选对应 cluster。
3. **物理放哪？** 原则上入上表对应目录；`01_基础概念/` 内按上表细分的簇落位。
4. **要不要进管线？** 只有 `03_64卦/` 当前会被 `from-gua.ts` 消费；其余目录的文章需先接入管线（补解析 + 建页面）才能上线，见 [data-pipeline](./data-pipeline.md)。

> **首批演进方向**：`01_基础概念/` 与 `02_八卦/` 的文章上线是学习路径读者路径 B（零基础主干）的前置。

## 相关链接

- 簇模型 [clusters](./clusters.md) — 簇是什么、依赖层级
- 节点与关系 [nodes-and-links](./nodes-and-links.md) — frontmatter 字段 schema
- 数据管线 [data-pipeline](./data-pipeline.md) — 解析契约与产物
- 内容规范 [content-standards](./content-standards.md) — 语法白名单与 gate
- 学习路径 [learning-path](../learning-path/) — 读者如何消费这些节点
