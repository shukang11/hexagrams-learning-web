# Agent Note: 答题组件按壳分发，复杂题组显式留二期

Status: implemented — 轻量题型一期全部可点；**后续四组已由 [2026-12-07-drill-line-choice-and-relation-shells](2026-12-07-drill-line-choice-and-relation-shells.md) 接通**（本文的 pending 分支保留为将来新增题组的合法落点）。

## Problem

`YaoPositionDrillView` 只认一个题组：它把 `yaoDangWeiDrill.id` 写死在组件里，其余 `drill="<id>"`
（正文已经引用了 12 处）落进「题组未登记」的报错分支。结果是：题组在 core 里登记了、正文也引用了，
页面上却没有一道题可做。这正是「声明了 ≠ 接线了」的形态——build、单测、题组引用门禁全绿。

难点在于题组不是同一种题：`yao-dangwei` 是「逐爻标当位」，`zhong-zheng` 是「逐爻答中/正两件事」，
干支与六冲六合是「从选项里挑」，而 `najia` / `liu-qin` / `liu-shen` / `cheng-cheng-bi-ying`
要逐爻填干支、六亲或四种关系，需要各自独立的题板。

## Alternatives considered

- **一个组件里塞 if/else 画所有题**：12 种题面会让单个文件失去结构，且每种题的判卷 response 形状都不同。
- **给 core 的 drill 加 `view` 字段**：把渲染形态写进算法库，违反「core 无 UI 依赖」的边界。
- **只接 `yao-dangwei`，其余继续报「题组未登记」**：正文已有的引用等于死链，且报错文案在教读者改代码。
- **全部七种轻量题型都单独写一套壳**：枚举题（干支、六十甲子、六冲六合）的交互完全同构，重复实现会漂移。

## Decision

- `drill-specs.ts` 是唯一的接线表：题组 id → 壳（`line-mark` / `line-pair` / `choice`）或 `pending`。
- 三个壳：逐爻标定（原样保留）、逐爻两态（中/正）、枚举选择（单选/多选，含「都无关」）。
- `pending` 必须写二期理由（`PENDING_DRILL_REASONS`），页面渲染「二期开放 + 理由」，不留空白题板。
- 对账门禁写进 `wiki-interactive-contract.test.ts`：`DRILLS` 每个 id 必须有落点，接线表不得有死条目，
  pending 必须有理由，一期必修题组不得是 pending。

## Consequences

- 已接线：`yao-dangwei`、`zhong-zheng`、`stem-yin-yang-wuxing`、`branch-yin-yang-wuxing`、
  `branch-direction-season`、`sexagenary`、`branch-relations`、`liu-chong-he`。
- 留待二期：`cheng-cheng-bi-ying`、`liu-shen`、`liu-qin`、`najia`。
- 新增题组时，漏接线会让 `bun test` 直接红（对账门禁），不会静默不上站。
- 冒烟新增两个场景（`/wiki/zhong-zheng/`、`/wiki/ganzhi/`），只在真实浏览器里证明新壳是活的。

## Follow-ups

- 逐爻装卦壳（`najia` / `liu-qin` / `liu-shen` / `cheng-cheng-bi-ying`）：已关闭，见
  [2026-12-07-drill-line-choice-and-relation-shells](2026-12-07-drill-line-choice-and-relation-shells.md)。
