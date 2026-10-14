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

## Proposal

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
| B4 | `activeSongPairs` 状态真源未定 | `scripts/gua-index/index.ts:42,165,190`：写入两处、读取零处；但「当前聚焦哪几句诗」这个状态另有**两份**真实实现——局部变量 `targetPairs` 与 DOM class `.song-focused`。它是**没人读的第三份副本**。连续三次被推迟（`gua-index-split` → `unused-asset-cleanup` → 本文件）不是因为懒，而是因为删它等于**裁决一个状态真源**，不是删除无用语句 | ✅ **已关闭（2026-09-29）——按方案 A 删除**。三条核实证据：① 全仓库无 reflective 读路径（无 `window[...]`/`eval`/序列化）；② `docs/` 与 `docs/topics/` 无任何「切 Tab 或搜索时保留伴读聚焦」的规格要求，故方案 B 的触发条件未成立；③ **minifier 自证无读者**——构建产物中该赋值被整段消除（压缩后直接从 `classList.add("active")` 到 `songIndicator` 赋值，中间无任何变量写入）。因此删除行为变化为零。真源固定为 DOM（`.song-chunk.active` + `.pair-card-box.song-focused` + `.has-focus-song`）。并新增门禁「声明的变量在赋值后至少被读取一次」防同类回潮 |

**B4 裁决选项**（✅ 已按方案 A 收尾，保留供追溯）

- **方案 A（已采纳）**：删 `activeSongPairs`，宣告真源 = DOM class。代价：将来要「跨视图恢复聚焦」时得重新引入该状态。
- **方案 B（触发式）**：收敛为 `setSongFocus(pairs \| null)` 单一入口，由它统一派生 `songIndicator` 文案 / `has-focus-song` / `.song-focused`，使状态成为真源。代价：真的行为可感知重构，需对应 UI 需求撑着。

**触发条件**：当「搜索 / 切 Tab 时聚焦伴读应当怎样」被提出并发问时，改走方案 B。截至 2026-09-29 未出现该需求，故按方案 A 关闭。 |

### C. 纯机械、可随时做（低风险）

| # | 项 | 位置 | 说明 |
|---|----|------|------|
| C2 | `global.css` 中已无 markup 使用的遗留类 | 现位于 `styles/global/*.css` 分片 | **✅ 已清理**（2026-09-27，owner 裁决 B）：删除了 `.card`/`.btn`/`.hero`/`.grid`/`.field-grid`/`.result-box`/`.page-header`/`.brand`/`.nav`/`.kpi`/`.notice`/`.list-clean`/`.cta-row`/`.meta-grid`/`.pill`/`.history-list`/`.toast`/`.format-preview`/`.hexagram-mount`/`.moving-*`/`.tabs-nav` 等已被 `sa-*` 取代的老类名；**保留** `.sr-only`（通用无障碍工具类）与 `.split`/`.section-title`/`.muted`/`.format-picker`/`.tab-btn`/`.tab-panel`/`.hexagram-figure`（均在用）。详见 [unused-asset-cleanup](../implemented/2026-09-27-unused-asset-cleanup.md) |
| C1a | 遗留死代码 | ✅ **已核实并修正**（2026-09-27）：`pages/gua/index.astro` 的脚本已抽到 `scripts/gua-index/index.ts`。原条目提到的 `.pair-card-box` / `.song-chunk` / `.palace-block-section` / `.matrix-cell` / `#pairs-grid-container` **今日仍在用**（文王筛选、卦序歌伴读、八宫筛选、方阵高亮、搜索复位），**不是**死代码。详见下方 C1b / C1c。 |
| C1b | `songBanner` 死变量 | `scripts/gua-index/index.ts:52` | `document.getElementById("guaxuge-banner")` 查了从不读，是**纯噪音**（无读者的 DOM 查询，唯一成本是让人误以为 `#guaxuge-banner` 的显隐由本脚本控制）。删它零风险，常驻 C 组。 |
| C1c | `activeSongPairs`「死变量」 | `scripts/gua-index/index.ts:42,165,190` | ⚠️ **已重新分类：不属 C 组，移入 B 组见 B4**。它不是「无用语句」，而是**状态真源未定**——写入两处、读取零处，删它需要判断而非机械操作。 |
| C3 | 未使用的 `lib/markdown.ts` 客户端可达性 | `lib/markdown.ts` | 目前只被构建期使用，从未被页面 import。若确认无客户端需求，可在注释里写明「构建期专用」 |
| C4 | `dist/_astro` 里的孤立 chunk | 构建产物 | ✅ **已核实：不是尸骸**（2026-09-27）。`index.vV2u-1QM.js`（302KB）是 `castByTime` 中 `await import("lunar-typescript")` 的**懒加载产物**（产物中形如 `import("./index.vV2u-1QM.js")`），仅在用户选「时间起卦」时按需加载；`dimensions.*.js` / `url.*.js` 是共享 chunk。均**不可删**。详见 [unused-asset-cleanup](../implemented/2026-09-27-unused-asset-cleanup.md) |

### D. 已知未修、明确记录

| # | 项 | 位置 | 说明 |
|---|----|------|------|
| D1 | `/gua/[slug]` 三 Tab 的吸顶与序卦链版式 | `styles/gua-detail.css` | 本轮按 markup 改名并补了样式（含 44px 热区），但属**新增版式**，需目视确认（并入 A1） |
| D2 | 门禁只覆盖 `.astro` 的静态可观测量 | `link-contract.test.ts` | 无法覆盖：事件逻辑写错、CSS 遮挡点击、异步时序问题。这类只能靠手动点（见 A4） |

## Acceptance criteria

本文件是索引，不承载实现细则；按组给出关闭条件：

- **A 组**：六项目视验收全部通过，且在双主题与三档视口下均无裸元素、无横向滚动。
- **B 组**：B1–B3 各有 owner 裁决结论（采纳或回退），结论写回对应 topic 或 `DESIGN.md`；B4 已关闭。
- **C 组**：C1b 删除、C2 已清理；C3 / C4 已核实并写明结论（均不可删）。
- **D 组**：D1 并入 A1 目视；D2 属门禁能力边界，保持记录、不追求关闭。

## Risks

1. **B2 存在「把临时方案写成契约」的风险**：本轮按 markup 现状补齐的 `.chain-*` / `.banner-right` / `.flat-card-*` 等版式，若无对应 topic 的意图背书，等于把临时实现固化为契约。
2. **A 组无期限则永不关闭**：目视项无法由测试替代，没有期限就一直悬着。
3. **分组会重新分类**：已有先例（C1c 被重新分类为 B4）。归档时须复核，否则会把需要裁决的项误当作机械项处理。
4. **门禁能力边界（D2）意味着有一类缺陷永久依赖手动点验**，不能以“门禁绿”代替可用性结论。

## 建议的推进顺序

1. **A4 + A1 + A2**（人最少的成本换最大信心）：先把 `/start` 四模式点通，再扫双主题与窄屏。
2. **B1**（有视觉影响面）：若 owner 否掉 accent 渐变，越早回退越好。
3. **C1b + C2**（纯机械）：随手清理，无风险。
4. **B2 + B3 + B4 + D1**：需要设计或真源判断，放到有对应 topic／UI 需求时一并处理。
