# Agent Note: gua-detail.css 拆分（1398 行 → 12 片 + 聚合入口）

Status: implemented — `bun test` 226 通过、生产构建 86 页通过；产物 CSS 已做顺序等价与选择器存在性双验证。

## Problem

`apps/web/src/styles/gua-detail.css` 达 **1398 行**，是**全库最大单文件**（超过第二名的
`pages/gua/index.astro` 910 行、第三名 `pages/result.astro` 852 行），也是所有源码文件里
唯一「一个文件就是一个页面全部样式」的形态。

这个规模是上一轮 [start-page-split](./2026-09-27-start-page-split.md) 收尾时**已被点名**
的遗留项——原文写：

> `styles/gua-detail.css`（1365 行）是全库最大单文件，且 `styles/` 目前是「全局令牌 + 单页样式」
> 混杂，建议在页面拆分收尾时统一命名/归属约定（如 `styles/pages/*.css`），
> 否则复杂度只是从 `.astro` 搬到了散落的样式文件。

即：**问题不只是「文件大」，而是缺少样式归属约定**。若不先定约定就拆，只会把一个大文件
变成一堆没有规则约束的散文件（复杂度照旧）。故本轮先立约定，再做搬移。

## Decision

### 1. 先立归属约定（写入 `apps/web/AGENTS.md`）

`styles/` 分五类，新增样式先判归属：`tokens.css`（令牌真源）→ `global.css`（基础层）→
`components.css`（跨页组件）→ `styles/<page>.css`（单页专用）→ `styles/pages/<page>/`（单页超过 ~400 行时按内聚分片）。

同时明确 **`<style>` vs 独立 `.css` 的取舍**（默认用 `<style>` 拿 Astro scoped 隔离；
仅当「需被该页多个子组件共享」或「单页样式 > ~400 行」才改独立 `.css`），并把三条分片不变量写死：
顺序即级联、聚合入口只做聚合、**等价性必须看产物而非源码文本**。

### 2. 按内聚分片，`@import` 保持原行序

`gua-detail.css` 退化为**聚合入口**（28 行），实体拆到 `styles/pages/gua-detail/`：

| 分片 | 原行区间 | 行数 | 内容 |
|------|---------|------|------|
| `01-base.css` | 1–27 | 29 | 文件头与原型 token 映射说明 |
| `02-shell.css` | 28–93 | 70 | 页面骨架 + 顶部导航条 + 正文行长 |
| `03-hero.css` | 94–367 | 272 | HERO 全景卡 + 象数柱 + 属性胶囊 + 经文区 |
| `04-teaching-drawer.css` | 368–475 | 112 | 研习教学抽屉（原生 `<dialog>`） |
| `05-sticky-tabs.css` | 476–619 | 147 | 吸顶 TAB 系统 |
| `06-section-card.css` | 620–671 | 56 | 通用区块卡 |
| `07-quad-network.css` | 672–746 | 79 | 四维卦变网络 |
| `08-sandbox.css` | 747–989 | 242 | 爻变沙盒 |
| `09-sequence-chain.css` | 990–1114 | 127 | 序卦因果链 |
| `10-yao-layers.css` | 1115–1243 | 133 | 六爻层析 |
| `11-symbolism.css` | 1244–1389 | 148 | 万物类象 / 断卦要诀 |
| `12-responsive-motion.css` | 1390–EOF | 43 | 移动端收紧 + 动效节流 |

- **入口路径不变**：仍是 `styles/gua-detail.css`，故 `pages/gua/[slug].astro` 的
  `import "../../styles/gua-detail.css"` **未改动**（零调用方改动）。
- **不选 `@layer`**：`@layer` 会改变级联优先级语义（层级顺序凌驾于特异性之上），
  属行为可感知的改动。本轮目标是纯结构整理，故用 `@import` 保序，级联结果与单文件完全一致。
- **不做重排**：严格按原注释分节的行区间切片，不借拆分之机调整任何规则位置。

## 验证（三层，缺一不可）

1. **源码层——顺序等价的机器证明**：
   12 个分片剥掉统一加入的文件头注释后拼接，与原文件比对
   → **35888 字符逐字节一致**。
   （拆分脚本内置断言：区段必须首尾相接、无缝无叠、覆盖全文件，否则拒绝执行。）

2. **构建层**：`bun test` 226 通过；生产构建 86 页通过。
   `container-contract` 与 `css-contract` 均全绿——两个门禁都**按目录递归扫描 `src/**/*.css`**，
   故拆到子目录对它们是透明的。

3. **产物层（关键）**：解析 `dist` 中 `/gua/[slug]` 实际引用的 CSS，断言
   - 产物中**无残留 `@import`**（Astro/Vite 已内联）；
   - 12 个真实选择器 + 3 条媒体查询**全部存在**；
   - 它们的**相对顺序与 baseline 完全一致**。

### 该步曾暴露两个**验证脚本自身**的假阳性（值得记录）

上一轮 note 的教训是「等价性必须看产物」；本轮照做时，产物验证**先红了两次，两次都是脚本的错**：

1. **探针用了只存在于注释里的类名**：第一版探针查 `.quad-grid` / `.sandbox-layout` / `.line-card`，
   报「产物缺失」。实际原文件里这些词**只出现在注释**（「原型 `.quad-grid`」这类说明文字），
   从来不是选择器——`Select-String` 在 baseline 上确认为 **0 处**。是**探针假设错**，不是 CSS 错。
2. **探针忽略了 minify 的空白归一**：`@media (max-width: 900px)` 在产物里是 `@media(max-width:900px)`，
   字面 `indexOf` 必然落空，又误报「媒体查询丢失」。改为对空白不敏感的匹配后通过。
   同理，顺序比较最初把 `global.css` 与 `gua-detail` 两张表**混在一起按 offset 排序**——
   而两张表都各自带 `@media`，跨表比 offset 无意义；收敛到「只取含 gua-detail 特征选择器的那张表」后才成立。

**结论：产物级验证必须先自证探针的有效性**（探针命中的东西确实在源文件里、且格式与产物一致），
否则「红」可能只是探针写错，反而掩盖真实回归、或诱导人把门禁关掉。

## Consequences

- `styles/gua-detail.css`：**1398 → 28 行**（纯聚合）；新增 12 个分片，最大 272 行。
- `styles/` 从「令牌 + 单页样式」混杂，收敛为**五类明确归属**；后续 `result.css` / `gua-index.css`
  等抽取有现成约定可依（这是本轮真正的产出，拆分只是第一个应用）。
- **零调用方改动**：入口路径未变，`pages/gua/[slug].astro` 无需修改。
- 门禁无需改动即自动覆盖新目录（两个契约测试都递归扫 `src/`）。
- 未新增/修改任何 CSS 规则——这是**纯搬移**，行为等价由上述三层验证背书。

## Alternatives considered

1. **直接把 `gua-detail.css` 改名为 `styles/pages/gua-detail.css`（不拆分）** —— 否决。
   只解决「放哪」，没解决「1398 行」本身，等于把上一轮 note 的遗留项原样平移。
2. **用 `@layer` 组织分片** —— 否决。`@layer` 改变级联优先级语义（层序优先于特异性），
   会让「同特异性后写的赢」退化为「层序高者赢」，属行为可感知改动，超出纯结构整理范围。
3. **直接用 CSS nesting / PostCSS 方案重写** —— 否决。收益（少写前缀）远低于风险（全页选择器重写）。
4. **拆成 Astro 组件、用 scoped `<style>` 各自带走样式** —— 否决。`/gua/[slug]` 的子区块
   已是独立 `.astro` 组件（`HeroPanoramic` / `EvolutionSandbox` 等），但 `gua-detail.css` 里的规则
   大量**跨组件选择同一批类名**（`.detail-section` / `.section-head` 被多个区块共用），
   按组件切分会导致同一规则在多处重复或作用域错配。
5. **不加聚合入口，让页面逐个 import 12 个分片** —— 否决。页面 frontmatter 要维护 12 行 import，
   且顺序契约暴露在所有调用方；聚合入口把顺序约束收敛到**一处**。

## 后续

- `pages/result.astro`（852 行：style 439 + script 348）、`pages/gua/index.astro`（910 行：style 416 + script 201）、
  `pages/index.astro`（487 行：style 320）三页可套用本轮约定：样式抽 `styles/<page>.css`（超限则进
  `styles/pages/<page>/`），脚本抽 `scripts/`。
  ⚠️ `gua/index.astro` 的脚本用的是 `<script is:inline>`，抽离前**必须先去掉 `is:inline`**（打包方式会变），属独立评审项。
- `components/.../YaoSandboxView.astro`（475 行：style 333 + script 103）与 `result.astro` 同型，可一并处理。
  → **仍可做，但前提已更正**（2026-09-27）：它**不是死组件**（`wiki/interactive` 的 4 个组件经
  `mdx-components.ts` 注册，被 2 个 `.mdx` 文件实际使用）。详见
  [unused-asset-cleanup](./2026-09-27-unused-asset-cleanup.md)。
  ⚠️ 该组件的样式若抽到独立 `.css`，需同步 `css-contract.test.ts` 里按**文件路径**登记的
  `KNOWN_NO_SHIFT` 豁免项（`.yao-row-btn` / `.active-count`），否则豁免静默失效。
- 本轮的**归属约定已够用**，但 `styles/components.css`（409 行）与 `global.css`（621 行）的边界
  （「通用组件」与「基础层」的分界）尚缺更精确的判据，待有实际冲突时再定。
