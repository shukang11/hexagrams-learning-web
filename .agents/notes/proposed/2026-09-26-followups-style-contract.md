# Agent Note: 待办清单（样式契约轮次遗留）

Status: proposed — 本文件是**索引**，逐项背景见各自主 note 与代码注释；每项独立可做

## Problem

2026-09-25 的样式契约轮次（见 [2026-09-25-web-style-contract-gap.md](./2026-09-25-web-style-contract-gap.md)）
修掉了三类静默失效并补了门禁，但有若干已知问题**明确未修**：有的需要人工目视、有的需要 owner 裁决、
有的改动面大于收益被主动推迟。本文件把它们集中登记，避免散落在对话里丢失。

按「是否需要人/需要裁决/纯机械」分组，每项给出：现象、位置、为什么没在本轮做、建议做法。

## Alternatives considered

1. **全部塞进上面那篇主 note 的 Risks 章节。**
   否决——主 note 已很长，且这些项生命周期不同（有的等 owner 裁决、有的随时可做）。
   索引单独成篇便于逐项勾掉。
2. **不记，等下次发现问题再说。**
   否决——本轮已有「问题被发现但没记 → 下次重新排查一遍」的先例（/start 的 tabCoin）。

## 待办列表

### A. 需要人工目视验收（无法由测试替代）

| # | 项 | 位置 | 说明 |
|---|----|------|------|
| A1 | 双主题逐屏确认 | 全站 | `/`、`/start`（四模式）、`/result`、`/gua`、`/gua/[slug]`（三 Tab）、`/wiki/[slug]`、`/history` 在 light 与 zen-dark 下确认无裸元素、无未定义声明 |
| A2 | ≤640px 窄屏确认 | 全站 | 无横向滚动、可点元素 ≥44px、并排结构转纵排（§9） |
| A3 | 平板区 641–900px 实测 | 全站 | 断点由 `1024/860/840/768/720/600/480` 收敛到 `900/640/560`，此区间的布局会**提前收窄**；重点看 `PalaceLadderView`（原 1024）与 `Layout` 顶栏（原 768） |
| A4 | `/start` 四模式可用性 | `pages/start.astro` | 本轮修了「整页脚本死亡」，但事件逻辑本身、点击是否被 CSS 遮挡等仍需实际点一遍 |
| A5 | 三枚铜钱视觉 | `pages/start.astro` | 门禁按选择器块豁免了其硬编码金色（需刻意不随主题翻转）。确认双主题下观感仍成立 |
| A6 | 新五行/关系色双主题观感 | `PalaceLadderView`、`WenwangPairsView`、`gua/index` | 暗色档位是本轮新配的（提亮保对比度），需目视确认不刺眼 |

### B. 需要 owner 裁决

| # | 项 | 背景 | 待决 |
|---|----|------|------|
| B1 | `.btn` 主按钮由墨黑底改为 accent 渐变 | DESIGN.md §8 要求 accent 渐变 + 白字，本轮已改 | 若 owner 认为深色主按钮是刻意选择，应回退并把 §8 改掉。影响 `/`、`/result`、`/start` 等所有主按钮 |
| B2 | 补的 `.chain-*`／`.banner-right`／`.flat-card-figure` 等版式属**新增设计** | 本轮按 markup 现状补齐 | 需与 `docs/topics/` 对应 topic 的意图对齐；若只是「看起来还行」，等于把临时方案写进契约 |
| B3 | `--sa-space-xs/sm/...` 与 `--sa-space-N` 双名并存 | 同一档位两个名字，原型与生产端都有 | 建议收敛到 `--sa-space-N`／`--sa-text-*`。纯整洁问题，但改动面覆盖原型+生产端全部页面，收益低于风险，故主动推迟 |

### C. 纯机械、可随时做（低风险）

| # | 项 | 位置 | 说明 |
|---|----|------|------|
| C1 | 遗留死代码 | `pages/gua/index.astro` 的 `<script is:inline>` | 重构（commit `4c324fb` 服务端预渲染搜索卡）后遗留：`.pair-card-box`、`.song-chunk`、`.palace-block-section`、`.matrix-cell`、`#pairs-grid-container` 等选择器对应的 markup 已不存在。**不会崩**（都用了 `?.` 或对空 NodeList 做 forEach），故门禁收窄后不再拦。可删 |
| C2 | `global.css` 中已无 markup 使用的遗留类 | `.container`／`.page-header`／`.hero`／`.grid`／`.split` 等 | 需先全仓库确认零引用 |
| C3 | 未使用的 `lib/markdown.ts` 客户端可达性 | `lib/markdown.ts` | 目前只被构建期使用，从未被页面 import。若确认无客户端需求，可在注释里写明「构建期专用」 |
| C4 | `dist/_astro` 里的孤立 chunk | 构建产物 | 存在一个 302KB 的 `index.*.js` 无任何 HTML 引用（疑似历史构建残留）。确认是否 Astro 的既有行为，非本轮引入 |

### D. 已知未修、明确记录

| # | 项 | 位置 | 说明 |
|---|----|------|------|
| D1 | `/gua/[slug]` 三 Tab 的吸顶与序卦链版式 | `styles/gua-detail.css` | 本轮按 markup 改名并补了样式（含 44px 热区），但属**新增版式**，需目视确认（并入 A1） |
| D2 | 门禁只覆盖 `.astro` 的静态可观测量 | `link-contract.test.ts` | 无法覆盖：事件逻辑写错、CSS 遮挡点击、异步时序问题。这类只能靠手动点（见 A4） |

## 建议的推进顺序

1. **A4 + A1 + A2**（人最少的成本换最大信心）：先把 `/start` 四模式点通，再扫双主题与窄屏。
2. **B1**（有视觉影响面）：若 owner 否掉 accent 渐变，越早回退越好。
3. **C1 + C2**（纯机械）：随手清理，无风险。
4. **B2 + B3 + D1**：需要设计判断，放到有对应 topic 任务时一并处理。
