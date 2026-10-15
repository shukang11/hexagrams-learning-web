# Agent Notes

决策与提案记录。不进 spec-anchor 预览。

## 布局

```text
.agents/notes/
  proposed/      # 待裁决队列（裁决后移出）
  implemented/   # 已落地的决策（保持与现状一致）
  rejected/      # 已否决的提案
  archived/      # 冻结的历史（可选）
```

文件名：`yyyy-mm-dd-topic.md`（日期为首次提出日）。

**停留上限**：`proposed/` 里的提案超过 `site.config.yaml` 的 `docs.notes.maxProposedAgeDays`（默认 90 天，`0` 关闭）时，`spec-anchor verify` 报 warn（`bun run verify:fast` 已包含这一步）。超期要求二选一：裁决（`implemented/` 或 `rejected/`），或确认放弃后删除。取龄一律用文件名日期，不用 fs mtime。

## 何时写一篇（非平凡）

以下任一成立即应新增或更新 Note（verify 检查正文骨架）：

- 改变用户可见行为或 API 契约
- 改变跨模块/跨目录的共享约定
- 改变磁盘、网络或配置文件格式
- 改变安全假设或信任边界

纯机械编辑（错别字、格式、无契约变化的更名）可豁免。

**一篇 Note = 一个决定，不是一次改动。** 同一模式的多处同类改动记一篇，用一节「涉及范围」列出各处（例如一次批量拆分多个页面，是一篇而不是每页一篇）。

判据：**如果两篇 Note 的 `## Problem` 可以互相替换，它们就该是一篇。**

这条不是形式要求。实测 2026-10-14：全库 40 篇里 22 篇来自 4 天，其中 2026-09-27 一天 10 篇 / 80 KB（占全库 34%），而其中 6 篇是同一个「拆文件」模式的不同页面，`## Problem` 基本可互相替换。合并不丢信息，只会让它更好查。

## 文件头（全生命周期共有）

```markdown
# Agent Note: <title>

Status: proposed | implemented | rejected — <一行原因>

## Problem
…

## Alternatives considered
…
```

`Status:` 必须与所在生命周期目录一致。**所有目录**都必须有 `## Problem` 与 `## Alternatives considered`。

### `proposed/`

**待裁决队列，不是进度板。** 裁决后一律移入 `implemented/` 或 `rejected/`；未完成的后续工作写进 `implemented/` 的 `## Follow-ups`，**不要用提案记进度**——提案一旦被当成进度跟踪器，它就既不会落地也不会被否决，只会一直躺着。

在共有骨架之上追加：

```markdown
## Proposal
## Acceptance criteria
## Risks
```

### `implemented/`

在共有骨架之上追加：

```markdown
## Decision
## Consequences
## Follow-ups   # 可选：需继续追踪的遗留工作
```

`## Follow-ups` 每项一行：**指向项目进度载体的链接 + 关闭条件**（本仓的载体是 [路线图](../../docs/topics/overview/roadmap.md) 与 [AGENTS.md §6](../../AGENTS.md)），不写进度叙事。

`implemented/` 中不得出现 `## Proposal`（表示未改写的提案残留）。

### `rejected/`

保留提案期章节；裁决写在 `Status:` 行。

## Note 专属 Slop 检查

- `Status:` 是否与所在生命周期目录一致？
- `implemented/` Note 是否仍含 `## Proposal` 或验收清单语气？
- 第一个 `##` 是否为 `## Problem`？

## 交叉引用

Note 之间用相对 Markdown 链接，不要裸写编号。
