# Agent Note: index.astro 拆分（515 行 → 155 行 + index.css + scripts/home/）

Status: implemented — `bun test` **229** 通过（新增 3 条首页契约）、生产构建 86 页通过；
产物 HTML 已按「内联与外链一视同仁」验证，新门禁已做反向验证。

## Problem

`apps/web/src/pages/index.astro` 达 **515 行**，是 [start-page-split](./2026-09-27-start-page-split.md)
「后续（尚未做）」清单里的第三个目标。内部构成：frontmatter 6 + 模板 143 + **`<style>` 321** + **`<script>` 43**。

与前两轮（`gua-detail.css` 1398 行、`result.astro` 924 行）不同，本页体量小得多，
**问题主要是样式**（321 行占 62%），脚本只有 43 行。

## Decision

沿用 [gua-detail-css-split](./2026-09-27-gua-detail-css-split.md) 立的归属约定：

| 去向 | 依据 |
|------|------|
| `styles/index.css`（319 行） | 单页专用样式；321 行接近 ~400 行阈值，按约定抽为独立文件 |
| `scripts/home/index.ts`（60 行） | 页面脚本抽离，沿用 `scripts/start/`、`scripts/result/` 先例 |

`index.astro` 收敛为 **155 行**。

### 脚本改为导出 `initHomePage()` 供页面显式调用

原脚本的全部逻辑包在 `document.addEventListener("DOMContentLoaded", …)` 里，
**模块顶层没有任何可观测语句**。抽成独立模块后，这种「只声明、不执行」的形态
产出与否会取决于打包策略的细节。故改为：

- `scripts/home/index.ts` 导出 `initHomePage()`
- 页面 `<script>` 显式 `import { initHomePage } … ; initHomePage();`

与 `scripts/start/index.ts` 的 `initStartPage()` 形态一致。

**行为等价**：原实现把绑定放在 `DOMContentLoaded` 回调里；本模块由
`<script type="module">` 加载，模块脚本天然延迟到 DOM 解析完才执行（defer 语义），
故直接在 `initHomePage()` 内绑定等价，不会漏掉元素。

## 本轮最重要的产出：一个**验证陷阱**及其门禁

拆分过程中，产物验证**先报了一次「脚本丢失」的假阳性**，排查后得到一个可复用的结论：

### 现象

`dist/index.html` 里找不到任何 `index.astro_astro_type_script_*.js`，
搜遍 `_astro/*.js` 也没有 `btn-home-start` / `home-question-input`。

### 真相：Astro 会**内联**小体积页面脚本

| 页面 | 页面脚本形态 |
|------|-------------|
| `/result`（347 行脚本） | 外链 `_astro/result.astro_astro_type_script_*.js`（8.8KB） |
| `/start`（638 行脚本） | 外链 `_astro/start.astro_astro_type_script_*.js`（22KB） |
| **`/`（43 行脚本）** | **内联 `<script type="module">…</script>`**，无独立文件 |

即：**首页脚本一直都在，只是不产出独立 `.js` 文件**。
验证脚本只扫 `_astro/*.js`，因此误报。

### 排查中另两次**我自己**的判断错误（值得记录）

1. **误判「首页脚本从未生效」**：一度用「`_astro/*.js` 无首页标志串」推出「HEAD 版也没生效」。
   实际上把 HEAD 版本单独构建后确认：**HEAD 的首页脚本以内联形式存在于 HTML 中，功能完好**。
   是我先前的检索口径（只搜 `.js` 文件）导致的错误结论。**该错误结论一度写进了代码注释，已修正。**
2. **误判「缺显式调用导致被摇掉」**：曾假设 `<script>import "../scripts/home/index";</script>`
   这种纯副作用导入会被 tree-shake。实测：加不加 `console.log`、显式调用与否，
   **产物形态相同**（都内联）。真正原因只是「不产出独立文件」，与 tree-shaking 无关。

**教训（承接 start-page-split 的「等价性必须看产物」）**：
产物级验证不仅要看产物，还要**按产物实际的组织形态去查**——
「找不到独立文件」不等于「脚本没进产物」，也可能只是被内联了。
探针的**检索口径本身就是结论的一部分**，口径错了，红与绿都无意义。

## 验证（四层）

| 层 | 验证 | 结果 |
|----|------|------|
| 源码 | 脚本正文 vs 原 `<script>` 正文 | **41 行逐字节一致** |
| 源码 | 样式正文 vs 原 `<style>` 正文 | **319 行逐字节一致** |
| 构建 | `bun test` + `astro build` | 229 pass / 86 页 |
| **产物** | 汇总**内联 + 外链**全部可执行 JS，断言 6 个首页标志串齐备；样式 3 个探针齐备 | ✅ |

### 新增门禁 `lib/home-contract.test.ts`（3 条断言）

1. 页面**同时**存在 `import { initHomePage }` 与 `initHomePage();` 调用，
   且**禁止**退回纯副作用导入 `import "../scripts/home/index";`。
2. 产物 HTML 的可执行 JS（**内联与外链合并**）含 4 个首页交互标志串。
3. `scripts/home/index.ts` 导出 `initHomePage`。

**已做反向验证**：注入「删掉 `initHomePage()` 调用」与「退回纯副作用导入」两种形态，
**均被精确拦下**；还原后回到全绿。

> 该门禁特意把「内联与外链一视同仁」写进断言与注释，
> 并把本轮踩的坑记在文件头——避免后人重写为「只扫 `_astro/*.js`」而重新制造该假阳性。

## Consequences

- `pages/index.astro`：**515 → 155 行**；新增 `styles/index.css`（319 行）、
  `scripts/home/index.ts`（60 行）、`lib/home-contract.test.ts`（3 条断言）。
- 首页脚本从「隐式依赖副作用」改为「显式 `initHomePage()`」，产出不再依赖打包策略推断。
- **未改变任何页面行为**：逻辑逐字一致，绑定时机等价（模块 defer 语义）。
- 门禁总数 226 → **229**。

## Alternatives considered

1. **只抽样式、脚本留页内** —— 否决。脚本仅 43 行，但页面里已有的 `<style>` 已被抽走，
   留下脚本会让「样式去哪了」与「脚本还在」形成不对称；且 `scripts/` 已有两个先例。
2. **保持纯副作用导入 `import "../scripts/home/index";`** —— 否决。
   虽然实测产物形态相同，但该形态的产出依赖打包器对顶层副作用的保留策略，
   是不稳定的隐式契约；显式调用与既有先例一致且可被门禁钉住。
3. **把 `initHomePage` 改名为 `init`** —— 否决。`scripts/start` 用的是语义化名
   `initStartPage`，保持一致优于统一叫 `init`。
4. **在产物门禁里只扫 `_astro/*.js`** —— **正是本轮踩的坑**。
   会因「小脚本被内联」而误报脚本丢失。已在断言与注释中显式固定「两形态合并检索」。

## 后续

- 仅剩 `pages/gua/index.astro`（910 行：style 416 + script 201 `is:inline`）与
  `components/wiki/interactive/YaoSandboxView.astro`（475 行：style 333 + script 103）。
  ⚠️ 两者都有**按文件路径登记**的 `KNOWN_NO_SHIFT` 豁免项，样式抽走后必须同步改路径：
  - `gua/index.astro` → `.lens-tab-btn` / `.filter-chip` / `.advanced-toggle-label`
  - `YaoSandboxView.astro` → `.yao-row-btn` / `.active-count`
- `gua/index.astro` 的脚本是 **`<script is:inline>`**，抽离前必须先去掉 `is:inline`
  （打包方式变化，行为可感知），属独立评审项。
- 本轮发现的 **`index.vV2u-1QM.js`（302KB，lunar-typescript）无任何 HTML 引用**，
  与既有待办 C4（`gui-detail-css-split` 之后登记于 followups）同类，
  属独立问题，本轮未处理。
