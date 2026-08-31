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
cluster: symbol            # 必填，枚举见 clusters.md
dependsOn:                 # 可选数组，理解本篇所需的前置知识（相对路径或 slug）
  - philosophical/yinyang
relatedTo:                 # 可选数组，可引申/继续学习的文档
  - 03_64卦/01_乾
order: 1                   # 可选，同簇内阅读顺序（聚合派生依赖/速查时用）
```

字段规则：
- `cluster` 必填，值必须是 [clusters](./clusters.md) 的枚举之一。
- `dependsOn` / `relatedTo` 值为数组，元素指向仓库内其它知识文件的相对路径。
- 关系值为"前置→可引申"两种（首批 2-3 种内）；发现不足再细分 schema。

## 依赖派生（只读视图，不手工维护）

依赖图、单卦页"相关阅读"尾部、速查表的分组，均由工具遍历各文件 frontmatter **聚合生成**。因此站点不用手写每卦的关联链接——改 frontmatter 一处，派生视图自动同步。

## 失败与边界

- `cluster` 缺失或非法：校验失败（gate），不允许进入发布。
- `dependsOn` 指向不存在的文件：聚合工具忽略并告警，不阻断浏览。
- 关系为 DAG（不可循环）：`dependsOn` 不得成环；工具可校验并报错。
- 首批只 2 种关系（dependsOn / relatedTo）；将来若需"前提/并列/簇属/引申"细分，做一次 schema 迁移。

- 依赖派生（只读视图，不手工维护）：见正文前面；frontmatter 即**解析 schema**，`from-gua`（见 [data-pipeline](./data-pipeline.md)）据此抽取字段 / 聚合派生。

## 相关链接

- 数据管线 [data-pipeline](./data-pipeline.md) — frontmatter 如何解析为运行时数据
- 簇枚举 [clusters](./clusters.md)
- 速查表模型 [cheat-sheets](./cheat-sheets.md)
- 内容语法规范 [content-standards](./content-standards.md)
