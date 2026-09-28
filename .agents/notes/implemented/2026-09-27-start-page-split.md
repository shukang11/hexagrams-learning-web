# Agent Note: 起卦台拆分（start.astro → scripts/start/* + styles/start*.css）

Status: implemented — 脚本与样式均为机械搬家；`bun test` 224 通过、生产构建 87 页通过。

> **事后修正（2026-09-27）**：首版交付时声称「CSS 逐块等价已验证（98 个规则块归一化后 0 差异）」，
> **该验证不充分且有误**。它只比对了**源码文本**，漏掉了 `:global()` 这类**只在编译期生效**的语义差异：
> `:global()` 只在 `.astro` 的 `<style>` 块内被 Astro 剥离；样式抽到独立 `.css` 资产并 frontmatter
> `import` 后，Astro 原样透传，产物中出现 `:global(.x){...}` 属非法选择器，**整条规则被浏览器静默丢弃**。
> 后果：`/start` 四个模式的卦象预览 5 条规则全部失效，爻线高度塔陷。**只剩卦名与动爻文字的
> 「只显示结果、不显示卦象」**——而这恰好落在了「未做真实点击冒烟」（无浏览器自动化）的盲区里。
> 修法：删除 5 处 `:global()`（独立 CSS 本就是全局作用域，裸类名即可）；
> 并新增门禁 `css-contract.test.ts`「独立 .css 资产内不得出现 `:global()`」（已反向验证可拦下）。
> **教训：搬家类重构的等价性判定必须看构建产物，不能只看源码文本。**

## Problem

`apps/web/src/pages/start.astro` 达 1446 行：`<script>` 占 638 行，`<style>` 占 610 行，
模板仅约 380 行。四个起卦模式（铜钱 / 手动排爻 / 数字 / 时间）的逻辑全部堆在一个 `<script>` 里，
且有三处重复实现：

1. **本变对照渲染写了两遍**：`updateManualPreview` 内联拼一遍六爻 HTML，
   `renderHexagramPair` 又拼一遍（仅前缀不同），`clearHexagramPair` 再清一遍。
   任何一处改动都要同步三处，否则手动模式与数字/时间模式的表现会分叉。
2. **「取值 + 容错」样板抄了十几遍**：`document.getElementById("x") as HTMLInputElement | null`。
3. **问事文本 → 跳转链接**的拼装在四个模式里各写一遍。

可读性之外有实际风险：本仓库已发生过「`<script>` 因未声明标识符抛 `ReferenceError`，
整页交互静默失效，而 `bun test` / `astro build` 全绿」的事故
（见 `apps/web/src/link-contract.test.ts` 的说明）。单文件 638 行显著放大了这类漏检面。

## Alternatives considered

- **拆成 Astro 组件（`components/start/*.astro`）**：面板标记拆成组件会改变
  `<style>` 的 scoped 作用域（面板样式目前在页面 `<style>` 里，拆出去的组件拿不到
  `data-astro-cid` 属性选择器），且会动 DOM 结构与 id 归属。收益低于风险，未采纳。
- **沿用 `gua-detail-client.ts` 的 `// @ts-nocheck` + 单函数 + 无类型 config 写法**：
  该文件是全站唯一的脚本抽离先例，但它的写法放弃了类型检查。start.astro 的脚本原本
  已是完整 TS 类型，拆出后保留类型更优。
- **把页面类名统一改为 `sa-cast-` 前缀后再全局化 CSS**：能彻底避免与 `global.css`
  的 `.tab-btn` 冲突，但要改模板约 80 处类名 + 脚本四处 querySelector，
  对一个纯样式整理目标而言风险偏高，未采纳（改用下面的加载顺序保证）。

## Decision

### 脚本：按「模式」缝线拆到 `apps/web/src/scripts/start/`

页面 `<script>` 收敛为 5 行：

| 文件 | 行数 | 职责 |
|------|------|------|
| `index.ts` | 24 | 入口：组装四个模式、共享 `nameOf(id) → 卦名` |
| `dom.ts` | 15 | `byId` / `inputValue` / `LINE_POSITIONS` |
| `hexagram-pair-preview.ts` | 109 | **本变对照的唯一渲染实现**（渲染 / 动爻态 / 空态 / 爻状态文案） |
| `session.ts` | 35 | 问事输入 + `goToResult`（四个模式共用） |
| `tabs.ts` | 37 | Tab 显隐 + `?mode=` 深链读写 |
| `coin-cast.ts` | 189 | 铜钱摇掷 / 撤销 / 一键成卦 / 空格键 |
| `manual-cast.ts` | 66 | 六爻点选 / 随机 / 复位 |
| `number-time-cast.ts` | 161 | 数字与时间起卦（共用取数算式排版） |

- **保留懒加载语义**：重构前 `updateNumberPreview` / `updateTimePreview` 只在
  `switchTab` 切入对应模式时才执行（首屏不跑），避免用户没打开时间面板就发起农历换算。
  拆分后由 `initTabs(onEnter)` 回调承担同一职责，**未改为首屏预计算**。
- **共享渲染接受 `nameOf` 回调注入**：避免 `hexagram-pair-preview` 反向依赖
  `@hlw/data` 的卦名表，保持该模块可独立测试。
- **id 契约不变**：所有元素 id 沿用原样，未改模板。

### 样式：机械拆到 `styles/start.css` + `styles/start-coins.css`

- 铜钱拟物块单独成文件，因为它需要非语义明暗阶（硬编码色）的豁免。
- **验证为逐块等价（已作废，见顶部「事后修正」）**：比对 git HEAD 原 `<style>` 与两个新
  文件的 98 个规则块，归一化后 0 差异。
  ⚠️ 该断言**只对源码文本成立、对产物不成立**：`:global()` 的剥离是编译期行为，
  搬入独立 `.css` 后不再发生。现存的 5 处 `:global()` 已删除，并由 `css-contract.test.ts` 守护。
- 加载方式沿用 `styles/gua-detail.css` 先例：页面 frontmatter `import`（全局、非 scoped）。
  `/start` 的样式表顺序为 `_slug_.css`（含 global.css）→ `start.css`，
  故 start 的卡片式 `.tab-btn` 仍按预期覆盖 global 的下划线式定义（与原 scoped 效果一致）。

## Consequences

- `start.astro` **1446 → 359 行**；新增 8 个脚本模块（636 行）+ 2 个样式文件（541 行）。
- 「本变对照」由三处实现收敛为一处，手动模式与数字/时间模式不再可能分叉。
- **补上了脚本抽离带来的门禁盲区**：`link-contract.test.ts` 的 id 可达性检查原先
  只扫 `.astro` 内的 `<script>`，脚本移入 `.ts` 后不再被覆盖。现已扩展为同时扫
  `scripts/**/*.ts`，并识别四种写法（`getElementById("x")`、`byId("x")`、
  `byId(\`x-${p}\`)` 取前缀、`byId("x-" + p)`），同时支持模板侧的 `${}` 动态 id。
  **该扩展已做反向验证**：注入 `tab-TYPO-${m}` 与 `btn-toss-COIN-typo` 均被拦下，
  还原后通过（避免门禁变成真空绿灯）。
- **铜钱色豁免改为按文件登记**：`HARDCODED_COLOR_EXEMPT_BLOCKS` 从
  `src/pages/start.astro` 改为 `src/styles/start-coins.css`。
  **该块再次迁址时必须同步更新此处，否则豁免静默失效。**
  已反向验证：清空该豁免后 8 个硬编码色全部被报出。
- 未验证项（**已证实造成事故，见顶部「事后修正」**）：无浏览器自动化环境（未装 playwright/puppeteer），
  故**未做真实点击冒烟**，仅验证了构建产物中 CSS/JS 齐备与选择器顺序正确。
  「CSS/JS 齐备」不等于「CSS 选择器能生效」：`:global()` 残留时文件确实齐备、体积正常，
  但规则在浏览器端整条作废。**结论：样式类重构的验收至少需要一次「解析产物 CSS + 匹配注入 DOM」
  的机器校验，不能仅比对源码文本。**
- 硬编码色现状（已部分处理）：
  - **已修**：`.mini-yao-line.moving .seg` 原有的 `box-shadow: 0 0 6px rgba(224, 75, 43, 0.6)` 已删除。
    owner 裁定**不需要动爻光晕效果**：该投影在暗色主题下不跟随 `--sa-accent` 翻转（金线+红光），
    且爻线仅 8px 高、行距 5px，投影会溢出到邻爻并把阴爻中缝框成矩形。动爻仅靠强调色 + 文字标签区分，
    与 `HexagramFigure` 的 `.figure-line.is-shi`（也是 `box-shadow: none`）、
    `prototypes/gua-index.html` 的世爻策略一致。
  - **未修**（超出本次范围，HEAD 即存在）：`start.css` 的 `.tab-btn.active` 里
    `box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15)`、`.opt-box.moving-yin` 选中态的
    `background: rgba(224, 75, 43, 0.1)` 属硬编码色，但 css-contract 只查 hex 字面量，
    `rgba()` 形式仍漏检。属既有门禁缺口，非本次引入。

## 后续（尚未做）

- `pages/gua/index.astro`（803 行）：其 `<script is:inline>` 是自足的 Tab + 筛选 + 搜索状态机，
  可抽到 `scripts/gua-index-client.ts`，但**必须先去掉 `is:inline`** 才能 `import`，
  是个行为可感知的改动（打包方式变化），需单独评审。
  → **已完成**（2026-09-27）：拆为 `styles/gua-index.css`（415 行）+
  `scripts/gua-index/index.ts`（228 行），页面 911 → 298 行；`is:inline` 已去掉，
  并同步改用 `readyState` 守卫；`KNOWN_NO_SHIFT` 三条豁免已迁址。
  详见 [2026-09-27-gua-index-split.md](./2026-09-27-gua-index-split.md)。
- `pages/result.astro`（843 行）、`pages/history.astro`（559 行）、`pages/index.astro`（487 行）。
  → **`result.astro` 已完成**（2026-09-27）：拆为 `styles/result.css`（438 行）+
  `scripts/result/index.ts`（347 行），页面 924 → 139 行；同步扩展了按路径读文件的
  `result-contract.test.ts`。详见 [2026-09-27-result-page-split.md](./2026-09-27-result-page-split.md)。
  → **`index.astro` 已完成**（2026-09-27）：拆为 `styles/index.css`（319 行）+
  `scripts/home/index.ts`（60 行），页面 515 → 155 行；新增 `lib/home-contract.test.ts`。
  详见 [2026-09-27-index-page-split.md](./2026-09-27-index-page-split.md)。
  `history.astro` 已归档下线，不动。
- `styles/gua-detail.css`（1365 行）是全库最大单文件，且 `styles/` 目前是
  「全局令牌 + 单页样式」混杂，建议在页面拆分收尾时统一命名/归属约定（如 `styles/pages/*.css`），
  否则复杂度只是从 `.astro` 搬到了散落的样式文件。
  → **已完成**（2026-09-27）：归属约定已写入 `apps/web/AGENTS.md`（`styles/` 分五类）；
  `gua-detail.css` 拆为 12 片 + 聚合入口（1398 → 28 行），入口路径不变、零调用方改动。
  详见 [2026-09-27-gua-detail-css-split.md](./2026-09-27-gua-detail-css-split.md)。
