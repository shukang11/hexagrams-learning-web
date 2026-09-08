# Agent Note: 根目录引入 DESIGN.md 设计规范

Status: implemented — 首版设计契约落地，token 语义与 global.css 现有变量对齐

## Problem

界面产出缺少单一设计约束源：颜色、间距、字号、文案、动效规则散落在 global.css 与各组件里，交互状态（hover/active/disabled 各该变多深）无明确约定，AI 生成界面时自由度大、风格难稳定。

## Alternatives considered

1. **写入 docs/topics/ 作为产品规格 topic** — 设计 token 规范面向代码生成，与 CSS 实现同源；放 docs 会增加规格层与执行的隔阂，且与"产品口径"文档混层。
2. **仅扩展现有 AGENTS.md** — 根 AGENTS.md 是工程约定，塞设计规则会膨胀且跨职责；docs/AGENTS.md 有 1200 字预算，不可承接。
3. **根目录 DESIGN.md（采纳）** — 参照 Vercel design.md 的做法：设计规范独立成文、靠近代码，语义 token 与 global.css 对齐，作为界面生成的单一契约。

## Decision

- 根目录新建 `DESIGN.md`：设计原则、颜色（角色×状态映射 + 双主题预留）、间距（4px 基数 9 档）、字体角色表、文案规范、动效档位表、无障碍、拒绝清单、组件速查、审查顺序。
- `docs/README.md` 索引登记；`docs/AGENTS.md` 分层表登记归属。
- token 语义以现有 `global.css`（:root 变量）为事实基础，如 `--bg`/`--surface`/`--text`/`--accent`/`--line`/`--ok` 等。
- 配套 `.agents/notes/implemented/2026-09-03-design-system.md` 记录本决策。

## Consequences

- 正面：AI 与开发者生成界面时有可执行的设计契约；状态、文案、动效规则不再靠猜；后续新增 UI 先过 DESIGN.md §9 审查顺序。
- 边界（已知未做）：
  - 暗色主题仅作目标值预留（§1.3），未实现；
  - 间距 token（`--space-*`）暂未在 CSS 落地为变量，规范先行，代码逐步对齐（§2.3 禁止造新值，冲突时以规范移植）；
  - 现有组件的 180/220ms 过渡时长统一归入 150ms 档，属渐进迁移。