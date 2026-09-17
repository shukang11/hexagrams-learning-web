# Agent Note: 学习路径首批——概念类文章上线管道与 kind 分层

Status: implemented — 2026-09-15 落地：frontmatter 解析器加固、契约新增 `kind` 与专用语法登记制、概念类文章上线管道，第 1 站「阴阳」上线

## Problem

站点已有完整起卦闭环，但**缺少基础学习路径**（roadmap V1 未完成项）：

- `gua/01_基础概念/` 与 `02_八卦/` 的文章本体**未被任何页面消费**，`/learn` 是手写死链（`/learn/wuxing-shengke` 内容硬编码在组件里，与 `gua/01_基础概念/五行.md` 形成两份真源）。
- 概念类文章**没有正文格式契约**：[data-pipeline](../../../docs/topics/knowledge-model/data-pipeline.md) 的"正文小节 schema"是 64 卦专用的。
- 不同模块文章结构天然不同（八卦篇有卦象信息表、64 卦有卦辞爻辞、概念篇有核心定义），同时又需要 Markdown 之外的表达能力（Mermaid/PlantUML），**统一模板会拧着内容，完全放任会失去可解析性**。
- `content-standards` 声明 `[[]]` 硬 gate"接入校验工具"，实际**未实现且仓库无任何 CI 配置**；frontmatter 为"目标态"，存量 0 篇落实。
- frontmatter 解析器（内嵌于 `from-gua.ts`）存在**静默失败**：BOM/纯 CR 行尾会整段丢弃 frontmatter，嵌套结构会拍平成错键，均不报错。

## Alternatives considered

1. **统一小节模板 + 只走 Markdown**：所有文章强制同一套 `##` 小节。
   - 优势：解析简单、校验强。
   - 劣势：八卦篇的表格结构、64 卦的经典结构会被压平；Mermaid/UML 无处安放，等于永久放弃专用表达能力。
2. **完全自由 + 引入第三方 Markdown/YAML 全量解析**（remark/unified + `yaml`）。
   - 优势：表达力与生态最全。
   - 劣势：依赖体积与边缘环境约束；项目刻意保持"静态优先、少依赖"，且当前语法需求是**小而稳定**的子集。
3. **`kind` 结构分层 + 专用语法登记制（采纳）**：`kind` 声明文章**形状**，每类登记各自的字段集与推荐小节集（推荐非强制）；非 Markdown 语法走**登记表**，登记时须定下渲染路径与依赖。
   - 优势：结构差异被 `kind` 合法化；专用语法可演进但必须显式决策；与 `content-standards` 既有的"ban 式演进"基调一致。
   - 劣势：`kind` 与 `cluster` 两个相近字段并存（前者管形状、后者管知识层）；需维护登记表。
4. **`kind` 字段集写在每篇 frontmatter**：表达最自由。
   - 劣势：字段约束在数十篇中重复维护，成为漂移源；且需替换解析器（引入 YAML 依赖）。
5. **先只做契约、暂不动代码**：纯文档变更。
   - 劣势：roadmap 的"学习路径"继续悬空，且第 1 站一写 frontmatter 就会踩 BOM 静默失败。

## Decision

**结构分层 + 登记制 + 最小自研解析**，配套首批上线管道：

- **契约**（`docs/topics/knowledge-model/`）：`nodes-and-links.md` 新增 `kind` 字段与枚举（`concept`/`trigram`/`hexagram`/`method`），明确 `kind`（形状）与 `cluster`（知识层）分工；`content-standards.md` 新增**专用语法登记制**（块级 fenced + 行内标记两类），首次登记 ASCII 图、`（note：…）`、Mermaid（登记未实现）、PlantUML（预留位），`[[]]` 禁止；`content-map.md` 新增目录↔簇映射与落位判据。
- **`kind` 字段集登记在类型定义处**（`from-gua.ts` 的 `KINDS` 常量），**不写进每篇 frontmatter**——避免同一约束重复维护，也规避 frontmatter 嵌套需求。
- **解析器加固**：frontmatter 解析抽为独立纯函数模块 `packages/data/scripts/frontmatter.ts`，归一化 BOM 与 CRLF/CR，**失败改为响亮报错**（嵌套/缺失闭合/非法行），只剥成对引号；12 项守护测试钉住边界。
- **上线管道**：`apps/web/src/lib/learn-content.ts` 聚合 `gua/01_基础概念/*.md`（**上线门槛 = 有 frontmatter 的 slug + kind**，导航壳与未整理篇目天然排除）；`apps/web/src/lib/markdown.ts` 极简 Markdown→HTML（覆盖白名单子集，零依赖）；`/learn/[slug].astro` 改为 md 驱动，保留原 TOC 与阅读进度条。
- **首批只上线第 1 站「阴阳」**：`gua/01_基础概念/阴阳.md` 补 frontmatter 并扩写（补「阴阳在卦里长什么样」以衔接起卦闭环），同时清除该篇 `[[]]`。

## Consequences

- **学习路径第 1 站可读**：`/learn` → `/learn/yin-yang` 连通，正文源自 `gua/` 唯一真源；构建 73 页（新增 1 页）。
- **契约先行、实现可跟上**：Mermaid 已登记但未渲染，内容可先写；渲染器落地时无需改契约。
- **静默失败被消除**：frontmatter 解析失败现在报错，BOM 不再静默丢字段——这是后续给 98 篇批量补 frontmatter 的前置条件。
- **未完成（仍悬空）**：`02_八卦/`、`04_应用系统/` 等文章本体未上线；单卦页"相关阅读"与三点打通未做；学习主干其余 6 站排队。
- **`[[]]` gate 已落地**：`packages/data/scripts/gua-content.test.ts` 随 `bun test` 执行，存量 97 篇列入基线白名单（`legacy-obsidian-baseline.json`）；基线外含 `[[]]` 即失败，且基线含已清理条目亦失败——gate 不会因存量豁免而腐化。
- **契约与代码的已知差异**：契约中 `kind` 为必填且"缺失即校验失败"，但 `from-gua.ts` 的 `validate()` **仅覆盖 64 卦**且未强制 `kind`；概念类文章的上线门槛由 `learn-content.ts` 承担。两侧校验统一为后续工作。
