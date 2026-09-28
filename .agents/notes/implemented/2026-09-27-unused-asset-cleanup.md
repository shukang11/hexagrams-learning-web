# Agent Note: 未引用资源清理（YaoLine 组件 + 老类名死样式）

Status: implemented — `bun test` 232 通过、生产构建 86 页通过；产物双向验证（活类保留 / 死类消失）。

## Problem

样式拆分系列收尾后（见 [global-start-css-split](./2026-09-27-global-start-css-split.md)），
登记在 `followups` C1/C2 的「死代码 / 死样式」需实际清理。

**前置要求**：清理必须建立在**产物证据**上，不能靠源码文本猜测——
本仓库此前曾把 `result.astro` 的硬编码演示稿当成"活的"（见 `2026-09-25-web-style-contract-gap.md`）。

## 先纠正我此前三处**错误判断**（重要）

清理前的核查推翻了我之前几轮笔记里的三个结论：

| 我此前的说法 | 实际情况 | 证据 |
|---|---|---|
| `wiki/interactive/*`（含 `YaoSandboxView`）是「死组件」 | **全部在用** | `pages/wiki/[slug].astro` 引入 `mdx-components.ts` 注册 4 个组件；全库有 **2 个 `.mdx` 文件**实际使用 `YaoSandbox` / `HexagramCompare` / `Hexagram`；产物中 `yao-row-btn`（2 页）、`marker-dot`（1 页）确实存在 |
| `index.vV2u-1QM.js`（302KB）是「孤立 chunk」 | **是懒加载依赖** | 它是 `castByTime` 里 `await import("lunar-typescript")` 的产物，产物中形如 `import("./index.vV2u-1QM.js")`，仅在用户选「时间起卦」时按需加载 |
| `followups` C1 说 `/gua` 的 `.pair-card-box` / `.song-chunk` 等是死代码 | **今日仍在用** | 分别在文王筛选、卦序歌伴读、八宫筛选、方阵高亮、搜索复位中 |

**教训**：判断"是否在用"必须查**产物 + 完整引用链**（含 MDX 注册表、动态 import 这类间接路径），
不能只看 `.astro` 里的静态 import。三次误判都是因为搜索口径太窄。

## Decision

### 1. 删除组件 `components/YaoLine.astro`

**双向证据**：
- **源码**：该文件全仓库**零导入**（精确匹配 `from ".../YaoLine"` 与 `import ".../YaoLine"`，无命中）；
- **产物**：构建产物 HTML 中**不存在** `class="yao-line…"`。

其消费方曾是 `global.css` 的 `.yao-line*` 与自身 `<style>`，两者一并清理。

### 2. 删除 `.yao-line*` 6 条规则（`global/10-hexagram-figure.css`）

`.yao-line` / `has-position` / `__position` / `__shape` / `__segment` / `__gap` / `__tag` / `is-moving`。
**保留其设计结论注释**（动爻不叠加 box-shadow 的理由），供后续重建同类组件参考。

### 3. 删除老业务类死样式（owner 裁决 = B：保留通用工具类）

这些是 `components.css`（`sa-*` 原子层）引入**之前**的老类名，已被取代：

| 分片 | 删除的类 | 现行替身 |
|------|---------|---------|
| `04-header-nav` | `.page-header` `.brand` `.brand h1` `.nav` `.nav a` | `.app-navbar` / `.app-brand` / `.app-nav-links`（`Layout.astro`） |
| `05-hero-card` | `.hero*` `.kpi` `.card` `.card-link` `.notice` `.list-clean` `.cta-row` `.grid` | `.sa-card`（`components.css`）；hero/grid 归各页自有类 |
| `06-form-fields` | `.btn*` `.field-grid` `.result-box` `.meta-grid` `.pill` | `.sa-btn` / `.sa-btn--*`（`components/Button.astro`） |
| `07-feedback-pill` | `.history-list*` `.toast` | `/result` 用自有 `.toast-msg`；`.history-list` 随 `/history` 下线失去消费者 |
| `08-format-and-badge` | `.format-preview` `.hexagram-mount` `.moving-*` | `/result` 用 `.prompt-box`；动爻改文字双码 |
| `09-tabs` | `.tabs-nav` | 各页自带 tab 容器类 |
| `12-responsive` | `.brand` `.hero h2` `.nav*` 覆写 | 归各组件/页面的 scoped `<style>` |

**保留（owner 裁决 B）**：`.sr-only`（通用无障碍工具类，属公共 API 而非历史业务类名）、
`.split` / `.section-title` / `.muted` / `.format-picker` / `.tab-btn` / `.tab-panel` / `.hexagram-figure`（均在用）。

### 4. 修复一处被"侥幸"掩盖的契约缺口

删除 `.btn.secondary` 后，`css-contract` 立刻报出：

```
src/pages/result.astro  .secondary
```

排查发现：`result.astro` 有 `<div class="gua-box-card secondary">`，而
`.gua-box-card.secondary` **从未被定义**——它此前能通过门禁，仅仅因为
`global.css` 的 `.btn.secondary` 恰好定义了裸类名 `secondary`（一个与卡片毫无关系的按钮规则）。

**这是门禁的既有假阴性**，被本次清理暴露。修法：在 `result.css` 显式声明
`.gua-box-card.secondary { border-color: var(--sa-line); }`，
与 `.gua-box-card.primary` 形成完整语义对（变卦卡保持中性边，本卦卡用强调边）。

### 5. `public/robots.txt` 保留

未被 HTML 引用，但那是**给爬虫读的**，按约定本就不该出现在页面里。

## 验证

| 层 | 验证 | 结果 |
|----|------|------|
| 源码 | 写前安全断言：保留项确为活类、删除项确非活类 | ✅（该断言实际拦下过我误删 `.section-title`/`.split`/`.muted` 的手写失误） |
| 构建 | `bun test` | 232 pass |
| 构建 | `astro build` | 86 页 |
| **产物** | 14 个"必须保留"探针仍在 + 22 个"必须消失"探针确已消失 + 依赖解析正常 + 无残留 `@import` | ✅ |

## Consequences

- 删除 `components/YaoLine.astro`（33 行）与约 200 行死 CSS。
- `global/` 分片显著瘦身，最大的 `10-hexagram-figure.css` 从 104 → 56 行。
- 修复 `result.astro` 的 `.gua-box-card.secondary` 未定义缺口（门禁假阴性）。
- 修正前述三处误判结论，并更新 `followups` 的 C1/C2 条目。
- 门禁数不变（232），但**覆盖质量提升**（暴露并修掉一个假阴性）。

## Alternatives considered

1. **连 `.sr-only` 一起删**（方案 A）—— 否决（owner 裁决 B）。
   `.sr-only` 是通用无障碍工具类，删掉后写新组件需重新发明。
2. **只登记清单、不实际删除**（方案 C）—— 否决（owner 选了 B）。
3. **顺手删除 `index.vV2u-1QM.js`「孤立 chunk」** —— **否决，且是危险的做法**。
   它是 `castByTime` 的懒加载依赖，删掉会直接破坏「时间起卦」模式。
   （我此前把它误判为孤立 chunk，该死记。）
4. **删除 `wiki/interactive/*`「死组件」** —— **否决**。核查证明它们在用（见上「先纠正」）。
   若按我此前的错误判断动手，会删掉 2 个知识页的交互能力。
5. **保留 `.btn.secondary` 以掩盖 `result.astro` 的报错** —— 否决。
   那是用一条无关规则掩盖真实缺口；正确做法是显式定义 `.gua-box-card.secondary`。

## 后续

- 剩余可做项：
  - `packages/core/src/dimensions.ts`（488 行）：领域内聚，拆分收益有限，暂不动。
  - `components/wiki/interactive/YaoSandboxView.astro`（475 行）：**在用**，可拆样式/脚本
    （⚠️ 其 `KNOWN_NO_SHIFT` 豁免按路径登记，需同步）。
  - `scripts/gua-index/index.ts` 的 `songBanner` 死变量（赋值但不读；纯噪音，零风险可删）。
  - 同文件 `activeSongPairs`：**不要再当作死变量直接删**。它是状态真源未定项，
    已移入 [followups-style-contract](../proposed/2026-09-26-followups-style-contract.md) B4 等待裁决。
- 建议的新门禁方向：把本次的"产物标记令牌 vs CSS 定义"比对固化为断言，
  以便**自动发现**死样式，而不是每次靠人工审计脚本。
