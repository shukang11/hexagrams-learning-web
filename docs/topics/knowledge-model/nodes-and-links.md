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
dependsOn:                 # 可选数组，理解本篇所需的前置知识（相对路径或 slug）
  - philosophical/yinyang
relatedTo:                 # 可选数组，可引申/继续学习的文档
  - 03_64卦/01_乾
order: 1                   # 可选，同簇内阅读顺序（聚合派生依赖/速查时用）
```

字段规则：
- `kind` 必填，值必须是下方枚举之一；决定本篇的**推荐小节集与字段集**。
- `cluster` 必填，值必须是 [clusters](./clusters.md) 的枚举之一。
- `dependsOn` / `relatedTo` 值为数组，元素指向仓库内其它知识文件的相对路径。
- 关系值为"前置→可引申"两种（首批 2-3 种内）；发现不足再细分 schema。

### `kind` 与 `cluster` 的分工

两者维度不同，须共存：

| 字段 | 回答 | 服务对象 | 例子 |
|------|------|----------|------|
| `cluster` | 这篇属于**哪个知识层** | 读者导航、学习路径聚合 | `symbol` |
| `kind` | 这篇**长什么形状** | 解析、渲染、校验 | `trigram` |

多数情况二者对应但不总一致：`01_基础概念/先天与后天八卦.md` 是 `cluster: symbol`，但结构上是 `concept` 而非 `trigram`。

### `kind` 枚举（首批）

每类登记两个东西：**专有字段集**（机器读）与**推荐小节集**（人与渲染器读）。二者均定义在类型定义处，**不写在每篇 frontmatter 里**（避免约束在多篇中重复维护）。

| kind | 专有字段（例） | 推荐小节（例） | 现有篇目 |
|------|----------------|----------------|----------|
| `concept` | — | 核心定义 / 应用要点 / 常见误区 / 简短示例 | `01_基础概念/` 多数 |
| `trigram` | `nature` / `wuxing` / `direction` / `family` / `yaoxing` | 卦象信息 / 核心象义 / 类象扩展 / 应用提示 | `02_八卦/` 8 篇 |
| `hexagram` | `id` / `upperTrigram` / `lowerTrigram` / `guaci` / `yaoci` | 卦辞 / 爻辞 / 彖传 / 象传 / 卦义要点 / 象义扩展 | `03_64卦/` 64 篇 |
| `method` | — | 方法概览 / 流程 / 选用建议 / 常见误区 | `04_应用系统/` |

> 小节集为**推荐**：同类文章中可自由增加小节（如 `concept` 篇可自行加"为什么先学这个"）。「不统一小节名」的取舍见 [content-standards](./content-standards.md)。

> `kind` 枚举变化：与 `cluster` 同样为低频迁移，新增类型需同时登记字段集与推荐小节集，并同步解析/渲染侧。

## 依赖派生（只读视图，不手工维护）

依赖图、单卦页"相关阅读"尾部、速查表的分组，均由工具遍历各文件 frontmatter **聚合生成**。因此站点不用手写每卦的关联链接——改 frontmatter 一处，派生视图自动同步。

## 失败与边界

- `cluster` 或 `kind` 缺失/非法：校验失败（gate），不允许进入发布。
- `dependsOn` 指向不存在的文件：聚合工具忽略并告警，不阻断浏览。
- 关系为 DAG（不可循环）：`dependsOn` 不得成环；工具可校验并报错。
- 首批只 2 种关系（dependsOn / relatedTo）；将来若需"前提/并列/簇属/引申"细分，做一次 schema 迁移。
- frontmatter 解析仅支持标量与行内数组，**不支持嵌套**；写嵌套结构将报错（见 [data-pipeline](./data-pipeline.md)）。

- 依赖派生（只读视图，不手工维护）：见正文前面；frontmatter 即**解析 schema**，`from-gua`（见 [data-pipeline](./data-pipeline.md)）据此抽取字段 / 聚合派生。

## 相关链接

- 数据管线 [data-pipeline](./data-pipeline.md) — frontmatter 如何解析为运行时数据
- 簇枚举 [clusters](./clusters.md)
- 速查表模型 [cheat-sheets](./cheat-sheets.md)
- 内容语法规范 [content-standards](./content-standards.md)
