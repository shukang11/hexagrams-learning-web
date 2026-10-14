# Agent Note: 以 frontmatter 承载知识关联，落地学习路径（一批）

Status: implemented — 知识关联改为 `gua/` 各文件 frontmatter 承载，已固化为 knowledge-model 契约，并落实为 `from-gua.ts` 的解析与校验 gate。

## Problem

站点当前只有起卦能力与薄薄的学习入口（`/learn` 三卡），`gua/` 下近百篇易经知识文档全是 Obsidian 私有 `[[]]` 语法，无法被渲染器读取，也未接入 Web。产品缺少面向"初学者"（起了一卦想学）的学习服务路径。

## Alternatives considered

1. **独立知识图谱文件（YAML/JSON）**：另建 `packages/data/knowledge-graph.yaml` 统一记录节点与关系。
   - 优点：关系集中、能驱动站点、可校验。
   - 劣势：多维护一份与内容分离的数据；内容在 `gua/`，关系在 `.yaml`，存在"对不齐/漂移"风险。与"以文档组织"的直觉拧着。
2. **独立图谱 + Mermaid 文档并存**：图谱给机器、Mermaid 给人。仍带"两份复述"，违反唯一真源。
3. **内容文件 frontmatter 承载关系（采纳）**：每个 `.md` 头部写 `cluster / dependsOn` 等字段，关系跟着内容走；"全图"不单独维护，由工具从所有 frontmatter **聚合派生**。
   - 优点：内容即唯一真源，关系天然对齐不漂移；图是派生视图而非需维护的"家"；完全复用现有 markdown 内容管道。
   - 劣势：全图视角需聚合工具（读操作，成本低）。

## Decision

- **知识关联的表达**：不另建独立图谱文件。关系写在 `gua/` 每个内容文件的 frontmatter（首批取 `cluster` / `dependsOn`，`relatedTo` / `forwards` 可选）；依赖图、速查表、单卦页尾部"相关阅读"一律由工具**聚合派生**，不手工维护。
- **读者路径**：以学习路径组织文档结构（有推荐主干），同时允许在地图里自由游走（不锁死顺序）。三条路径共用同一批节点——查（速查表，命中即走）、学（主干按依赖序自学）、遇卦（结果页 → 单卦页 → 相关阅读 → 地图）。
- **首批范围**：只做 0–2 层内容簇——哲学/世界观、符号建模、时空坐标、文本经典。应用系统簇（起卦/梅花/六爻/奇门）与沉淀簇明确留后续批次。
- **语法约束**：`gua/` 内容禁止 Obsidian `[[]]` 链接，只允许 Markdown + 白名单；白名单采用 ban 式演进（先允许通用集，发现不合适的再 ban），首批机械 gate 只落一条明确的违规项：不得含 `[[]]`。

## Consequences

- **收益**：内容即唯一真源，关系天然对齐不漂移；派生视图无需与内容手工同步；复用既有 markdown 内容管道。
- **代价**：全图视角需要聚合工具（读操作，成本低）。
- **落地凭据**：契约固化于 [knowledge-model](../../../docs/topics/knowledge-model/00-index.md)（`clusters` / `nodes-and-links` / `content-standards` / `cheat-sheets`）；解析与校验落地于 [md 数据架构](./2026-08-31-md-data-architecture.md)；首批内容管道与第 1 站上线见 [学习路径首批](./2026-09-15-learning-path-first-batch.md)；`[[]]` 与死链检测落地为 `packages/data/scripts/gua-content.test.ts`。
- **未完成范围不在本笔记跟踪**：它属路线图 V1，见 [roadmap](../../../docs/topics/overview/roadmap.md) 的"学习路径三点打通"与"路线引导（`/learn`）"两条。原先记在本笔记里的进度清单是同一信息的第三份副本，已删除。
- **仍需在 schema 演进时处理的粒度**：簇归属（天干地支归"时空坐标"、河洛归"哲学"）与关系种类（首批只取 2–3 种）都是首批裁决；内容变深后若需细分，应在 schema 演进时统一迁移，故首期 schema 保持最小。
