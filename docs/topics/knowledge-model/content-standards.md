---
nav:
  title: 内容规范
---

# 内容规范

## 范围

定义 `gua/` 知识内容的书写语法与校验 gate。目标是让内容从 Obsidian 私有格式正规划为 Web 可渲染、机器可校验的规范 Markdown，同时只以最小 gate 保证质量（避免过度约束妨碍内容生产）。

解决：语法白名单（ban 式）、`[[]]` 硬 gate、首批内容范围。
不解决：frontmatter 字段语义（见 [nodes-and-links](./nodes-and-links.md)）；内容数据隶属哪些簇（见 [clusters](./clusters.md)）。

## 行为契约

**语法白名单（ban 式演进）**：先允许 Markdown 通用语法集（标题 / 段落 / 加粗斜体 / 行内代码 / 列表 / 表格 / 图片 / 站内相对链接），**发现某个语法不适合就在白名单中 ban 掉**，而不是一开始就严格枚举允许集。

> ⚠️ **两条渲染路径能力不同，写作者看不出来**：`.md` 走自研渲染器（`packages/web-shared/src/markdown.ts`，**自带表格分支**）；`.mdx` 走 MDX，默认只认 CommonMark，**表格需 `remark-gfm`**。缺了它，`.mdx` 里的表格会静默降级为「带字面 `|` 的段落」——构建与全部测试都是绿的。另：`.md` 的表格自带 `.md-table-wrap`（承担窄屏横向滚动），`.mdx` 侧靠 `wikiMdxComponents` 给 `table` 补上同一层。2026-10-14 写教学节 3.5（形态：表 + 练）时首次踩到；守卫见 `scripts/wiki-single-source.test.ts`。

### 专用语法登记制

Markdown 之外的表达能力（图、数式、行内标记）**不预先允许、也不预先禁止**，而是必须**登记**后才能使用。未登记的专用语法视为不可用。

登记两类：

- **块级专用语法**：fenced code block 的 language 标记（如 ` ```mermaid `）。
- **行内专用语法**：正文中的成对标记 + 转换规则（如 `（note：…）` 渲染为脚注样式）。

登记表（每项须给出渲染路径与依赖；无渲染路径 = 禁止）：

| 语法 | 类型 | 渲染方式 | 依赖 | 状态 |
|------|------|----------|------|------|
| ASCII 图 | 块级（` ``` `） | 原样 `<pre>`，不解释 | 无 | 已在用 |
| 答题组件（`<YaoPositionDrill />` 等） | 块级（JSX 标签） | MDX 构建期编译为客户端组件；免 import，由 `wikiMdxComponents` 注入 | 需已在 `apps/web/src/components/wiki/mdx-components.tsx` 登记 | 已在用（`YaoPositionDrill`，教学节 3.5） |
| `（note：…）` | 行内 | 解析为旁注样式 | 无 | 已在用 |
| Mermaid | 块级（` ```mermaid `） | 构建期 JS → SVG | 需引入渲染器 | 已登记，未实现 |
| PlantUML | — | — | — | 预留登记位 |
| Obsidian `[[]]` | 行内 | — | — | **禁止**（Web 无法渲染） |

规则：

- **新增专用语法**：在本表加一行，同时定下渲染方式与依赖；未定渲染路径前不得在内容中使用。
- **依赖约束**：渲染方案须兼容静态优先与边缘环境（见 [architecture](../../architecture.md)）；需外部网络或第三方渲染服务的方案须显式标注隐私影响。
- **表达力取舍**：同能表达同一语义时优先选零依赖方案（如零依赖的 Mermaid 优先于需服务的 PlantUML）。

**硬 gate（首批唯一明确项）**：`gua/` 内容**禁止 Obsidian `[[]]` 链接**。`[[]]` 为 Obsidian 私有语法，Web 无法渲染，必须先替换为站内相对链接目标：
- 内容间引用：改为相对 Markdown 路径（如 `[乾](../../../gua/01_周易本体/六十四卦/01_乾.md)`）。
- **已实现**：由 `packages/data/scripts/gua-content.test.ts` 随 `bun test` 执行，违反即失败。
- **存量基线**：采用**基线白名单**（`packages/data/legacy-obsidian-baseline.json`，现收 2 条）——基线内允许存量违规，**基线外（即新增内容）必须干净**。精修一篇即从基线移除一条；基线含已清理条目或已带 frontmatter 的文件会失败（防僵尸条目、防基线膨胀）。
- **覆盖范围差异**：`from-gua.ts` 当前只处理 `01_周易本体/六十四卦/`（另取 `01_周易本体/八卦/` 的画象字段）；`01_周易本体/理论与经传/`、`02_象数底座/` 的文章本体未进管线，其正文小节 schema 尚未定义——见 [content-map](./content-map.md)。

### 正文结构按 `kind` 分层

**不统一小节名**。不同类文章结构天然不同（八卦篇有卦象信息表、64 卦有卦辞爻辞、概念篇有核心定义）。

- 每篇在 frontmatter 声明 `kind`（见 [nodes-and-links](./nodes-and-links.md)），`kind` 决定该类的**推荐小节集**。
- 推荐 ≠ 强制：同类文章中可自行增加自由小节。
- 每类的字段集与推荐小节集**登记在类型定义中，不写在每篇 frontmatter 里**（避免同一约束在数十篇中重复维护）。

**首批范围**：只精修一小批"基础概念 + 八卦速查源"（0-2 层），立内容标准；其余排队补充。首批精修内容同时收集前方纠错，校准标准。

## 失败与边界

- 内容含 `[[]]`：gate 报错，需改为站内相对链接。
- 未登记的专用语法：视为不可用；需先登记渲染路径。
- 登记了但未实现的语法（如 Mermaid）：允许写入内容，但站点暂不渲染（目标态与实现差异，非错误）。
- 白名单外"不确定语法"：保留但留意，在发现实际问题后决定 ban/允许（预期内的演进）。
- 首批后新增簇/篇目：仍需通过同一 gate，标准持续生效。
- 全量正规化（100 篇）成本高：由"首批精修一小批立标准"缓解，不要求一次性全部完成。

## 相关链接

- 节点与关系 [nodes-and-links](./nodes-and-links.md) — frontmatter 字段（含 `kind`）
- 数据管线 [data-pipeline](./data-pipeline.md) — md → json 解析 gate 与产物契约
- 内容地图 [content-map](./content-map.md) — 目录 ↔ 簇映射与新增内容落位
- 簇模型 [clusters](./clusters.md)
- 学习路径 [learning-path](../learning-path/)
