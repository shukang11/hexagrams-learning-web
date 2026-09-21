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

> ⚠️ **本表是写作落位建议，不是站点契约。** 站点的任何行为都不读物理目录：内容聚合扫描 `gua/` 全库、用 `kind` 决定渲染器，展示树的分组由 frontmatter 的 `tree`（缺省 `cluster`）决定（见 [学习路径](../learning-path/00-index.md)）。这张表的作用只剩"新文件放哪好找"。

| `gua/` 目录 | 对应 cluster | 已进管线 | 说明 |
|-------------|--------------|----------|------|
| `01_基础概念/` | `philosophy` + `symbol` + `space-time` + `text` | ❌ 数据管线 · ✅ 站点（`/wiki`） | **一个目录跨四个簇**，见下方拆分；目录本身不决定站点行为 |
| `02_八卦/` | `symbol` | ❌ 数据管线（仅画象字段）· ✅ 站点（`/wiki`） | 8 篇标注已上线；画象字段另进 `trigrams.generated.json` |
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
| `天干地支.md` | `space-time` | 14 | 给世界标定坐标（裁决见 [clusters](./clusters.md)） |
| `八卦方位与九宫.md` | `space-time` | 15 | 空间坐标结构 |
| `六十四卦与卦序.md` | `text` | 16 | 从符号进入文本经典的入口 |
| `起卦方法总览.md` | `application` | — | 应用系统簇，首批不建篇（定位见下） |
| `README.md` | — | — | 导航壳，非知识节点 |

> `order` 为**建议值**，用于聚合派生同簇阅读顺序；实际以文件 frontmatter 为准（见 [nodes-and-links](./nodes-and-links.md)）。

## 管线覆盖状态

`gua/` 共 98 篇 md，拆分为：

| 类别 | 篇数 | 进管线 |
|------|------|--------|
| 64 卦正文（`03_64卦/NN_卦名.md`） | 64 | ✅ |
| 其余实质内容篇 | 18 | ❌ 数据管线（其中 `01_基础概念/` 8 篇与 `02_八卦/` 8 篇已由站点 `/wiki` 渲染） |
| 导航壳（README / 模板 / 总览） | 16 | ❌ |

**当前盲区**：`04_应用系统/`、`05_实践记录/`、`06_工具箱/` 的文章仍未被任何页面消费。`01_基础概念/` 8 篇与 `02_八卦/` 8 篇已由 `/wiki` 左树 + 正文消费；两目录内的导航壳（`README.md`）与 `01_基础概念/起卦方法总览.md`（`application` 簇，见下）不建篇。

> 「进管线」指 `from-gua.ts` 的数据产物；站点渲染（`/wiki`）由 `apps/web` 的**构建期聚合**消费，两者独立——`01_基础概念/` 已上线站点但未进数据管线。上线门槛见 [学习路径](../learning-path/00-index.md)。

**由此产生的两个已知缺口**：

1. **非-64卦内容没有正文格式契约。** [data-pipeline](./data-pipeline.md) 的"正文小节 = 内容 schema"表（卦辞/爻辞/彖传/象传…）是 **64 卦专用**；基础概念/八卦类文章的正文小节尚未定义。该类文章当前只受 [content-standards](./content-standards.md) 的通用约束。
2. **`[[]]` gate 已实现，存量在基线中。** [content-standards](./content-standards.md) 规定 `gua/` 禁止 `[[]]`；现已由 `packages/data/scripts/gua-content.test.ts` 随 `bun test` 执行，存量 97 篇列入基线白名单（`packages/data/legacy-obsidian-baseline.json`），基线外内容含 `[[]]` 即失败。

## 新增内容落位判据

新增一篇时，按顺序判断：

1. **是知识节点还是导航壳？** 目录级 `README.md`、模板、总览图归后者，不写 frontmatter。
2. **依赖层级在哪？** 依 [clusters](./clusters.md) 的 `philosophy → symbol / space-time → text → application`，选对应 cluster。
3. **物理放哪？** 按上表就近放即可——**站点不读目录**，放错位置不影响任何行为，只影响维护手感。
4. **要不要进站点？** 看 `kind`：声明了 `slug` + `kind`、且该 `kind` 不由专用页面承载（当前仅 `hexagram` 除外），即生成 `/wiki/[slug]`。`03_64卦/` 另走 `from-gua.ts` 数据管线，与 `/wiki` 无关。

> **首批演进方向**：`01_基础概念/` 8 篇 + `02_八卦/` 8 篇共 16 篇已上线 `/wiki`，四阶主干齐备；剩下的是速查页（跨簇归入「可查」分组）。

## 相关链接

- 簇模型 [clusters](./clusters.md) — 簇是什么、依赖层级
- 节点与关系 [nodes-and-links](./nodes-and-links.md) — frontmatter 字段 schema
- 数据管线 [data-pipeline](./data-pipeline.md) — 解析契约与产物
- 内容规范 [content-standards](./content-standards.md) — 语法白名单与 gate
- 学习路径 [learning-path](../learning-path/) — 读者如何消费这些节点
