# Agent Notes

决策与提案记录。不进 spec-anchor 预览。

## 布局

```text
.agents/notes/
  proposed/      # 待裁决的决定（裁决后移入 implemented/ 或 rejected/）
  implemented/   # 已落地的决策（保持与现状一致）
  rejected/      # 已否决的提案
  archived/      # 不再进默认读序的历史（可选）
```

文件名：`yyyy-mm-dd-topic.md`（日期为首次提出日）。

没有笔记的生命周期目录放一个 `.gitkeep` 保位 —— 空目录不进 git，`clone` 后会消失。

## 何时写一篇（非平凡）

以下任一成立即应新增或更新 Note（verify 检查正文骨架）：

- 改变用户可见行为或 API 契约
- 改变跨模块/跨目录的共享约定
- 改变磁盘、网络或配置文件格式
- 改变安全假设或信任边界

纯机械编辑（错别字、格式、无契约变化的更名）可豁免。

## 一篇 Note 写多大（粒度）

**一篇 Note = 一个决定**，不是一次改动、一个页面或一个批次。

判据：把两篇 Note 的 `## Problem` 对调，若读者不觉得别扭（两段 Problem 说的是同一个待解问题），它们就该是一篇。

- 同一决策模式在不同页面 / 模块重复出现（例如「拆文件」「换命名」），合并为一篇，各页面作为 `## Consequences` 的条目列出。
- 反过来，一篇的 `## Problem` 里出现两个可各自独立裁决的问题，应拆成两篇。

本节无机械 gate，靠编辑判断（`verify` 只检查正文骨架）。

本条不是形式要求。实测 2026-10-14：全库 40 篇里 22 篇来自 4 天，其中 2026-09-27 一天 10 篇 / 80 KB（占全库 34%），而其中 6 篇是同一个「拆文件」模式的不同页面，`## Problem` 基本可互相替换。合并不丢信息，只会让它更好查。

## 文件头（全生命周期共有）

```markdown
# Agent Note: <title>

Status: <按下方对应生命周期格式填写>

## Problem
…

## Alternatives considered
…
```

四种合法格式：

- `proposed/`：`Status: proposed`，可追加 ` — <一行原因>`
- `implemented/`：`Status: implemented`，可追加 ` — <一行原因>`
- `rejected/`：`Status: rejected — <一行原因>`，原因必填
- `archived/`：`Status: archived`，可追加 ` — <一行原因>`

`Status:` 必须与所在生命周期目录一致；原因必须是同一行的非空文本。**所有目录**都必须有 `## Problem` 与 `## Alternatives considered`。

### `proposed/`

**待裁决队列，不是进度板**：裁决后一律移入 `implemented/` 或 `rejected/`；未完成的后续工作写在 `implemented/` 的 `## Follow-ups`，不要用提案记进度。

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
```

`implemented/` 中不得出现 `## Proposal`（表示未改写的提案残留）。需继续追踪的遗留工作写进可选章节 `## Follow-ups`：每项一行「指向项目进度载体的链接 + 关闭条件」，不写进度叙事。本仓的载体是 [路线图](../../docs/topics/overview/roadmap.md) 与 [AGENTS.md §6](../../AGENTS.md)。

### `rejected/`

保留提案期章节；裁决写在 `Status:` 行。

### `archived/`

**不再进默认读序**的历史 Note。归档收窄的是检索面，不是删除内容，也不等于「作废」——一条已内化的 Note 可能正是你现在要改的那个检查的出处。是否归档由两问决定：

- **它防的那个风险还在吗？**（归人：只有你知道需求还在不在）
- **现在是谁在防 —— 机器自动触发，还是靠人记住？**（可查：去读 gate / 测试）

| 风险 | 谁在防 | 处置 |
|---|---|---|
| 仍在 | 靠人记 | 留在 `implemented/`，不归档 |
| 仍在 | 机器守 | 归档，降级为「出处」 |
| 没了 | 任意 | 归档，作废 |

归档的两格只能靠 `Status:` 行的一行原因区分，格式都是 `Status: archived`：

- 已由机器守 → 原因写它内化到了哪，并**指向真实存在的路径**（如 `Status: archived — 已内化到 manifest 的 implementedBannedHeadings`）。找不到真在守的 gate / 测试 / 数据，就是还靠人记，不要归档。
- 风险已消失 → 原因写作废的理由（如 `Status: archived — 个人本地工具，无此需求，不再追踪`）。

归档不新增必选章节：`## Problem` 与 `## Alternatives considered` 仍必选，其余自由。

## Note 专属 Slop 检查

- `Status:` 是否与所在生命周期目录一致？
- `implemented/` Note 是否仍含 `## Proposal` 或验收清单语气？
- 第一个 `##` 是否为 `## Problem`？

## 交叉引用

Note 之间用相对 Markdown 链接，不要裸写编号。
