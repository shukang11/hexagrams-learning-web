---
nav:
  title: 读者路径
---

# 读者路径

读者路径是知识节点（cluster 见 [knowledge-model](../knowledge-model/)）的**使用视图**。本页定义三条路径的上下文：入口、出口、站点渲染的衔接方式与打通边界。

## 行为契约

三条路径共享同一批 0-2 层知识节点（philosophy / symbol / space-time / text 簇）：

### 路径 A · 遇卦（核心读者任务）

```
起卦结果页(/result)
  → 一键跳对应单卦页(/gua/[slug])
  → 单卦页展示卦义 + 尾部"相关阅读"反向拉取依赖知识（卦德→五行、上下卦→八卦、动爻→爻变）
  → 顺着"相关阅读"进入知识地图自由游走
```

单卦页的"相关阅读"链接由知识关系模型**聚合派生**（见 [nodes-and-links](../knowledge-model/nodes-and-links.md)），不手写死链。

### 路径 B · 学（零基础主干）

```
哲学簇 → 符号建模簇 → 时空坐标簇 → 文本经典簇
```

按依赖序（见 [clusters](../knowledge-model/clusters.md)）自上而下，零基础跟着走不迷路。

### 路径 C · 查（速查）

```
速查表（symbol + space-time + philosophy 簇）→ 命中即走
```

速查数据见 [cheat-sheets](../knowledge-model/cheat-sheets.md)。

## 上下文与边界

- **打通边界**：起卦结果页 ↔ 单卦页 ↔ 地图 三点必须在第一批连通，否则路径 A 断裂。
- 单卦页正文依赖 64 卦详情数据；`packages/data` 中 56 卦仍为占位，首批页面先承载前一小批卦，其余待内容补全。
- 三条路径互不互斥：读者可从任一入口进入，通过图谱自由跳转，不锁死顺序。
- 应用系统（覆盖 3-5 层：起卦/梅花/六爻/奇门）与沉淀（实践/工具箱）属后续批次，本页不覆盖。

## 相关链接

- 知识关系数据模型 [knowledge-model](../knowledge-model/) — 簇 / 依赖 / 速查
- 产品总览 [overview](../overview/)
