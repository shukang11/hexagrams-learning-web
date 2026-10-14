# Agent Note: 吸顶栈偏移真源化 + 导航高亮横向位移修复

Status: implemented — `bun test` 226 通过（+2 门禁）、生产构建 87 页通过；真实浏览器实测：吸顶遮挡 11 档视口 × 3 元素全绿；导航切换位移 6 个页面全部 Δ=0。

## Problem

两处独立反馈，都指向“偏移量是手算常量”这一类缺陷。

### Problem A：吸顶元素写死 top 偏移（纵向）

另一类反馈“点击几个页面会有偏移”中确实存在一个**纵向**问题：

### Problem B：切换导航项时整排项左右偏移（横向，用户反馈）

用户描述：“切换导航条中的某一项…让它高亮起来，这个时候我会发现它的左右会有偏移”。

根因是 `Layout.astro` 的导航高亮态写了 `font-weight: 600`：

```css
.app-nav-links a:hover,
.app-nav-links a.active {
  color: var(--theme-accent);
  background: var(--theme-accent-soft);
  font-weight: 600;   /* ← 元凶 */
}
```

中文加粗会变宽（实测「64卦速查」81.88 → 82.86px，+0.98px）。
而 `.navbar-container` 是 `justify-content: space-between`，`.app-nav-links` 在剩余空间里居中，
所以整组宽度 +0.98px 会让**所有项**左移 0.49px —— 用户看到的“左右偏移”。

修法：高亮态只用强调色 + 淡底（原本就有），**去掉 font-weight**。
实测跨 6 个页面、逐项切换高亮，位移从 0.49px 降到 **0**；截图确认选中态仍清晰可辨。

## Alternatives considered

### 排除过的错误方向（记录以免重走）

1. **猜“滚动位置未重置”**：实测各页软导航后 scrollY 恒为 0，Astro `ClientRouter` 已在
   `router.js:139` 做 `scrollTo(0,0)`，与此无关。
2. **“用隐藏的粗体伪元素预留宽度”**：试过并被否定——`::before{display:block;height:0}`
   仍参与 flex 布局，把每项从 80.33px 撑到 136.66px，且位移动未消。
3. **“让所有项始终按粗体占位”**：会失去高亮与普通的视觉区分，不采纳。

## Decision

`Layout.astro` 的 `.app-navbar` 是 `position: sticky`，但其**高度随视口变**：

| 视口宽 | 导航高度 | 原因 |
|--------|---------|------|
| ≥901px | 71px | 一行 |
| 561–900px | 140px | `.app-nav-links` 折行为第二行 |
| ≤560px | 192px | 六个链接**自身**再折行 |

而“吸附在导航下方”的元素各自写死了与实际不符的数字：

| 位置 | 原值 | 实测遮挡（三档） |
|------|------|----------------|
| `.detail-sticky-tabs`（/gua/[slug] 吸顶 TAB） | `top: 57px` | 14 / 83 / 135px |
| `.guaxuge-banner`（/gua 伴读栏） | `top: 70px`，`≤900px` 又覆写成 `60px` | 1 / 80 / 132px |
| `.pair-card-box` | `scroll-margin-top: 260px` | 误差 57 / 66 / 180px |
| `.wiki-tree` / `.wiki-toc` | `top: 80px` | 反向多留 9px 缝隙 |
| `wiki/[slug]` h2/h3 | `scroll-margin-top: 80px` | 同上 |

### 做法

**用 JS 实测高度并写入 CSS 变量，消费方一律取值。**

- `Layout.astro`：`syncNavbarHeight()` 写入 `--sa-navbar-height`，在首屏 / `fonts.ready` /
  `resize` / `load` / `astro:after-swap` 五个时机校准。
- `GuaxugeBanner.astro`：同样实测写入 `--sa-guaxuge-height`（/gua 第二个吸顶层）。
- 静态回退声明集中在 `styles/global.css` 的 `:root`，不在 Layout 重复声明，避免双源漂移。
- 消费方改为表达式：`top: var(--sa-navbar-height)`、
  `calc(var(--sa-navbar-height) + var(--sa-guaxuge-height) + var(--sa-space-3))` 等。

### 为何不用 CSS 媒体查询

已试并否定：导航第三档折行由**内容宽度**决定，实测拐点在 **563px**，
而 `DESIGN.md §9.1` 只允许 900/640/560 三档，二者无法精确对齐，
会在 561–563px 那 3px 窄带里重新出现同一 bug（遮 52px）。实测写入则永远与实际一致。

## 新增门禁（css-contract.test.ts）

1. **`position: sticky` 同块内 `top: <非0px>`**，以及全文件 `top: ≥40px` 裸值 → 拦。
   阈值 40px 用于避开 `top: 1px/2px` 图标微对齐的假阳性。
   前半句拦不到**响应式覆写**（与 sticky 声明不同块），后半句补上——这正是本次漏点。
2. **`scroll-margin-top: <px>`** → 拦（导航高度的又一份硬编码副本）。
3. **横向排列的交互项改 font-weight/font-size** → 拦。

### 门禁本身的三个坑（均已实测修复，值得记住）

1. **父子关系必须从构建产物 HTML 解析，不能猜 CSS 文本**。
   `display:flex` 在父类上、`font-weight` 在子类上的写法里，
   二者常无任何 CSS 关系（如 `.theme-toggle-group` / `.theme-toggle-btn`，
   后者自己的规则也是 `display:inline-flex`）。改用 dist/**/*.html 建 `子类→父类` 映射后准确。
2. **逗号选择器列表必须逐条判定**：`.a:hover, .a.active` 若按空白拆“最后一段”，
   会得到 `.a.active` 粘在第一条尾部而永远匹配不上。
3. **状态类不能只认 `.is-*/.has-*`**：`.active` 是最普通的写法。
   初版正则漏掉它，导致门禁对真正的导航 bug **假绿**——
   这一条是本次最值得记住的教训：**门禁必须反向验证，否则它可能一直在骗你**。

反向验证已做：把 `font-weight: 600` 注回 `.app-nav-links a.active`，
门禁精确报出该行；同时用真实浏览器确认位移确实重现（0.49px）。

## 已登记豁免（实测无害，附依据）

`.theme-toggle-btn` / `.lens-tab-btn` / `.filter-chip` / `.advanced-toggle-label` /
`.filter-btn` / `.song-chunk`：都是**带内边距、有富余空间**的按钮/chip，
加粗虽使文字变宽（`.filter-chip` 56.89→57.84px），但元素自身宽度与邻居 x 均不变
（实测 Δx=Δy=Δ宽=0）。与导航不同（`.app-nav-links a` 是 content-sized 的 `inline-flex`，
加粗直接改变元素宽度）。

`.marker-dot` / `.yao-row-btn` / `.active-count`：所在 wiki 交互组件全站未被引用，
不存在可位移的运行时 DOM。

## Consequences

吸顶偏移至此有单一真源（JS 实测写入 CSS 变量，消费方取值）；硬编码副本由新门禁拦住；实测无害的例外与本次发现的遗留项集中登记，不散在对话里。

### 未做 / 附带发现

- `styles/global.css` 的 `.page-header { position: sticky; top: 0 }` 是死代码（全站无该类元素）。
- `components/YaoLine.astro` 全站未被引用（87 个构建产物中均无），其动爻光晕从未渲染过。
- `HexagramCompareView` / `HexagramView` / `YaoSandboxView` 三个 wiki 交互组件未被任何页面引用。
- `/wiki/yinyang` 等旧 slug 返回 404，属内容侧 slug 约定。


`Layout.astro` 的 `.app-navbar` 是 `position: sticky; top: 0`，但其**高度随视口变**：

| 视口宽 | 导航高度 | 原因 |
|--------|---------|------|
| ≥901px | 71px | 一行 |
| 561–900px | 140px | `.app-nav-links` 折行为第二行（`@media max-width:900px`） |
| ≤560px | 192px | 六个导航链接**自身**再折行（linksH 53→105px） |

而「吸附在导航下方」的元素各自写死了与实际不符的数字：

| 位置 | 原值 | 实际遮挡 |
|------|------|---------|
| `styles/gua-detail.css` `.detail-sticky-tabs`（/gua/[slug] 吸顶 TAB） | `top: 57px` | 14 / 83 / 135px |
| `components/gua/GuaxugeBanner.astro` `.guaxuge-banner`（/gua 伴读栏） | `top: 70px`，且 `@media≤900px` 又覆写成 `top: 60px` | 1 / 80 / 132px |
| `components/gua/WenwangPairsView.astro` `.pair-card-box` | `scroll-margin-top: 260px` | 误差 57 / 66 / 180px（两个吸顶层之和手算成常量） |
| `components/wiki/WikiShell.astro` `.wiki-tree` / `.wiki-toc` | `top: 80px` | 反向多留 9px 缝隙 |
| `pages/wiki/[slug].astro` h2/h3 | `scroll-margin-top: 80px` | 同上 |

原型里的注释也早已过时（`prototypes/gua-index.html` 写「避开主导航栏高度 (~58px)」），
说明这些数字是历次导航栏改版后遗留的估算，没人同步过。

原型里的注释也早已过时（`prototypes/gua-index.html` 写「避开主导航栏高度 (~58px)」），说明这些数字是历次导航栏改版后遗留的估算，没人同步过。
