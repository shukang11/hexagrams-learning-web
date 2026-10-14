# Agent Note: 页面与样式拆分轮次（6 个目标，按同一约定）

Status: implemented — 六个超大页面/样式文件按同一约定拆分；等价性判定一律看构建产物。**本轮最值钱的产出不是拆分，是六轮共同暴露的五个「验证自身」的缺陷。**

## Problem

两处结构问题：

1. **`styles/` 是「全局令牌 + 单页样式」混杂**，没有归属约定。
2. **`pages/` 下 6 个文件把模板、样式、逻辑堆在一处**：`start.astro` 1446 行、`result.astro` 924 行、`gua/index.astro` 911 行、`index.astro` 515 行；样式侧 `gua-detail.css` 1398 行（全库最大单文件）、`global.css` 621 行、`start.css` 483 行。

风险不止可读性。本仓库已发生过「`<script>` 因未声明标识符抛 `ReferenceError`，整页交互静默失效，而 `bun test` 与生产构建**全绿**」的事故（见 `apps/web/src/link-contract.test.ts` 的说明）。单文件 600+ 行显著放大了这类漏检面。

**但更缺的是判据**：拆分在名义上是「机械搬移」，可没有任何现成手段能证明搬移等价。这一点在六轮里反复咬人——见 Consequences A，那才是本轮的真正产出。

## Alternatives considered

1. **拆成 Astro 组件（各带 scoped `<style>`）** —— 否决。会改变 `<style>` 的 scoped 作用域（拆出去的组件拿不到 `data-astro-cid` 属性选择器），并动 DOM 结构与 id 归属；收益低于风险。
2. **用 `@layer` 组织分片** —— 否决。`@layer` 让层序凌驾于特异性之上，属行为可感知的级联语义改动，超出纯结构整理范围。
3. **只改名不拆分（如 `gua-detail.css` → `styles/pages/gua-detail.css`）** —— 否决。只解决「放哪」，没解决行数本身，等于把遗留项原样平移。
4. **用 CSS nesting / PostCSS 重写** —— 否决。收益（少写前缀）远低于风险（全页选择器重写）。
5. **把脚本按「渲染 / 事件 / init」拆成多模块** —— 否决（多轮重复结论）。这些脚本是靠模块级可变状态（`currentResult` / `currentLens` / `activeSongPairs` 等）耦合的自足单页控制器，强拆需引入显式状态容器，属**逻辑重构**而非结构整理；若要做应独立立项。
6. **只抽样式、脚本留页内** —— 否决。制造第二种形态，与 `scripts/start`、`scripts/result`、`scripts/home` 既有先例不一致。
7. **不加聚合入口，让页面逐个 import 分片** —— 否决。页面 frontmatter 要维护十几行 import，顺序契约暴露在所有调用方；聚合入口把顺序约束收敛到一处。
8. **产物门禁只扫 `_astro/*.js`** —— **正是本轮踩的坑**，见 Consequences A-2。

## Decision

### 1. 先立样式归属约定（写入 `apps/web/AGENTS.md`）

`styles/` 分五类，新增样式先判归属：`tokens.css`（令牌真源）→ `global.css`（基础层）→ `components.css`（跨页组件）→ `styles/<page>.css`（单页专用）→ `styles/pages/<page>/`（单页超过约 400 行时按内聚分片）。

同时明确 **`<style>` vs 独立 `.css` 的取舍**：默认用 `<style>` 拿 scoped 隔离；仅当「需被该页多个子组件共享」或「单页样式 > 约 400 行」才改独立 `.css`。

三条分片不变量：**顺序即级联**、**聚合入口只做聚合**、**等价性必须看产物而非源码文本**。

### 2. 涉及范围（6 个目标）

| 目标 | 前 → 后 | 产物 |
|------|---------|------|
| `pages/start.astro` | 1446 → 359 行 | `scripts/start/*`（8 模块 636 行）+ `styles/start.css`、`styles/start-coins.css`（541 行） |
| `pages/gua/index.astro` | 911 → 298 行 | `styles/gua-index.css`（415 行）+ `scripts/gua-index/index.ts`（228 行） |
| `pages/result.astro` | 924 → 139 行 | `styles/result.css`（438 行）+ `scripts/result/index.ts`（347 行） |
| `pages/index.astro` | 515 → 155 行 | `styles/index.css`（319 行）+ `scripts/home/index.ts`（60 行） |
| `styles/gua-detail.css` | 1398 → 28 行 | `styles/pages/gua-detail/`（12 片，最大 272 行） |
| `styles/global.css` + `start.css` | 621+483 → 20+15 行 | `styles/global/`（14 片）、`styles/pages/start/`（9 片） |

`gua-detail.css` 与 `global.css` / `start.css` 的**入口路径均未变**，故调用方零改动。

### 3. 脚本抽离形态（统一）

导出 `init<Page>Page()` 由页面显式调用，模块内用 `readyState` 守卫代替裸 `DOMContentLoaded` 直包全体；**禁止**退回纯副作用导入 `import "../scripts/x"`（其产出依赖打包器对顶层副作用的保留策略，是不稳定的隐式契约）。

`gua/index.astro` 是**唯一一次改变脚本打包方式的重构**（去掉 `<script is:inline>`）：`is:inline` 原语义是「立即执行」，它成立靠的是「此刻 `DOMContentLoaded` 尚未触发」；改为打包模块后变为依赖规范时序的脆弱假设，故同步改用 `readyState` 守卫。

## Consequences

### A. 六轮共同暴露的「验证的元问题」（**本轮最值钱的产出**）

这五条都不是拆分本身的问题，而是**验证手段自身的问题**。它们比拆分结论更可迁移：

1. **只比源码文本不够。** `:global()` 只在 `.astro` 的 `<style>` 块内被剥离；样式抽成独立 `.css` 后原样透传，产物里 `:global(.x){...}` 属非法选择器，**整条规则被浏览器静默丢弃**。后果：`/start` 四个模式的卦象预览 5 条规则全失效（只剩卦名与动爻文字）。而首版交付曾声称「98 个规则块归一化后 0 差异」——**那个断言只对源码文本成立**。
   → 已收敛为门禁（`css-contract.test.ts`「独立 `.css` 资产内不得出现 `:global()`」）并进 `AGENTS.md` §5 第 1 条。

2. **探针的检索口径本身就是结论的一部分。** 产物验证曾报「首页脚本丢失」：`dist/index.html` 与 `_astro/*.js` 都找不到首页标志串。真相是 **Astro 会内联小体积页面脚本**——43 行的首页脚本内联进 HTML，不产出独立文件；而 347/638 行的 result/start 脚本才外链。验证脚本只扫 `_astro/*.js`，于是误报。**「找不到独立文件」不等于「脚本没进产物」。** 该门禁后来特意把「内联与外链一视同仁」写进断言与注释。

3. **验证动作本身也需要被验证。** 迁移豁免路径后按惯例「删掉豁免看是否变红」来自证承重，**第一次却显示通过**，一度以为豁免是陈货。实际是**替换字符串与文件的缩进不匹配**，替换根本没生效——「没改任何东西 → 当然通过」。后果可能更坏的方向是：**误读成「门禁没约束力」，进而诱导人去删掉一条本来有效的豁免。**

4. **产物级验证必须先自证探针的有效性。** 同一轮里探针错了两次：① 探针用了 `.quad-grid` / `.sandbox-layout` 等类名，而这些词**只出现在注释里**，从来不是选择器（baseline 实测 0 处）；② 探针用字面 `indexOf` 匹配 `@media (max-width: 900px)`，而产物已 minify 成 `@media(max-width:900px)`，必然落空。**否则「红」可能只是探针写错，反而掩盖真实回归、或诱导人把门禁关掉。**

5. **「拼接等价」不等于「每片合法」。** 首版分片边界把 `@media (max-width: 900px) {` 的**开括号行**留在了 `11-footer-focus.css`，规则体落在 `12-responsive.css`。后果极具教育性：**源码拼接逐字节等价——源码级验证通过了**；但**构建直接失败**（`postcss-import: .../11-footer-focus.css: Unclosed block`）。修法除改边界外，在拆分脚本里新增「每片剥离注释后花括号计数相等」断言。
   → **结构切分类重构必须断言每个产物的局部合法性，而不只是整体的等价性。**

顺带一条同类：**门禁会退化为真空绿灯**。`result-contract.test.ts` 按文件路径读 `pages/result.astro`，脚本搬走后它会读到「已无脚本内容」的页面——断言还在跑，但什么都不查了。故改为扫描两处（页面模板 + `scripts/result/index.ts`）并在注释里写明理由。那次改动另做了三种违规注入的反向验证。

### B. 静默失效类风险（本轮反复出现，且**都不报错**）

- `:global()` 的编译期语义差异（已加门禁）。
- **入口挪进子目录后 `@import` 路径失效**：`global.css` 顶部 `@import "./tokens.css"` 在分片挪入 `styles/global/` 后解析不到。CSS 的 `@import` 失败是**静默的**，表现为「整站样式突然没颜色」。故对分片正文统一做 `./` → `../` 修正。
- **按文件路径登记的豁免迁址后静默失效**：`css-contract.test.ts` 的 `KNOWN_NO_SHIFT` 与 `HARDCODED_COLOR_EXEMPT_BLOCKS` 都按路径登记，样式抽走后必须同步（本轮涉及 `.lens-tab-btn` / `.filter-chip` / `.advanced-toggle-label` 等多条）。清单里已写明「再次迁址必须同步」。

### C. 形态后果

- 六个目标全部收敛；`styles/` 目录结构完全统一，无 400 行以上的非分片文件。
- 门禁总数 226 → 232；多处门禁的覆盖范围被扩大（`link-contract` 扩展为同时扫 `scripts/**/*.ts` 并识别四种取值写法；`result-contract` 扩为两处扫描；`container-contract` 的真源路径更新到分片**并新增「该分片确实被聚合入口 `@import`」检查**——约束未削弱，反而多了一条）。
- 新增门禁：`lib/gua-index-contract.test.ts`、`lib/home-contract.test.ts`（各 3 条断言）。
- **未新增或修改任何 CSS 规则与脚本逻辑**（唯一的非搬移改动是 `@import` 相对路径与 import 深度改写）。

### D. 已被推翻的结论（保留在此，防复发）

- ❌「`YaoSandboxView.astro` 是死组件，可删」→ **错**。它经 `pages/wiki/[slug].astro` 的 `mdx-components.ts` 注册，且全库有 3 个 `.mdx` 实际使用（产物中 `yao-row-btn` 见 2 页）。
- ❌「`index.vV2u-1QM.js`（302KB，lunar-typescript）是尸骸」→ **错**。它是 `castByTime` 中 `await import("lunar-typescript")` 的**懒加载产物**，仅在用户选「时间起卦」时按需加载，**不可删**。
- ❌「`activeSongPairs` 是纯噪音、可随手删」→ **错**。它是「当前聚焦哪几句诗」这个状态的第三份无人读的副本（另两份是局部变量 `targetPairs` 与 DOM class `.song-focused`），删它等于**裁决状态真源**。真正零风险的只有 `songBanner`。

## 后续（仍未做）

- **死样式清理**：`global.css` 里已被 `sa-*` 原子层取代的老类名（`.card` / `.btn` / `.field-grid` / `.kpi` / `.sr-only` 等），以及死组件 `YaoLine.astro` 的 `.yao-line*` 全族。删除属行为可感知改动，超出结构整理范围，应独立立项；清理前须先裁决 `YaoLine.astro` 去留。
- **`components.css` 与 `global.css` 的边界判据**尚不精确（「通用组件」与「基础层」的分界），待出现实际冲突时再定。
- 硬编码色门禁仍有缺口：`css-contract` 只查 hex 字面量，`rgba()` 形式漏检（`start.css` 的 `.tab-btn.active`、`.opt-box.moving-yin` 选中态属既有缺口，非本轮引入）。
