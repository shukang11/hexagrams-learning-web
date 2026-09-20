---
nav:
  title: 知识关系数据模型
---

# 知识关系数据模型

## 范围

定义"知识关系"这类数据的正式契约：知识内容（`gua/` 下的 Markdown）如何通过 frontmatter 表达簇归属、依赖与关联；速查表如何用结构化模型承载；内容正规化的语法约束。本 topic 服务 **knowledge-model**（知识关系的"建模"），与 [learning-path](../learning-path/)（读者如何使用这些知识）互补。

解决：知识节点长什么样、簇有哪些、依赖/关联字段的 schema、速查表数据结构、内容语法白名单与 gate。
不解决：卦象基础数据（64 卦的 id/slug/卦辞）；读者如何按路径学习（见 [学习路径](../learning-path/)）。

## 行为契约

- 知识内容以 `gua/` 下 Markdown 文件为唯一真源；**知识关系由各文件 frontmatter 承载**，不另建独立图谱文件。
- 模型分文件组织（本 topic 下各 `0N-*.md`），相互用相对链接引用，不复述。
- 关系与速查均为**从 frontmatter 聚合派生**的视图，可由工具生成（依赖图、速查表、单卦页"相关阅读"），非手工维护。

## 失败与边界

- frontmatter 字段缺失或非法：校验失败（见 content-standards gate），内容不允许带 `[[]]`。
- 簇枚举变化：迁移时为存量内容批量改 `cluster` 字段（模型保持最小，降低迁移成本）。
- 关系粒度过粗/过细：首批 2-3 种关系，发现不足再细分 schema，属预期内演进。

## 相关链接

- [学习路径](../learning-path/) — 读者如何使用本模型的知识
- 簇模型 [clusters](./clusters.md) · 节点与关系 [nodes-and-links](./nodes-and-links.md) · 速查表 [cheat-sheets](./cheat-sheets.md) · 单卦教学维度 [hexagram-dimensions](./hexagram-dimensions.md) · 内容规范 [content-standards](./content-standards.md)
- 内容地图 [content-map](./content-map.md) — 目录 ↔ 簇映射与管线覆盖（新增内容落位判据）
- `gua/` — 知识内容真源
