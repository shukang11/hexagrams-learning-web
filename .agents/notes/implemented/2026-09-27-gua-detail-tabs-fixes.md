# Agent Note: 单卦详解 TAB 三修（吸顶下划线重构 + data-target 失效 + .tab-btn 跨页冲突）

Status: implemented — `bun test` 226 通过、生产构建 87 页通过；产物 CSS/JS 已逐项核对。

## Problem

源自一次预览标注：作者对单卦详解页吸顶 TAB 及其所在背景的配色不满。
核对后发现这不是审美问题，而是**三层米色互相抵消**的可量化缺陷，并顺藤摸出两个既有 Bug。

### Problem A：吸顶 TAB 的配色层次全部失效（原型 + 生产同病）

页面底 `--theme-bg` 与 TAB 托盘 `--theme-surface-subtle` 实测对比度：

| | 页面底 | 托盘底 | 对比度 |
|---|---|---|---|
| ☀️ 素宣 | `#f5f1e7` | `#ece5d7` | **1.11** |
| 🌙 玄墨 | `#121316` | `#16181f` | **1.05** |

选中态 `--theme-accent-soft`（8% 叠托盘）相对托盘仅 **1.12**；hover 用 `--theme-surface-raised`
相对托盘仅 **1.23**（浅色下「纸白盖米黄」人眼几乎不可辨，暗色下「提亮」才有感）。

即：**页面 / 托盘 / 选中底三层都是同一族低对比米色**，谁都突出不了谁，吸顶时也看不出浮层边界。

### Problem B：`data-tab` / `data-target` 不一致，生产 Tab 点了不切换

`gua-detail-client.ts` 读 `btn.getAttribute("data-tab")`，而 `[slug].astro` 写的是 **`data-target`**。
`if (!targetId) return;` 直接返回 —— **生产环境点击任意 Tab 完全无反应**。

原型正常（用 `onclick` + `id`），且切 Tab 无自动化冒烟，故潜伏至今。

### Problem C：`.tab-btn` 三处同名，胜负靠打包顺序

| 文件 | 形态 | 作用域 |
|---|---|---|
| `global.css` | 下划线式（房内默认） | 全局 |
| `gua-detail.css` | 卡片胶囊式 | 全局（未限定父级） |
| `start.css` | 卡片式（模式选择卡） | 全局（未限定父级） |

`gua-detail.css` 与 `start.css` 都 frontmatter `import`（非 scoped），靠加载顺序定胜负。
实测产物：`start.css` 单独成包且在共享包之后，故当时「碰巧」正确 —— 隐形耦合。

另有真实泄漏：`/gua`（`gua/index.astro`）用 `.tab-icon` / `.tab-badge` 但样式定义在自己的
`<style>` 里，被 `gua-detail.css` 的全局同名规则压住。

## Decision

### A. 改用下划线式（与 `global.css` 既有契约同源）

不是「调色」，而是**放弃色差这条路**：托底透明、去圆角去阴影，只留一条通栏底线；
选中态 = 字色 accent + 2px accent 下划线（形状变化，满足 §6「状态不只靠颜色」）；
hover 从「提亮背景」改为「字色加深」—— 这一通道浅/暗两主题都成立。

实测对比度（最低 6.19，远超 AA 4.5）：

| 状态 | ☀️ 素宣 | 🌙 玄墨 |
|---|---|---|
| 未选中 | 6.70 | 6.19 |
| hover | 15.37 | 15.45 |
| 选中 | 6.54 | 8.83 |

**关键补充：吸顶态必须另行处理。** 托底透明后，吸顶时正文会从标签文字下方透出来互相叠字。
加 `.is-stuck`：`background: --theme-surface` 保证可读 + `box-shadow: --sa-shadow-card` 划开边界。
一度想靠填色划边界，但实测 surface vs 页面底仍只有 **1.11** —— 纸色系刻意低对比，填色行不通，
**投影才是划开浮层的手段**（故这层阴影是挣来的，不是装饰）。

`.is-stuck` 由 `IntersectionObserver` 盯 nav 前插的 1px 哨兵驱动：不用 scroll 监听
（移动端每帧触发会拖慢滚动），`rootMargin` 读 `--sa-navbar-height` 真源、不写死。

**重建时机必须与写入方对齐（事后补修）**：`rootMargin` 创建后不可变，而 `Layout.astro`
在 **5 个时机**写 `--sa-navbar-height`（首屏 / `fonts.ready` / `resize` / `load` /
`astro:after-swap`）。初版只挂了 `resize`，漏掉 **`fonts.ready`** —— 而这是最高频的高度
漂移源：窄屏下导航会因字体到位从 71px 跳到 140px，**且字体加载完成并不触发 resize**。
已对齐全部时机（与 `GuaxugeBanner.astro` 消费同一真源时的做法一致）。
另加「值未变则跳过重建」短路：`resize` 期间本函数每帧被调，而重复重建正好撞在
IntersectionObserver **首次回调异步**的特性上，会把 `is-stuck` 再推迟一帧才归位。
守卫写法用 `if (document.fonts?.ready) ...`，不能写 `document.fonts?.ready.then(...)`
——可选链只护到 `.ready`，`fonts` 不存在时 `.then` 仍会在 `undefined` 上抛 TypeError。

### B. 对齐 `data-target`，并补齐 WAI-ARIA Tabs 语义

`targetId` 取 `data-target || aria-controls`。同时抽出 `activateTab()` 同步四通道：
`.active` 类 / `aria-selected` / panel 的 `hidden` / roving `tabIndex`，并加左右方向键移动。

**顺带修正第二种真相**：`gua-detail.css` 原用 `.tab-panel.active` 控制显隐，与 HTML 的 `hidden`
属性矛盾，且 `.active` 优先级会盖掉 `global.css` 的 `.tab-panel[hidden]`。
删除该覆写，统一走 `global.css` 的 `[hidden]` 契约。

### C. 改为页面专属类名 + 父级限定

- `/start`：`.tab-btn` / `.tab-icon` / `.tab-text` → **`cast-tab-btn` / `cast-tab-icon` / `cast-tab-text`**
  （沿用既有的 `cast-tabs-nav` 前缀）
- `gua-detail.css`：所有 `.tab-*` 规则限定到 `.detail-sticky-tabs` 父级

## Consequences

- 生产 Tab 恢复可切换；吸顶时不再叠字；两主题对比度全部达标。
- `.tab-btn` 的裸类名现在**只剩 `global.css` 一处**（即房内默认下划线标签页契约），
  不再有「同名不同形靠 import 顺序定胜负」的隐形耦合。
- 门禁暴露出一处**此前被掩盖的真实缺陷**：`[slug].astro` 的 `.tab-text` 全站无任何 CSS 定义，
  一直靠 `start.css` 的 `.tab-text` 漏过来生效。限定父级后 `css-contract.test.ts`
  「使用了但无定义的 class」立刻报出，已补上声明。
- `/start` 另加 roving tabIndex + 方向键（`scripts/start/tabs.ts`），与 `[slug]` 行为一致。
- 产物核对：`start` 包 `.tab-btn` = 0；`gua-detail` 12 条规则全部带 `.detail-sticky-tabs` 前缀；
  共享包仅剩 `global.css` 的 3 条裸规则（正确保留）；JS 包 `data-target`×2、`data-tab`×0。

## Alternatives considered

1. **保留胶囊式，只调亮/调暗托盘色** —— 否决。纸色系刻意低对比，要拉开层次就得造出
   脱离调色盘的新色，违反 §1.2。下划线式绕开色差、改用「线」这一维度，是更省的解法。
2. **给吸顶托盘用 `--theme-surface-subtle` + 更强投影** —— 否决。填色与页面底仅 1.11，
   投影够强才能补，反而比用 surface 更吵。
3. **`.is-stuck` 用 scroll 监听** —— 否决。移动端每帧触发；IntersectionObserver 零成本。
3b. **只在 `resize` 时重建观察器** —— 初版如此，后被发现漏掉 `fonts.ready`（见 Decision A）。
3c. **用 `ResizeObserver` 盯 `documentElement` 的变量变化** —— 更彻底但复杂度更高，
    且需另造一层间接；直接对齐写入方的 5 个时机已足够且与既有代码同构。
4. **`/start` 沿用 `.tab-btn` 靠 import 顺序** —— 否决。这是既有 Agent Note 已记录的同类陷阱
   （`:global()` 那次也是「源码看着等价、产物不等价」），不该再留一处。

## 未做（超出本次范围）

- `components.html` 的 `.sa-tab-item` / `.sa-tab-panel` 是另一套独立命名，无冲突，未动。
- 无头浏览器自动化仍缺（`playwright` 未安装），本次改动靠产物核对而非真实点击冒烟。
  这是 Problem B 能潜伏至今的根因，建议后续补上（见 `2026-09-27-page-and-style-splits.md` 的同类教训）。
