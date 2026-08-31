# Agent Note: 数据架构回炉——以 Markdown 为真源，JSON 作构建期生成物

Status: proposed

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

## Proposal

### 数据架构

```
gua/**/*.md (frontmatter + 固定小节 schema)   ← 唯一手写真源
   │── from-gua.ts：解析 + 校验 + 聚合 + 生成 + 体积 gate
   ▼
packages/data/*.generated.json                  ← 构建期缓存/产物（提交 git）
   ├─ summary.generated.json   (64卦索引)
   └─ detail/*.generated.json  (单卦核心正文，SSG 构建期用)
   │
   ▼
@hlw/data API → Astro SSG → 每卦独立 HTML → 浏览器渲染
```

### 关键契约

- **md 的 frontmatter = 机器字段**：`id/slug/name/cluster/dependsOn/relatedTo/order/upperTrigram/lowerTrigram/wuxing/keywords`。
- **正文固定小节名 = 内容 schema**：`## 卦辞 / 爻辞 / 彖传 / 象传 / 卦义 / 象义 / 断卦 / 误区 / 示例`，解析脚本按小节名抓文本。
- **搜索不塞进 bundle**：summary 小可进客户端（支持前端过滤）；detail 全量只供 SSG 构建期，绝不允许 import 进浏览器运行时 bundle。
- **解读多版本独立文件**：`01_乾.md` 为核心正文（一版），其余解读（白话/进阶）放同目录独立 md 或子目录，前端按需，不塞进单卦 detail json。
- **体积护栏**：from-gua 对生成 json 设 size gate（默认 1MB 告警，超限 build 失败），防内容膨胀失控。
- **校验 gate**：`cluster` 合法枚举、`dependsOn` 指向存在文件、`id`/`slug` 唯一、依赖 DAG 无环；失败则构建阻断，保证 web 拿到的生成物始终一致。

### 搜索与内容上线

- 全文搜索（候选 Pagefind）**延后为 roadmap 里程碑**，不提前实现。
- 其**前置**是"内容全量上线"：`01_基础概念`、`02_八卦详解/8卦` 等 md 目前没有页面，必须先渲染成 HTML 才可被索引。
- 当前 md 真源 + SSG 结构已保证"将来加搜索无需重构数据层"。

### 示例（文档结构）

完整可参考示例见 [data-pipeline.md](../../docs/topics/knowledge-model/data-pipeline.md)，含一个真实节点（frontmatter + 小节 schema）及其 JSON 产物示意。

## Acceptance criteria

- `gua/` 为唯一手写真源；`hexagrams.json`/`hexagrams-sample.json` 手工数据被移除。
- `from-gua.ts` 能解析全部 64 卦，生成 summary + detail json，通过校验与 size gate。
- `data/index.ts` 业务 API（`listHexagrams` / `getHexagramBySlug` 等）保持不变，仅数据源切到生成物。
- `spec-anchor verify` 通过；站点 `/gua`、`/gua/[slug]` 正常渲染全量内容。
- roadmap 已登记"md 解析 / 内容上线 / 搜索延后"里程碑。

## Risks

- 存量 md 需补 frontmatter + 精简正文（现有 `[[]]` 链接、`## 卦象信息` 表格需迁移，见 content-standards）。
- 一次性全量正规化成本高 → 按"首批精修一小批立标准"方式推进（content-standards 已定原则）。
- 生成物与真源的"重复"观感 → 靠 `[x] 提交 + 构建时重生成"界定清楚"真源/产物"职责。
