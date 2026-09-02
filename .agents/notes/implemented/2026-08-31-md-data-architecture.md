# Agent Note: 数据架构回炉——以 Markdown 为真源，JSON 作构建期生成物

Status: implemented — 2026-08-31 落地：from-gua.ts 生成产物、@hlw/data 切到生成物、手工 JSON 移除，测试与构建通过

## Problem

当前内容与运行时数据**脱节**：内容真源在 `gua/**/*.md`（64 卦、基础概念、八卦详解等，内容丰富），但站点实际消费的是 `packages/data` 的两份**手工 JSON**（`hexagrams.json` 基础骨架 + `hexagrams-sample.json` 样本详情）。站点通过 `@hlw/data` 读取，`gua/` 的 md 内容**完全没有被站点使用**。造成：

- 只有 8 卦有完整详情，其余 56 卦在站点呈现为空（`hexagrams.json` 中 `guaci`/`yaoci` 大面积为空）。
- 同一信息需在 md 与 json 两处维护，必然漂移（`DATA_MODE_NOTE` 也自述"TODO 替换为 gua 全量解析"）。
- 站点的"内容全量上线"能力被数据源卡死。

## Alternatives considered

1. **维持双轨（现状）**：继续手工维护 md + json。→ 不可持续，漂移必然加剧。
2. **纯 MD 解析，运行时直接读 md**：前端运行时解析所有 md。→ 违背"静态优先"，客户端加载/解析成本高，Astro 静态站不适用。
3. **纯 JSON，md 废弃**：把长内容（彖传、象传、卦义、误区、示例）塞进 json。→ json 不适合承载人类可读长文本，且 `gua/` 已有大量 md 资产，推翻重做不值得。
4. **MD 为真源 + 构建期生成 JSON（采纳）**：`gua/` md（frontmatter + 固定小节）是唯一手写真源；构建脚本 `from-gua.ts` 解析、校验、聚合，生成 `hexagrams.generated.json` 作为**构建期缓存提交进 git**；前端 `@hlw/data` 照旧读生成物，零运行时解析。

## Decision

**`gua/` 为唯一手写真源，JSON 一律由构建脚本派生**，不再手工维护：

- 真源契约：`gua/**/*.md` 的 frontmatter 承载机器字段（`id/slug/name/cluster/dependsOn/relatedTo/order/upperTrigram/lowerTrigram/wuxing/keywords`），正文按固定 `##` 小节名解析（卦辞/爻辞/彖传/象传/卦义要点/象义扩展/断卦提示/常见误区/简短示例）；`from-gua.ts` 对存量旧格式（`## 卦象信息` 表格 + `## 经文`）写回退解析以过渡兼容。
- 产物分层：`summary.generated.json`（薄索引，可进 bundle 供前端过滤）+ `hexagrams.generated.json`（全字段详情，仅供 SSG 构建期，禁入浏览器 bundle）；解读多版本为独立 md，不塞进单卦 detail。
- `packages/data` 提供 `scripts/from-gua.ts`（解析 + 校验 + 聚合 + 生成 + size gate），产物 `*.generated.json` 提交 git；业务 API（`listHexagrams` / `getHexagramBySlug`）不变。
- 校验 gate：`id`/`slug` 唯一、slug 唯一化、上下卦合法性（顺带修复旧 json 的上下卦错值与 slug 冲突 bug）；size gate 默认 1MB 防膨胀。
- 搜索（Pagefind）与"内容全量上线"明确延后为 roadmap 里程碑，不提前实现。

## Consequences

- **数据管线归一**：MD 是唯一人写，JSON 是脚本自动生成的构建缓存，改 MD 跑 `bun run gen` 即再生，"两处维护"的漂移源消除。
- **64 卦全量可消费**：测试验证 64 卦在文王卦序内 id 连续、每卦必有 id/slug/name/上下卦/卦辞/爻辞、无解析残留、slug 唯一；`/gua`、`/gua/[slug]` 全量渲染（astro build 71 页）。
- **Roadmap 登记**：MD 真源项勾选完成；搜索/内容上线延后为独立里程碑。
- **遗留事项**：存量 64 卦 md 尚未补 frontmatter，仍走回退解析，属过渡兼容（目标态为全量 frontmatter）；`gua/` 其余约 33 篇（基础概念/八卦详解等）仍无页面，属"内容全量上线"里程碑。