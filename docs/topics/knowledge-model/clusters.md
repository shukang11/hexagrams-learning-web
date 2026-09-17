---
nav:
  title: 知识簇模型
---

# 知识簇模型

## 范围

定义知识内容被划分为哪些"簇"（cluster）、簇之间的层级关系，以及如何把一个知识点归类到簇。簇是"为了服务读者"而设的分组（而非纯学科分类），优先考量读者会用在哪。

解决：官方簇枚举、各簇包含的知识点、簇与簇的依赖层级、归类规则。
不解决：怎样按读者路径呈现（见 [学习路径](../learning-path/reader-paths.md)）；frontmatter 具体字段写法（见 [nodes-and-links](./nodes-and-links.md)）。

## 行为契约

每个知识内容在 frontmatter 声明一个 `cluster`。首批簇枚举（自底向上，从根本到应用）：

| cluster | 类别 | 首批包含 | 层级 |
|---------|------|---------|------|
| `philosophy` | 哲学/世界观簇 | 阴阳、五行、河图洛书 | 0（最根本，无前置） |
| `symbol` | 符号建模簇 | 先天/后天八卦、八卦爻与爻变 | 1（依赖 philosophy） |
| `space-time` | 时空坐标系簇 | 天干地支、八卦方位与九宫 | 1（依赖 philosophy / symbol） |
| `text` | 文本经典簇 | 六十四卦与卦序、64 卦详解(每卦) | 2（依赖 symbol / space-time） |
| `application` | 应用系统簇 | 起卦方法、梅花、六爻、奇门 | 3（依赖 text 等，首批不建篇） |
| `practice` | 沉淀辅助簇 | 实践记录、工具箱 | 贯穿（首批不建篇） |

依赖层级：`philosophy → symbol / space-time → text → application`。

## 失败与边界

- **簇归属裁决**（首批已定）：天干地支在 `space-time`（独立于哲学，"给世界标定坐标"，承接六爻/奇门对干支依赖）；河图洛书并入 `philosophy`（数和象的底层模型，未大到独立成簇）。
- **簇归属粗糙**：首批准则可能随内容加深调整（如河洛若深了可再拆）；改 frontmatter 的 `cluster` 即可，成本可控。
- **读者路径簇 vs 内容簇**：读者意图（查/学/用/练）是本模型的"使用视角"，不直接进 frontmatter；frontmatter 只标内容簇，读者路径由 [learning-path](../learning-path/reader-paths.md) 聚合。

## 相关链接

- 节点与关系 [nodes-and-links](./nodes-and-links.md) — `cluster` 字段的实际写法
- 内容地图 [content-map](./content-map.md) — 簇 ↔ 目录映射与新增内容落位
- 学习路径 [learning-path](../learning-path/) — 簇如何被读者使用
- 内容规范 [content-standards](./content-standards.md)
