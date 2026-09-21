# Agent Note: 六爻组件工坊回炉 —— 契约缺 token 判定 + 样板校验

Status: implemented — 先修契约（DESIGN.md §1.1），再造样板；css 与 html 同步消 “硬编码六进制” 漂移；已交外部模型二次校验。

## Problem

`prototypes/components.html` 四分区样板在重做时暴露出与根 `DESIGN.md` 的三种漂移，此前实现层（`global.css` 工作区改动 / `_tokens.css` / 旧 prototype）已经“自造”了 `--warn`/`--danger`（#b87333 金铜 / #a03030 朱砂），但契约里没有它们，形成影子设计系统。

## Alternatives considered

1. 严格只留 DESIGN.md §1.1 的 9 个 token —— 破坏性/错误态（清空、校验失败）没有属主字段，无法表达“danger”，实现被迫硬编码 → 否决。
2. 把 warn/danger 当“越轨引入”直接删，全部收拢到 accent —— 则破坏操作与成功（ok）语义冲突、AA 与“危险感”俱失 → 否决。
3. 契约先行：把二者加进 DESIGN.md §1.1 与 global.css `:root`，再让原型只引 token（采纳）。符合 DESIGN.md 自声“以规范为准并同步修正 CSS”的治理。

## Decision

- **修契约**：`DESIGN.md §1.1` 表后补两行 + 一条 AA 注意：
  - `--warn: #b87333`（警示/次要强调/焦点环）——用在 surface 上正文约 3.4:1，**只作边框、图标、填充、焦点环，禁载正文**；
  - `--danger: #a03030`（破坏/校验错误）——在 surface 上正文约 5.8:1（AA 达标）。
- **同步 CSS 支柱**：
  - `apps/web/src/styles/global.css :root` 补同样的 `--warn`/`--danger`，并把 `.btn.secondary:hover` 残留的裸 `#b87333` token 化为 `var(--warn)`（同值）。
  - `prototypes/_tokens.css` 已是 `--sa-warn/--sa-danger` 同值，补同 AA 注释即对齐（不再是影子）。
- **改样板**：`prototypes/components.html`
  - 剔组件层裸十六进制：爻线/印章/select/卡片/toast 一律 `var(--sa-*)`（留色板卡片里 `code` 显示 token 值属“文献展示”，不算违反）。
  - Toast 成功点 `#69db7c→var(--sa-ok)`；卡面 `#fff→var(--sa-surface)`；墨 `#1b1a17→var(--sa-text)`。
  - 动爻“不只靠颜色”：`.is-moving` 在位标后补 “·动” 字诀（颜色+文字双码）。
  - 沙盒选择器补 `min-height: var(--sa-tap-target)`（44px）。
  - 补第 4 态**极端数据**展示（六爻皆动 + 超长卦辞折行）对齐 DESIGN.md §0-6 的 空/加载/错误/极端。
  - 修伪锚点：骨架标题去掉凭空引用的 “§4.5”（本不存在），改标 §0 四态；排版示例把 “quote/卦辞宋体” 独立成行（§3 role）修正犯的宋黑错用。
- 外部分模型校验（oracle/reviewer 双轮）：判定“契约与实现双方均有责”，建议一致为先修契约；第二轮确认本轮修复满足评审缺陷清单与 AA 约束。

## Consequences

- DESIGN.md 现为 11 个 token（§1.1），warn 具体 AA 边界、danger 语义化，样板能回到“纯 token”表达，shadow 色板归位合法。
- 待办/未做（本期范围外）：
  - DESIGN.md §1.3 双主题示例表仍是代表性子集，未把 warn/danger 一并列暗色目标值；扩展暗色主题时需同步（可后补）。
  - `prototypes/_tokens.css` 与 `global.css` 其它历史表头/行（如 `.btn` 的过渡时长类）仍沿用未提交的工作区版本，未在本轮逐一审计。
