---
nav:
  title: 速查表数据模型
---

# 速查表数据模型

## 范围

定义"速查表"（cheat sheet）的结构化数据契约。速查表服务于"查"这一读者路径——给有基础的入门者快速命中某个知识点（八卦方位/五行/卦德、天干地支等），不进深学习。本页定义它如何用结构化模型承载，供站点渲染。

解决：速查表的记录结构、字段语义、如何从 frontmatter/目测内容派生。
不解决：速查表如何呈现（见 [学习路径](../learning-path/reader-paths.md)）；知识点之间的依赖（见 [nodes-and-links](./nodes-and-links.md)）。

## 行为契约

首批速查表覆盖 `symbol`、`space-time`、`philosophy` 簇的高频查询点。每条记录形如：

```yaml
- topic: 八卦速查
  cluster: symbol
  rows:
    - name: 乾        # 卦名
      trigram: ☰       # 卦象符号
      element: 金       # 五行
      direction: 西北    # 方位（后天）
      nature: 天        # 自然象
      family: 父        # 家人（六亲）
      keywords: [刚健, 开创, 规则]
- topic: 天干地支速查
  cluster: space-time
  rows:
    - name: 甲
      ...
```

规则：
- 每条速查记录声明 `topic` + `cluster`，与知识簇对应，便于和 [clusters](./clusters.md) 对齐。
- `rows` 为同构记录数组；列字段随 topic 类型而定。
- 速查数据可作为结构化数据单独存在（如 `packages/data`），或从 `gua/` 内容聚合派生；以"能驱动站点、不手抄两份"为准。

## 失败与边界

- 速查记录与知识簇标签不一致：为主观一致性问题，靠维护者对齐；可在聚合时校验。
- 字段缺省（如某卦无 `family`）：允许缺省，渲染时空值。
- 首批只做八卦 + 天干地支速查；是否扩展到"起卦方法"待定（涉应用簇，边靠后续批次）。

## 相关链接

- 簇模型 [clusters](./clusters.md)
- 节点与关系 [nodes-and-links](./nodes-and-links.md)
- 学习路径 [learning-path](../learning-path/)
