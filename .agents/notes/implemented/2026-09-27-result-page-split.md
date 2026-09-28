# Agent Note: result.astro 拆分（924 行 → 139 行 + result.css + scripts/result/）

Status: implemented — `bun test` 226 通过、生产构建 86 页通过；产物 JS/CSS 已双验证，契约断言已做反向验证。

## Problem

`apps/web/src/pages/result.astro` 达 **924 行**，是**全站最大的交互页**，也是上一轮
[start-page-split](./2026-09-27-start-page-split.md)「后续（尚未做）」清单里点名的第二个目标：

> - `pages/result.astro`（843 行）、`pages/history.astro`（559 行）、`pages/index.astro`（487 行）。

内部构成（实测）：frontmatter 18 + 模板 115 + **`<style>` 440** + **`<script>` 349**。
样式与脚本各占约 1/3，模板只有 1/8 —— 典型的「页面文件被样式和逻辑淹没」。

另外两页同型但本轮不做：`pages/gua/index.astro`（910 行）、`pages/index.astro`（487 行）。

## Decision

### 1. 样式 → `styles/result.css`；脚本 → `scripts/result/index.ts`

沿用上一轮 [gua-detail-css-split](./2026-09-27-gua-detail-css-split.md) 立的归属约定：

| 去向 | 依据（`apps/web/AGENTS.md`「样式归属与拆分约定」） |
|------|------|
| `styles/result.css` | 单页专用样式；原 `<style>` 440 行 > ~400 行阈值，故不留在页内 |
| `scripts/result/index.ts` | 页面脚本抽离，沿用 `scripts/start/` 先例 |

`result.astro` 收敛为 **139 行**：文档头 + 模板 + 3 行 import + 5 行 `<script>` 包装。

### 2. 关键技术判断

- **`:global()` 风险评估**：`result.astro` 的 `<style>` 内 `:global()` 计数为 **0**，
  故搬入独立 `.css` 无语义损失（这是上一轮 `/start` 塌陷事故的根因，必须先量）。
- **`<script>` 保持「打包」语义**：原 `<script>` 未带 `is:inline`，本身已是 Vite 打包的模块
  （内含 `import`）。抽离后页面写 `<script>import "../scripts/result/index";</script>`，
  **打包方式不变**。这点与 `gua/index.astro` 相反——后者是 `is:inline`，抽离前必须先去掉，
  属行为可感知改动，故本轮不碰（见「后续」）。
- **相对导入深度改写**：脚本从 `pages/` 移到 `scripts/result/`，相对基准变化，
  `../lib/x` → `../../lib/x`（`@hlw/core` 是包名，不受影响）。
  拆分脚本内置断言：改写后若仍有指向上一层的 `../lib|components|scripts` 残留则拒绝执行。

### 3. 必须同步修改的门禁

**`lib/result-contract.test.ts` 是按文件路径读 `pages/result.astro` 的**——脚本搬走后，
该断言会读到一个「已无脚本内容」的页面，**退化为真空绿灯**。故改为扫描**两处**：

- 页面模板本身（`onclick` / 原型死链只能写在 markup 上）
- `scripts/result/index.ts`（`alert` / `saveHistory` 契约的真实所在）

并在源码注释里写明「为何要扫两处」，防止后人把它改回单文件扫描。

## 验证（四层）

| 层 | 验证 | 结果 |
|----|------|------|
| 源码 | 搬移后脚本正文 vs 原 `<script>` 正文 | **347 行逐字节一致**（仅 import 相对路径按规则改写） |
| 源码 | 留档暂停标记存活（`本地留档：⏸️ 暂停中` / `saveHistory`） | ✅ 均在 |
| 构建 | `bun test` + `astro build` | 226 pass / 86 页 |
| **产物** | `/result/index.html` 实际引用的 CSS/JS：13 个 CSS 探针 + 7 个 JS 探针全命中、产物 JS 无 `alert(`、HTML 无残留 `import` | ✅ |

### 契约断言的反向验证（防真空绿灯）

改门禁最大的风险是「改完变绿了，但那是因为它不再检查任何东西」。
故对更新后的 `result-contract` 注入三种违规形态，确认**仍会变红**：

| 注入 | 期望 | 实测 |
|------|------|------|
| 在 `showToast` 内加 `alert(text)` | 被拦下 | ✅ 被拦下 |
| 在脚本里写 `onclick="foo()"` 模板串 | 被拦下 | ✅ 被拦下 |
| 恢复 `await saveHistory(result)` 但忘删暂停标记 | 被拦下（两态必须一致） | ✅ 被拦下 |

三种均被精确拦下，且**还原后回到全绿**（证明注入是干净可逆的）。
这是上一轮 note「门禁扩展必须做反向验证」的延续。

## Consequences

- `pages/result.astro`：**924 → 139 行**；新增 `styles/result.css`（438 行）、`scripts/result/index.ts`（347 行）。
- **`result-contract.test.ts` 覆盖范围扩大**：现在同时守护页面模板与脚本模块
  （此前只覆盖页面文件内的脚本文本）。
- 样式与脚本的归属从此与本仓库约定一致，`styles/` 不再混入页面 `<style>` 的超大块。
- **未新增/修改任何 CSS 规则或脚本逻辑**——纯搬移（唯一的非搬移改动是 import 相对路径）。

## Alternatives considered

1. **脚本留在页内、只抽样式** —— 否决。349 行脚本 + 440 行样式仍会让页面文件 500+ 行；
   且 `scripts/start/` 已有脚本抽离先例，不统一反而制造第二种形态。
2. **把脚本拆成多个模块（如 `render.ts` / `events.ts` / `init.ts`）** —— 否决（本轮）。
   该脚本是一个**自足的单页控制器**，函数间通过 4 个模块级可变状态
   （`currentResult` / `primaryDetail` / `changedDetail` / `currentFormat`）耦合；
   强行按「渲染/事件」切开需要引入显式状态容器，属**行为可感知的逻辑重构**，
   与「纯结构整理」目标不符。若日后要拆，应作为独立任务单独评审。
3. **样式与脚本都抽，但用 Astro 组件承载** —— 否决。会改变 `<style>` 的 scoped 作用域
   与 DOM 结构归属，收益低于风险（同 `start-page-split` 的裁决）。
4. **拆完不改 `result-contract.test.ts`** —— 否决。会留下真空绿灯（见 Decision 3）。

## 后续

- `pages/gua/index.astro`（910 行：style 416 + script 201）
  ⚠️ 其脚本是 **`<script is:inline>`**，抽离前**必须先去掉 `is:inline`**（打包方式会变），属独立评审项。
  另：该文件的 `KNOWN_NO_SHIFT` 豁免项（`.lens-tab-btn` / `.filter-chip` / `.advanced-toggle-label`）
  按**文件路径**登记在 `css-contract.test.ts`，样式抽到 `styles/gua-index.css` 时**必须同步改路径**，否则豁免静默失效。
- `pages/index.astro`（487 行：style 320）。
- `components/wiki/interactive/YaoSandboxView.astro`（475 行：style 333 + script 103）与本次同型，可一并处理。
  → **仍可做，但前提已更正**（2026-09-27）：它**不是死组件**（见
  [unused-asset-cleanup](./2026-09-27-unused-asset-cleanup.md)）。
  ⚠️ 同样有按路径登记的 `KNOWN_NO_SHIFT` 豁免（`.yao-row-btn` / `.active-count`）需同步。
- `pages-archived/history.astro`（570 行）：已下线归档，**不动**（`walk()` 已按 `-archived` 后缀跳过门禁扫描）。
