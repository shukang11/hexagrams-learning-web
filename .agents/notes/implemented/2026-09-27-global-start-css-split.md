# Agent Note: global.css / start.css 拆分（621 + 483 → 14 + 9 片）

Status: implemented — `bun test` 232 通过、生产构建 86 页通过；产物 CSS 已逐项验证依赖解析与规则齐备。

## Problem

`styles/` 下剩余两个大文件：

| 文件 | 行数 | 角色 |
|------|------|------|
| `global.css` | 621 | 全站基础层（reset / body / 版心 / 通用元素 / 响应式 / 动效） |
| `start.css` | 483 | 起卦台单页样式 |

前四轮已拆 `gua-detail.css`(1398)、`result.astro`(924)、`gua/index.astro`(911)、`index.astro`(515)。
本轮把最后两个大样式文件按同一约定收尾 —— 这两处拆分**零风险**（无 `:global()`、无脚本、
无按路径登记的豁免），是纯粹的机械搬移。

## Decision

### global.css → `styles/global/`（14 片），入口 20 行

### start.css → `styles/pages/start/`（9 片），入口 15 行

均沿用既定约定：分片按注释分节、`@import` 顺序严格等于原行序、入口只做聚合。

### 🔑 本轮独有风险点：入口挪进子目录后 `@import` 路径失效

`global.css` **顶部有两行依赖引入**：

```css
@import "./tokens.css";
@import "./components.css";
```

分片挪进 `styles/global/` 后，相对基准从 `styles/` 变为 `styles/global/`，
这两行会**解析不到**（`tokens.css` 实际在上一层）。且这类失效**不会报错**——
CSS 的 `@import` 失败是静默的，表现为「整站样式突然没颜色/没组件样式」。

故拆分脚本对分片正文统一做路径修正 `./` → `../`，并**逐片硬校验花括号平衡**。

### 🔴 拆分中发现并修复了一个真实 bug（值得记录）

首版边界把 `@media (max-width: 900px) {` 的**开括号行**留在了 `11-footer-focus.css`，
而它的规则体落在 `12-responsive.css`。后果：

- **源码拼接逐字节等价** —— 我的源码级验证**通过了**（拼接结果与原文件完全一致）；
- 但**构建直接失败**：`postcss-import: .../11-footer-focus.css:20:1: Unclosed block`。

原因：源码级验证只看「拼接后是否等于原文」，而**单个分片自身是否合法**是另一回事。
`11-footer-focus.css` 单独看是残缺的（有个孤立的 `@media {`），拼接才完整。

**修法**：
1. 把边界从 `627–640` / `641–685` 改为 `627–639` / `640–685`；
2. **在拆分脚本里新增花括号平衡断言**：每个分片剥离注释后 `{` 与 `}` 计数必须相等，
   否则拒绝执行并提示「边界切在了规则中间」。

**教训（续 `index-page-split` / `gua-index-split` 的同类教训）**：
> 「拼接等价」不等于「每片合法」。结构切分类重构必须断言**每个产物的局部合法性**，
> 而不只是整体的等价性。否则会产出一堆「合起来对、单独看是残片」的文件——
> 源码比对全绿，构建却直接失败。

## 验证

| 层 | 验证 | 结果 |
|----|------|------|
| 源码 | 14 + 9 个分片拼接 vs 原文件 | **621 / 483 行实质内容逐字节一致**（仅空行位置差异） |
| 源码 | 每个分片花括号平衡 | ✅（已固化为脚本内断言） |
| 构建 | `bun test`（含修正后的 `container-contract`） | 232 pass |
| 构建 | `astro build` | 86 页通过 |
| **产物** | 见下 | ✅ |

### 产物级验证（3 组共 50 个探针）

- **依赖解析**（8 项）：`--sa-*` / `--theme-*` 令牌、`.sa-card` / `.sa-btn` / `.sa-btn--primary` /
  `.sa-container*` —— 证明 `@import "../tokens.css"` `"../components.css"` **修正生效**；
- **global 分片规则**（27 项）：从 `.page-header` 到 `@view-transition` / `rise-in`；
- **start 分片规则**（15 项）：从 `.start-container` 到 `.diagram-figure`；
- **产物中残留 `@import` = 0**（已全部内联）。

## 同步修改的门禁

`container-contract.test.ts` 的「宽度与水平留白只有一份真源」断言原本要求
`.sa-container` 定义在 `global.css`。分片后该规则住在 `styles/global/03-container.css`。

**未采用「改成扫整个 styles/」** —— 那会退化为「任何地方定义都算数」，
丢失「唯一定义处」的约束力。改为：

- 精确指向 `styles/global/03-container.css`；
- 断言其**内容**（含 `.sa-container` / `--prose`、块内无裸 px、引用 token）；
- **新增**：断言该分片确实被聚合入口 `@import`（防「分片存在但没人引用」的静默失效）；
- 保留「唯一定义处」检查，并把真源路径更新到分片。

即：约束**未削弱，反而多了一条**（入口引用检查）。

## Consequences

- `global.css`：**621 → 20 行**；`start.css`：**483 → 15 行**（均为纯聚合入口）。
- 新增 14 + 9 个分片，最大 110 行。
- `styles/` 目录结构现在**完全统一**：

  ```
  styles/
    tokens.css components.css        ← 令牌与跨页组件（真源）
    global.css  → global/*.css       ← 基础层分片
    gua-detail.css → pages/gua-detail/*.css
    start.css   → pages/start/*.css
    gua-index.css index.css result.css start-coins.css  ← 其余单页样式
  ```
- 拆分脚本新增「分片花括号平衡」断言，可复用（本轮已实际拦下一次边界错误）。
- **未新增/修改任何 CSS 规则**（唯一非搬移改动是 `@import` 路径的 `./` → `../`）。

## 附带调查结论（**已知死样式，本轮不删**）

拆分过程中用**构建产物**反查了 `global.css` 各类名的实际使用情况（避免 AST 猜测的假阳性）。
结论：`global.css` 中存在一批**产物中无任何证据**的规则，主要是两类：

1. **`components.css` 原子层出现前的老类名**，已被 `sa-*` 取代：
   `.card` / `.btn` / `.btn.secondary` / `.field-grid` / `.result-box` / `.meta-grid` /
   `.card-link` / `.list-clean` / `.cta-row` / `.kpi` / `.notice` / `.sr-only` 等。
   （`Button.astro` 实际输出 `sa-btn sa-btn--secondary`；`Card.astro` 输出 `sa-card`。）
2. **死组件 `YaoLine.astro` 的样式**：`.yao-line*` 全族（含 `--lg` 档）。
   实测 `YaoLine.astro` **从未被任何文件 import**（`start` 脚本自己拼 HTML），产物中无该类名。

**本轮不删**：删除属行为可感知改动（虽无实际影响），超出「结构整理」范围。
已登记为后续清理项（与既有待办 C2「`global.css` 中已无 markup 使用的遗留类」同类）。

## Alternatives considered

1. **把 `global.css` 拆成 `base/` + `components/` 两层目录** —— 否决。
   `components.css` 已是独立文件与独立职责，再分目录会让 import 路径层级变深而无实际收益。
2. **把 `start.css` 分片也放到 `styles/start/`（而非 `styles/pages/start/`）** —— 否决。
   会与 `start-coins.css` 产生「同名前缀、不同层级」的混乱；`pages/` 子目录语义更清晰，
   且与 `gua-detail` 一致。
3. **顺手删除上述死样式** —— 否决。见「附带调查结论」。
4. **不修正 `@import` 路径，改用绝对路径**（如 `/styles/tokens.css`）—— 否决。
   绝对路径在 Astro 构建期不是文件系统路径，会失败；相对路径是唯一正确做法。

## 后续

- 样式拆分系列**已收尾**：`styles/` 下已无 400 行以上的非分片文件
  （`result.css` 429 / `components.css` 409 / `gua-index.css` 370 为单页或跨页整体，均在合理区间）。
- 死样式清理可独立立项（清单见上）。清理时须先确认 `YaoLine.astro` 等组件的去留。
- 组件侧剩余项：`components/wiki/interactive/YaoSandboxView.astro`（475 行）。
  ⚠️ 它**全站未被引用**（死组件），去留需先裁决。
  → **更正（2026-09-27，后续清理轮次）**：该结论**错误**。实测 `pages/wiki/[slug].astro`
  引入 `mdx-components.ts` 注册了 4 个交互组件，且全库有 **2 个 `.mdx` 文件**实际使用它们。
  **它们都在用，不可删。** 详见 [unused-asset-cleanup](./2026-09-27-unused-asset-cleanup.md)。
- 独立问题（非本轮引入）：`dist/_astro/index.vV2u-1QM.js`（302KB, lunar-typescript）无任何 HTML 引用。
  → **更正（2026-09-27）**：它不是尸骸，而是 `castByTime` 中 `await import("lunar-typescript")`
  的**懒加载产物**，仅在用户选「时间起卦」时按需加载。**不可删。**
