---
nav:
  title: 知识节点与关系
---

# 知识节点与关系

## 范围

定义知识内容的 frontmatter 数据契约：一个"知识节点"由哪些字段构成，依赖与关联如何表达。这是知识关系数据模型的**核心 schema**，供 `gua/` 各内容文件落地、也供工具读取据此聚合派生视图。

解决：frontmatter 字段清单、字段类型与枚举、必填/可选、依赖派生规则。
不解决：簇有哪些（见 [clusters](./clusters.md)）；速查表结构（见 [cheat-sheets](./cheat-sheets.md)）；语法白名单（见 [content-standards](./content-standards.md)）。

## 行为契约

每个知识内容文件（`gua/**/*.md`）frontmatter 声明如下字段：

```yaml
kind: concept              # 必填，文章结构类型（枚举见下）
cluster: symbol            # 必填，知识簇（枚举见 clusters.md）
tree: [symbol, reference]  # 可选，展示树的分组键（可多个）；缺省回落到 cluster
dependsOn:                 # 可选数组，理解本篇所需的前置知识（相对路径或 slug）
  - philosophical/yinyang
relatedTo:                 # 可选数组，可引申/继续学习的文档
  - 01_周易本体/六十四卦/01_乾
order: 1                   # 可选，全局阅读顺序（组内排序与上下篇都用它）
```

字段规则：
- `kind` 必填，值必须是下方枚举之一；决定本篇的**推荐小节集与字段集**。
- `cluster` 必填，值必须是 [clusters](./clusters.md) 的枚举之一。
- `tree` 可选，值为分组键：标量（`tree: reference`）或行内数组（`tree: [symbol, reference]`）；缺省回落到 `[cluster]`。它只决定**展示树里出现在哪些组**，可多个——同一篇可以既在主干组、又在跨簇分组（如「可查」）。
- `dependsOn` / `relatedTo` 值为数组，元素指向仓库内其它知识文件的相对路径。
- `order` 为**全局**阅读顺序：组内排序与知识页的上下篇都取它；不提供每组独立序号。
- 关系值为"前置→可引申"两种（首批 2-3 种内）；发现不足再细分 schema。

### `cluster` / `kind` / `tree` 的分工

三者维度不同，须共存：

| 字段 | 回答 | 服务对象 | 例子 |
|------|------|----------|------|
| `cluster` | 这篇属于**哪个知识层** | 知识导航、上下篇 | `symbol` |
| `kind` | 这篇**长什么形状** | 解析、渲染、校验 | `trigram` |
| `tree` | 这篇**在展示树里站在哪几组** | 左树分组 | `[symbol, reference]` |

多数情况 `tree` 与 `cluster` 一致，所以**不必写**；只有跨组时（如一篇哲学层的速查表既属于主干又属于「可查」）才显式声明。

`cluster` 与 `kind` 也不总一致：`01_周易本体/理论与经传/先天与后天八卦.md` 是 `cluster: symbol`，但结构上是 `concept` 而非 `trigram`。

### `kind` 枚举（首批）

每类登记两个东西：**专有字段集**（机器读）与**推荐小节集**（人与渲染器读）。二者均定义在类型定义处，**不写在每篇 frontmatter 里**（避免约束在多篇中重复维护）。

| kind | 专有字段（例） | 推荐小节（例） | 现有篇目 |
|------|----------------|----------------|----------|
| `concept` | — | 核心定义 / 应用要点 / 常见误区 / 简短示例 | `01_周易本体/理论与经传/`、`02_象数底座/` 多数 |
| `trigram` | `nature` / `wuxing` / `direction` / `family` / `yaoxing` | 卦象信息 / 核心象义 / 类象扩展 / 应用提示 | `01_周易本体/八卦/` 8 篇 |
| `hexagram` | `id` / `upperTrigram` / `lowerTrigram` / `guaci` / `yaoci` | 卦辞 / 爻辞 / 彖传 / 象传 / 卦义要点 / 象义扩展 | `01_周易本体/六十四卦/` 64 篇 |
| `method` | — | 方法概览 / 流程 / 选用建议 / 常见误区 | `03_推演系统/` |

> 小节集为**推荐**：同类文章中可自由增加小节（如 `concept` 篇可自行加"为什么先学这个"）。「不统一小节名」的取舍见 [content-standards](./content-standards.md)。

> `kind` 枚举变化：与 `cluster` 同样为低频迁移，新增类型需同时登记字段集与推荐小节集，并同步解析/渲染侧。

## 依赖派生（只读视图，不手工维护）

依赖图、单卦页"相关阅读"尾部、速查表的分组，均由工具遍历各文件 frontmatter **聚合生成**。因此站点不用手写每卦的关联链接——改 frontmatter 一处，派生视图自动同步。

## 失败与边界

- **取值校验的现状**：`cluster` 枚举在数据管线（`from-gua.ts`）对 `01_周易本体/六十四卦/` 校验；`/wiki` 知识篇目侧的 `cluster` 枚举**尚未校验**（现状：未知 `cluster` 会在展示树上无位置，由知识库目录声明的 gate 报错）。`tree` 的键由同一 gate 校验。
- `tree` 的键命中不了分组表（拼错或组已改名）：gate 报错，不静默漏掉整篇。
- 没有任何展示位置的线上篇目：gate 报错，要求给出决策（见 [学习路径](../learning-path/00-index.md)）。
- `dependsOn` 指向不存在的文件：聚合工具忽略并告警，不阻断浏览。
- 关系为 DAG（不可循环）：`dependsOn` 不得成环；工具可校验并报错。
- 首批只 2 种关系（dependsOn / relatedTo）；将来若需"前提/并列/簇属/引申"细分，做一次 schema 迁移。
- frontmatter 解析仅支持标量与行内数组，**不支持嵌套**；写嵌套结构将报错（见 [data-pipeline](./data-pipeline.md)）。即：`tree` 可多值，但**不能**写成 `tree: { group: order }` 这类带权重的对象。

- 依赖派生（只读视图，不手工维护）：见正文前面；frontmatter 即**解析 schema**，`from-gua`（见 [data-pipeline](./data-pipeline.md)）据此抽取字段 / 聚合派生。

## 相关链接

- 数据管线 [data-pipeline](./data-pipeline.md) — frontmatter 如何解析为运行时数据
- 簇枚举 [clusters](./clusters.md)
- 速查表模型 [cheat-sheets](./cheat-sheets.md)
- 内容语法规范 [content-standards](./content-standards.md)
