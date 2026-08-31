---
nav:
  title: 读者路径（实现）
---

# 读者路径与站点打通

本 topic 描述**读者路径的实现契约与上下文**：站点如何把起卦结果页、单卦页、知识地图三点连通，供读者沿"查 / 学 / 遇卦"三种路径消费知识节点。产品口径的出发点与用户故事见 [overview](../overview/)。

## 范围

解决：读者路径的页面衔接与渲染入口、起卦结果 ↔ 单卦页 ↔ 地图的打通契约、路径与知识节点的绑定方式。
不解决：产品定位与用户叙事（见 [overview](../overview/)）；知识节点的底层建模——簇、依赖、速查表、内容规范（见 [knowledge-model](../knowledge-model/)）；应用系统与沉淀的实现（后续批次）。

## 行为契约

- **读者路径是知识节点的"使用视图"**：路径共享同一批知识节点（cluster 归属见 [knowledge-model](../knowledge-model/)），不各自维护一套内容。
- 三条路径（查 / 学 / 遇卦）的读者旅程、入口与衔接见 [reader-paths](./reader-paths.md)。
- 路径 A（遇卦）依赖 `knowledge-model` 聚合派生"相关阅读"链接，不手写死链。

## 失败与边界

- 起卦结果 ↔ 单卦页 ↔ 地图三点必须在第一批连通，否则"遇卦倒推路径"断裂（见 [reader-paths](./reader-paths.md)）。
- 首批只覆盖"查 / 学 / 遇卦"；应用系统（起卦/梅花/六爻/奇门）与沉淀（实践/工具箱）明确放后续批次（见 [roadmap](../overview/roadmap.md)）。
- 读者路径是"默认主线 + 自由跳转"，不因有推荐路径而锁死自由游走。

## 相关链接

- 读者路径 [reader-paths](./reader-paths.md)
- 知识关系数据模型 [knowledge-model](../knowledge-model/) — 簇 / 依赖 / 速查 / 内容规范（本 topic 不复述）
- 产品总览 [overview](../overview/) — 出发点与用户故事
- `gua/` — 知识内容真源
