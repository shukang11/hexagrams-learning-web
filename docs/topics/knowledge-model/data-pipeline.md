---
nav:
  title: 数据管线
---

# 数据管线：MD 真源 → JSON 生成物

定义 `gua/` Markdown 真源如何变成站点消费的运行时数据：解析契约、产物形态、校验与体积护栏。这是 `from-gua.ts` 的执行契约，也是"以 MD 为真源"的具体落地。

决策背景与备选见 `.agents/notes/implemented/2026-08-31-md-data-architecture.md`。

## 范围

解决：一份手写 MD 真源如何解析、校验、聚合，生成站点构建期使用的 JSON；产物如何分层以支撑"不进浏览器 bundle"与体积收敛。
不解决：frontmatter 各字段的语义细节（见 [nodes-and-links](./nodes-and-links.md)）；内容语法白名单（见 [content-standards](./content-standards.md)）；读者如何消费（见 [learning-path](../learning-path/)）。

## 管线总览

```
gua/**/*.md (frontmatter + 固定小节)         ← 唯一手写真源
   │── from-gua.ts：解析 + 校验 + 聚合 + 生成 + size gate
   ▼
packages/data/generated/*.generated.json            ← 构建期缓存/产物（提交 git）
   ├─ hexagrams.summary.generated.json   64卦索引（小，可进 bundle → 前端过滤）
   ├─ hexagrams.generated.json           64卦全字段详情（SSG 构建期用，不进 bundle）
   └─ detail/{id}.generated.json         单卦按需文件（id=1..64，公开静态资产数据源）
   ▼
@hlw/data API → Next.js `generateStaticParams`（`apps/web`）→ 每卦独立 HTML
浏览器按需 → `/data/hexagrams/{id}.json`（构建前复制到 `public/`，静态导出）
```

**职责清晰化**：MD 是唯一人写；JSON 是脚本自动生成的**构建缓存**，改了 MD 跑脚本即再生，不存在"两处维护"。

## 真源文档契约（frontmatter）

每个 `gua/**/*.md` 顶部 frontmatter 承载**机器字段**：

```yaml
slug: qian         # 必填，唯一
id: 1              # 必填，唯一（64 卦）
name: 乾           # 必填
cluster: text      # 必填，枚举见 clusters.md
dependsOn:         # 可选，理解本篇所需前置（相对路径列表）
  - 01_周易本体/理论与经传/阴阳
relatedTo:         # 可选，可引申/继续学习
  - 01_周易本体/六十四卦/02_坤
order: 1           # 可选，同簇内阅读顺序
upperTrigram: 乾   # 上下卦/五行（机器聚合用；正文不再重复表格）
lowerTrigram: 乾
wuxing: 上金 / 下金
keywords: [刚健, 开创, 自强]
```

> 机器字段**全部收敛进 frontmatter**；正文不再维护"卦象信息"表格，避免两处记录同一事实。

### frontmatter 子集（解析契约）

解析器为纯函数模块 `packages/data/scripts/frontmatter.ts`，**刻意只支持最小子集**（不引入 YAML 依赖，保持边缘环境兼容）：

| 支持 | 写法 |
|------|------|
| 标量 | `k: v`（值内可含冒号） |
| 行内数组 | `k: [a, b]`（忽略空项） |
| 空值 | `k:` → 等价于未写（键不出现） |

| 不支持（**报错，不静默**） | 原因 |
|------|------|
| 嵌套结构 | 无 YAML 依赖；静默拍平会产出错键 |
| 多行字符串 / 块标量 | 同上 |
| 注释 | 不必要的复杂度 |

**失败策略：响亮失败**。文本以 `---` 开头但无法解析出合法块（缺失闭合、嵌套、非法字段行）→ **抛错**，而非静默返回空 data。静默会产出错误数据且无提示。

BOM 与 CRLF/CR 行尾由解析器归一化，不构成失败。

> 边界行为由 `packages/data/scripts/frontmatter.test.ts` 钉住（BOM / 纯 CR / 嵌套报错 / 引号保留 / 静默失败）。

> **当前状态**：存量 64 卦 md 尚未补 frontmatter，仍用旧格式（`## 卦象信息` 表格 + `## 经文`）；`from-gua.ts` 为此写了表格/经文回退解析（`parseInfoTable`/`parseJingwen`）保证能跑。frontmatter 为**目标态**、回退解析为**过渡兼容**——新增内容用 frontmatter，存量迁移按需。

## 正文小节 = 内容 schema

正文用**固定 `##` 小节名**当解析契约，脚本按小节名抓文本，站点按需渲染：

| 小节 | 产物字段 | 用途 |
|------|----------|------|
| `## 卦辞` | `guaci` | 结果页 / 单卦页 |
| `## 爻辞` | `yaoci[]` | 单卦页爻辞列表 |
| `## 彖传` | `tuan` | 单卦页（可选） |
| `## 象传` | `xiang` | 单卦页（可选） |
| `## 卦义要点` | `essence` | 单卦页"卦义"块 |
| `## 象义扩展` | `symbolism` | 单卦页扩展（人物/事务/身体…） |
| `## 断卦提示` | `divinationNote` | 结果参考 |
| `## 常见误区` | `misconceptions` | 单卦页误区块 |
| `## 简短示例` | `examples` | 单卦页示例 |

不在上表的小节（如 `# 标题`、`> 一句话概述`、`**向上**`）视为装饰/导航，解析时忽略或按需丢弃。

## 产物分层（不进 bundle 的关键）

- **summary.generated.json**：`id/slug/name/上下卦/keywords`——很薄（约 64×~200B ≈ 十几 KB）。可安全进入客户端 bundle，支撑 `/gua` 前端关键词过滤。
- **detail/{id}.generated.json（id=1..64）**：单卦全字段（含长文本），**全量 detail 禁止 `import` 进浏览器运行时 chunk**；允许作为**公开静态资产按需获取**——构建前由 `scripts/copy-hexagram-detail-json.ts` 复制到 `apps/web/public/data/hexagrams/{id}.json`，静态导出后位于 `/data/hexagrams/{id}.json`，浏览器 `fetch` 单卦文件（加载器 `apps/web/src/lib/hexagram-detail.ts`）。`id` 是分享协议规范键（`h`），返回体含 `slug`；`slug` 仅用于 `/gua/{slug}` 页面。缓存策略：无 hash URL，用 `public, max-age=3600`，**不用 immutable**。
- **入口隔离**：`@hlw/data`（root，兼容旧 API）+ `@hlw/data/detail`（仅服务端/CLI/测试）+ `@hlw/data/summary`（薄索引）。浏览器 bundle 只允许消费 summary 与 `/data/hexagrams/{id}.json`；detail 入口禁止进客户端。守护测试 `apps/web/src/bundle-guard.test.ts` 断言产物 JS chunk 不含 detail 独有字段。
- **trigrams.generated.json**：八卦象意 8 条（~4KB，源 `gua/01_周易本体/八卦/*.md` 的「卦象信息/核心象义/类象扩展」小节）——薄数据，客户端 bundle 可进（`@hlw/data/trigrams`），供 `buildJsonTemplate` 输出本卦上下卦象意（`trigramSymbols`）。

多版本解读（白话/进阶）不在 detail json 内：作为 `gua/64卦/01_乾/` 下的独立 md，前端按需请求对应 slug，防止单卦 HTML / bundle 随解读数量线性膨胀。

## 校验与体积护栏（from-gua gate）

- `cluster` ∈ 枚举（clusters.md）；缺失/非法 → 报错。
- `dependsOn` 指向的存在文件存在；缺失 → 告警不阻断。
- `id` / `slug` 全局唯一；重复 → 报错。
- 依赖关系为 DAG（无环）；成环 → 报错。
- **size gate**：detail 全量超阈值（默认 **1MB**）→ build 失败/告警；**单卦文件**另设阈值（默认 **256KB**），防止单篇内容膨胀失控而不自知。
- 完整性检查：可统计"64 卦中已有 MD 的数量"，供 roadmap/进度量化。

## 示例（文档结构演示）

以下用**坤卦**演示真实节点：frontmatter + 固定小节正文，以及 `from-gua.ts` 解析后对应的 detail JSON 片段。

### 1) 真源 `gua/01_周易本体/六十四卦/02_坤.md`

```markdown
---
slug: kun
id: 2
name: 坤
cluster: text
dependsOn:
  - 01_周易本体/理论与经传/阴阳
relatedTo:
  - 01_周易本体/六十四卦/01_乾
order: 2
upperTrigram: 坤
lowerTrigram: 坤
wuxing: 上土 / 下土
keywords: [柔顺, 承载, 包容]
---

# 坤

> 纯阴之象，厚德载物

## 卦辞

坤：元亨，利牝马之贞。

## 爻辞

- 初六：履霜，坚冰至。
- 六二：直方大，不习无不利。
- 六三：含章可贞，或从王事，无成有终。
- 六四：括囊，无咎无誉。
- 六五：黄裳，元吉。
- 上六：龙战于野，其血玄黄。

## 彖传

至哉坤元，万物资生，乃顺承天。

## 象传

**大象**：地势坤，君子以厚德载物。

## 卦义要点

- 以柔顺与承载为主，强调稳与养
- 宜配合、守成、包容，不宜冒进

## 象义扩展

- 人物：母亲、随从、承载者
- 事务：培育、后勤、包容之务
- 事物：土地、容器、柔韧之象
- 身体：腹、脾、肌肉
- 心理：温和、接纳、耐心

## 断卦提示

- 得势则利于守成、合作与滋养
- 失衡则易被动、从众、缺乏主见

## 常见误区

- 把坤卦等同全程被动
- 忽略"厚德"背后的主动承载

## 简短示例

- 团队项目里做支持与协调，多见坤象
```

### 2) 解析产物 `detail/02_kun.generated.json`（示意）

```jsonc
// detail/02_kun.generated.json
{
  "id": 2,
  "slug": "kun",
  "name": "坤",
  "cluster": "text",
  "upperTrigram": "坤",
  "lowerTrigram": "坤",
  "wuxing": "上土 / 下土",
  "keywords": ["柔顺", "承载", "包容"],
  "guaci": "坤：元亨，利牝马之贞。",
  "yaoci": [
    "初六：履霜，坚冰至。",
    "六二：直方大，不习无不利。",
    "六三：含章可贞，或从王事，无成有终。",
    "六四：括囊，无咎无誉。",
    "六五：黄裳，元吉。",
    "上六：龙战于野，其血玄黄。"
  ],
  "tuan": "至哉坤元，万物资生，乃顺承天。",
  "xiang": "**大象**：地势坤，君子以厚德载物。",
  "essence": [
    "以柔顺与承载为主，强调稳与养",
    "宜配合、守成、包容，不宜冒进"
  ],
  "symbolism": {
    "renwu": "母亲、随从、承载者",
    "shiwu": "培育、后勤、包容之务",
    "shiwu2": "土地、容器、柔韧之象",
    "shenti": "腹、脾、肌肉",
    "xinli": "温和、接纳、耐心"
  },
  "divinationNote": ["得势则利于守成、合作与滋养", "失衡则易被动、从众、缺乏主见"],
  "misconceptions": ["把坤卦等同全程被动", "忽略「厚德」背后的主动承载"],
  "examples": ["团队项目里做支持与协调，多见坤象"],
  "dependsOn": ["01_周易本体/理论与经传/阴阳"],
  "relatedTo": ["01_周易本体/六十四卦/01_乾"]
}
```

> schema 具体字段形态（`essence` 数组 or 字符串、`symbolism` 对象 or 数组）以 `core/types.ts` 最终契约为准，本页为**结构示意**。

## 相关链接

- 节点与关系 [nodes-and-links](./nodes-and-links.md) — frontmatter 字段语义
- 内容地图 [content-map](./content-map.md) — 目录 ↔ 簇映射、管线覆盖与落位判据
- 内容规范 [content-standards](./content-standards.md) — 语法白名单与 gate
- 簇模型 [clusters](./clusters.md) — `cluster` 枚举
- 决策记录 `.agents/notes/implemented/2026-08-31-md-data-architecture.md`
