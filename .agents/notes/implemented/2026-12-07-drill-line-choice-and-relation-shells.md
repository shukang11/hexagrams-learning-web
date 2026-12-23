# Agent Note: 逐爻下拉与十五对标签两个壳，接通剩余四个题组

Status: implemented — 12 个题组全部可交互，0 pending；判卷统一写本地学习日志。

## Problem

[2026-12-07-drill-view-shells](2026-12-07-drill-view-shells.md) 只解决了「轻量题型」：
`cheng-cheng-bi-ying` / `liu-shen` / `liu-qin` / `najia` 四个题组仍显式登记为 pending，
正文里已经有 `<YaoPositionDrill drill="…" />`，页面却只给一句「二期开放」。

这四个题组不是既有壳的变体：

- `liu-shen`（日干 → 六爻各一神）、`liu-qin`（卦 → 六爻各一亲）是**逐爻从选项里挑一个**，
  一行 5~6 个选项，六行连起来 30~36 个候选。平铺成 chip 时读者分不清哪个选项属于哪一爻。
- `najia`（卦 → 六爻干支）一行要填**干和支两个值**，候选 10 × 12。
- `cheng-cheng-bi-ying` 是**同一题里十五个作答组、每组还多选**（比/承/乘/应/敌应，可以一个都不带）。
  枚举壳是「一组选项一次作答」，逐爻标定壳是「一爻一个开关」，两者都放不下成对关系。

## Alternatives considered

- **四个题组各写一个壳**：`liu-shen` / `liu-qin` / `najia` 的交互完全同构（六行 × 每行若干选项），
  重复实现必然漂移；`cheng-cheng-bi-ying` 才是真正不同的一种。
- **把选项平铺成按钮**（复用 `.sa-drill-choice`）：纳甲一行 72 个 chip，一行撑成三行、六行高度不守恒，
  且「哪个 chip 属于哪一爻」在视觉上消失了。DESIGN.md §8.2 本就允许「6 个爻位下拉框」这种形态。
- **让 core 的 drill 直接给出渲染形态**：把 UI 决策写进算法库，违反「core 无 UI 依赖」的边界。
- **把十五对压成一道选择题（只问「这一卦共有几对带标签」）**：省事，但读者练的正是逐对标关系，
  压成一道题等于把练习删掉。

## Decision

- 新增两个壳，接线表 `CURRICULUM_DRILL_STATUS` 里新增两种状态：`line-choice`、`relation-board`。
  `pending` 类型保留（将来新增题组仍可先登记「没做」），但 `PENDING_DRILL_REASONS` 清空为 `{}`。
- **逐爻下拉壳**（`line-choice-shell.tsx`）：六行，每行若干 `<select>`；一行有几组由 spec 的 `groups` 决定
  （六神/六亲各一组，纳甲两组）。读者逐爻选，壳把「每爻每组选了什么」交给 spec 的 `responseOf` 拼成
  core `check` 认识的 response；纳甲的 `name` 由干 + 支拼出（core 的 check 三样都比）。
- **十五对标签壳**（`relation-board-shell.tsx`）：题板列 15 对，每对多选标签 + 「无」（选中清空同对）。
  交回 core 时**逐对复用题面给出的 `lower`/`upper`**，标签按 core 的书写顺序（比、承、乘、应、敌应）
  过滤，不靠下标猜同一对。
- 两个壳都在判卷时调 `trackDrillSubmit`，与三个旧壳同一个出口。

## Consequences

- 12 个题组全部可点；契约测试改为断言「12/12 已接线、0 pending」，并把题组总数钉死为 12
  （新增题组时会红，逼作者补壳而不是悄悄留一个 pending）。另外加了一条「每个题组的首题都能造出来」，
  拦住 `initialKey` 写错（如给六神填卦序）这类只在真实页面炸的错。
- 冒烟新增三页真实交互：`/wiki/cheng-cheng-bi-ying/`（十五对，含「无」独占）、`/wiki/na-jia/`（六行干支）、
  `/wiki/liu-qin-shen/`（六亲判卷 + 六神 6 选项）。三页都额外核对 `localStorage` 里真的多了一条
  `drill_submit`——日志模块失败时静默降级，不核对就等于没有埋点。
- 新增 CSS 类一律限定在组件命名空间内（`.sa-drill-lines` / `.sa-drill-line*` / `.sa-drill-select` /
  `.sa-drill-relations` / `.sa-drill-relation-*`），标签 chip 复用 `.sa-drill-choice` 的三态；
  横向 flex 行内的状态样式只改颜色/描边，不改字重字号（`css-contract.test.ts` 有门禁）。
- **代价**：六行下拉在窄屏要靠 `@media (max-width: 560px)` 收窄位名列；纳甲两个 `<select>` 在 320px
  宽时仍是换行而不是溢出。

## Follow-ups

- [路线图](../../docs/topics/overview/roadmap.md)「教程：装卦链」的旺衰、河洛数理、洛书九宫、取用神仍缺 core；
  关闭条件 = core 有对应函数且进了 `DRILLS`，接线表与冒烟同步。
