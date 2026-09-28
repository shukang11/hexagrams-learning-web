# Agent Note: gua/index.astro 拆分（911 行 → 298 行，去掉 is:inline）

Status: implemented — `bun test` **232** 通过（新增 3 条 /gua 契约）、生产构建 86 页通过；
源码/产物双层验证 + 门禁反向验证均通过。

## Problem

`apps/web/src/pages/gua/index.astro` 达 **911 行**，是拆分系列里**最复杂、风险最高**的一页，
被前两轮笔记连续标记为「抽离前必须先去掉 `is:inline`，属独立评审项」：

| 构成 | 行数 |
|------|------|
| frontmatter | 118 |
| 模板 | 170 |
| **`<script is:inline>`** | **201** |
| **`<style>`** | **416** |

## Decision

### 1. 样式 → `styles/gua-index.css`（416 行，逐字搬移）

沿用既定归属约定。`:global()` 计数为 **0**，搬入独立 `.css` 无语义风险。

### 2. 脚本 → `scripts/gua-index/index.ts`，**去掉 `is:inline`**（本轮唯一的行为可感知改动）

这是本仓库唯一一次「脚本打包方式改变」的重构，故单列说明。

**原语义**：`is:inline` = 不转换、不打包，按书写位置**立即执行**。
脚本把全部逻辑包在裸监听里：

```js
document.addEventListener("DOMContentLoaded", () => { /* 全部逻辑 */ });
```

它成立，靠的是「立即执行 → 此刻事件尚未触发」。

**改后语义**：脚本成为**打包模块**（`type="module"`，defer）。
按 HTML 规范，deferred module 在文档解析完成后、**`DOMContentLoaded` 之前**求值，
故裸监听**仍会触发**——但这属于**依赖规范时序**的脆弱假设。

**故同步改用 `readyState` 守卫**（与 `scripts/start`、`scripts/result` 一致）：

```js
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGuaIndexPage);
} else {
  initGuaIndexPage();
}
```

**行为等价性**：模块本身已 defer（执行时 DOM 就绪），故「直接执行」与「在 DOMContentLoaded 回调里执行」等价；
且正是这一守卫消除了「事件可能已触发」的假设。

> 备选方案 A（只抽样式、脚本不动）被否决：页面上仍有 201 行 `is:inline` 脚本，问题只解决一半；
> 且该形态与本仓库其余三个脚本（start/result/home）不一致。
> 备选方案 B（去 `is:inline` 但保留裸监听）被否决：靠规范时序兜底，属脆弱写法。

### 3. 同步迁移 `KNOWN_NO_SHIFT` 豁免路径（**必做，否则豁免静默失效**）

`css-contract.test.ts` 的横向交互项豁免清单**按文件路径**登记。`.lens-tab-btn` /
`.filter-chip` / `.advanced-toggle-label` 三条随之从 `src/pages/gua/index.astro` 迁至
`src/styles/gua-index.css`，并在清单里写明「再次迁址必须同步」。

**已反向验证该豁免是承重的**（不是陈货）：删掉 `.lens-tab-btn` 那一条后，门禁立即报出

```
src/styles/gua-index.css:168  .lens-tab-btn.active → font-weight: 700
```

（该规则确为横向 flex 容器 `.lens-tab-row` 的子项，`isInRow` 实测返回 `true`。）

### 4. 顺手清掉 `pages/start.astro` 的孤立 `</style>`

上一轮 `start.astro` 拆分遗留了一个**无配对开标签**的 `</style>`（原 L394）。
本次一并删除。已全量核对：其它页面 `<style>`/`</style>` 均配对。

## 验证（六项）

| 层 | 验证 | 结果 |
|----|------|------|
| 源码 | 样式 vs 原 `<style>` | **415 行逐字节一致** |
| 源码 | 脚本函数体 vs 原 `<script>` 内层体（逆向还原缩进后） | **198 行逐字节一致** |
| 源码 | 包装形态（导出名 / readyState 守卫 / 无裸监听） | ✅ |
| 构建 | `bun test` + `astro build` | 232 pass / 86 页 |
| **产物** | 16 个脚本标志串 + 5 个样式探针（内联与外链合并检索）、无 `is:inline` 残留 | ✅ |
| 门禁反向 | 见下 | ✅ |

### 新门禁 `lib/gua-index-contract.test.ts`（3 条断言）

1. 页面**不得**再带 `is:inline`，且必须 `import { initGuaIndexPage }` **并显式调用**；❗
2. 脚本模块必须含 `readyState` 守卫，且**不得**退回「裸 `DOMContentLoaded` 直包全体」；
3. 产物 HTML 的可执行 JS（内联 + 外链合并）含四类视图/搜索/卦序歌的标志串。

**反向验证**（4 种违规形态全部被拦下，还原后回绿）：

| 注入 | 结果 |
|------|------|
| 页面退回 `<script is:inline>` | ✅ 被拦下 |
| 删掉 `initGuaIndexPage()` 调用 | ✅ 被拦下 |
| 脚本改回裸 `DOMContentLoaded` 直包函数体 | ✅ 被拦下 |
| 删掉 `readyState` 守卫 | ✅ 被拦下 |

另单独验证：在 `scripts/gua-index/index.ts` 注入不存在的 id，`link-contract` 精确报出
`src/scripts/gua-index/index.ts:36`——确认脚本抽离后 id 可达性门禁**确实覆盖新文件**（非盲区）。

## 过程中一个值得记录的**假绿**（我自己的操作失误）

迁移豁免路径后，我按惯例「删掉豁免看是否变红」来自证承重，**第一次却显示通过**，
一度以为豁免是陈货。实际是**我的替换字符串与文件里的缩进不匹配**（我按 6 空格写，
实际是 6 空格 + 具体内容差异），替换根本没生效——于是「没改任何东西 → 当然通过」。
用精确串重做后立刻报红（见 Decision 3）。

**教训**：反向验证不仅要「注入违规」，还要**确认注入真的生效**。
否则「注入没生效」会被误读成「门禁没约束力」，进而可能诱导人去删掉一条本来有效的豁免。
这与 `index-page-split` 的教训同源——**验证动作本身也需要被验证**。

## Consequences

- `pages/gua/index.astro`：**911 → 298 行**；新增 `styles/gua-index.css`（415 行）、
  `scripts/gua-index/index.ts`（228 行）、`lib/gua-index-contract.test.ts`（3 条断言）。
- **本轮是唯一改变脚本打包方式的重构**，已用 `readyState` 守卫消除时序脆弱性，
  并由门禁钉死不允许退回 `is:inline` / 裸监听。
- `KNOWN_NO_SHIFT` 三条豁免完成路径迁移，且经反向验证确认承重。
- `pages/start.astro` 的孤立 `</style>` 已清除。
- 门禁总数 229 → **232**。

## Alternatives considered

1. **只抽样式、脚本保留 `is:inline`** —— 否决。问题只解决一半，且与其余三个脚本形态不一致。
2. **去 `is:inline` 但保留裸 `DOMContentLoaded`** —— 否决。依赖「module 先于事件触发」的规范时序，
   脆弱；仓库其余脚本已用 `readyState` 守卫，应统一。
3. **脚本拆成多个模块**（Tab / 筛选 / 搜索 / 卦序歌）—— 否决。各功能通过共享的
   DOM 查询结果与 `currentLens` / `activeSongPairs` 状态耦合，属**行为可感知的逻辑重构**，
   超出「结构整理」范围；如需拆分应独立立项。
4. **顺手删掉 `songBanner` / `activeSongPairs` 两处死变量** —— **未做**。
   `songBanner`（L52）确实是「查询但从不读取」的纯噪音，删它零风险；但 `activeSongPairs`（L42/165/190）
   **不是同一回事**：它是「当前聚焦哪几句诗」这个状态的**第三份、无人读的副本**（另两份是局部变量
   `targetPairs` 与 DOM class `.song-focused`），删它等于**裁决状态真源**，而非删除无用语句。
   两者已拆开登记（C1b / B4，见 [followups-style-contract](../proposed/2026-09-26-followups-style-contract.md)），
   本轮目标是纯结构整理，均未动手。
5. **改名为 `initGuaIndexClient`** —— 否决。与 `initStartPage` / `initHomePage` 的
   `init<Page>Page` 命名保持一致。

## 后续

- 剩余可做：`components/wiki/interactive/YaoSandboxView.astro`（475 行：style 333 + script 103）。
  ⚠️ 同样有**按路径登记**的 `KNOWN_NO_SHIFT` 豁免（`.yao-row-btn` / `.active-count`）需同步；
  且它全站未被引用（87 个产物中均无），属「死组件」，去留需先裁决。
  → **更正（2026-09-27，后续清理轮次）**：该结论**错误**。实测
  `pages/wiki/[slug].astro` 引入 `mdx-components.ts` 注册了 4 个交互组件，
  且全库有 **2 个 `.mdx` 文件**实际使用它们（产物中 `yao-row-btn` 见 2 页、`marker-dot` 见 1 页）。
  **它们都在用，不可删。** 详见 [unused-asset-cleanup](./2026-09-27-unused-asset-cleanup.md)。
- `styles/global.css`（621 行）/ `styles/start.css`（483 行）可按 `gua-detail.css` 的分片法整理。
  → **已完成**（2026-09-27）：分别拆为 `styles/global/`（14 片）与 `styles/pages/start/`（9 片）。
- 死代码清理候选：`scripts/gua-index/index.ts` 的 `songBanner`（C1b，纯噪音，零风险可删）
  与 `activeSongPairs`（**B4，状态真源未定，勿随手删**——删它前需先裁决真源）。
- 独立问题（非本轮引入）：`dist/_astro/index.vV2u-1QM.js`（302KB, lunar-typescript）无任何 HTML 引用。
  → **更正（2026-09-27）**：它不是尸骸，而是 `castByTime` 中 `await import("lunar-typescript")`
  的**懒加载产物**，仅在用户选「时间起卦」时按需加载。**不可删。**
