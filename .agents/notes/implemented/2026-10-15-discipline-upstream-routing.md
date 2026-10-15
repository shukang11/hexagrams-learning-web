# Agent Note: 笔记军纪的归属裁决——哪些进上游、哪些本仓自持

Status: implemented — 四类 delta 逐条裁决；上游侧随 spec-anchor 0.9.0 发布，本仓侧随本篇落地

## Problem

2026-10-14 本仓在 spec-anchor 的 L 档框架之上自己加过一轮「笔记军纪」，共四类 delta：

1. `.agents/notes/README.md` 的**粒度规则**（一篇 Note = 一个决定，不是一次改动）；
2. `proposed/` **定位收窄**（只放待裁决的决定，不用提案记进度）；
3. `proposed/` **90 天停留上限** + 本地门禁 `scripts/notes-hygiene.test.ts`；
4. 根 `AGENTS.md` 的**验证分层表**与两条纪律（一次只允许一个写者 / 不并发跑构建）。

问题不是这些规则对不对，而是**它们被发明在框架的下游**：同一规则会在每个消费仓各写一份而漂移，本仓与上游模板的文本分叉也不会自己消失。默认选项「留在本仓」等于把一个通用规则私有化，而没有任何机制会提醒这件事。

对过上游之后，还看见两件只靠仓内读不出来的事实：

- **文本与 gate 的落地性相反。** 文本模板是 `writeIfAbsent` + `mergeRootAgentsMd` 早退，**只对新项目有效**；gate 在引擎侧、随 CLI 升级**对所有存量仓生效**。所以「上游化」对这两类东西的价值完全不同。
- **本仓那条规则其实没在被跑。** `bun run verify` 从不调用 `spec-anchor verify`，仓库也没有 CI。于是「把规则交给上游 gate」在本仓等于交给一个没人跑的门禁——正是 §5 第 5 条记录过的失效形态（红灯挂在 HEAD 上没人跑）。

## Alternatives considered

1. **四类全部本仓自持**（零协调成本）。否决：(1) 与 (3) 跟项目无关，任何消费仓都会需要；分叉会随每个新项目复制一次。
2. **四类全部上游化。** 否决：(4) 不成立——分层验证表的判据是 `next build` / `.next` 这类**项目构建事实**，引擎仓没有构建步骤，模板带不动；失败签名（两个 `next build` 抢同一个 `.next`）是 Next 专属，通用化不了。
3. **按「文本 / gate」的不对称分流**（采纳）：需要跟随演进的规则尽量落 gate，只是定义与判据的落文本。
4. **给「已裁决但未完成」指定统一的家**（`docs/topics/overview/roadmap.md`）。否决：上游没有这个家，为它新增文档层会撞 `docs.layers ≤ 3`；且 gate 只能查「声明存在」，查不到「它被更新」，换来的是一件机器只保护其存在性的人工工件。
5. **用 gate 检出「已裁决却留在 `proposed/`」**（`proposedBannedHeadings`）。上游先提、后自己撤回：判据被反例证伪——`## Decision` 可以合法表示「本轮不做」的**延后裁决**（反例就在上游自己仓里）。降级为 warn 也只是让一个方向错的判据持续报警。
6. **删掉本地 test 但不接电路。** 否决：等于把这条规则变成装饰，理由同 Problem 的第二条。

## Decision

| 项 | 归属 | 落点 |
|----|------|------|
| 粒度规则 | 上游 | 模板 `.agents/notes/README.md` |
| `proposed/` 定位收窄 | 上游 | 同上 + 引擎侧 gate |
| 90 天停留上限 | 上游 **gate** | `notes.staleness`：`site.config.yaml` → `docs.notes.maxProposedAgeDays`（缺省 90，`0` 关闭），**warn**，取龄用文件名日期，不用 fs mtime |
| 本地 `scripts/notes-hygiene.test.ts` | **删除** | 命名检查与上游 `notes.format` 重复，时效与 `notes.staleness` 重复 |
| 验证分层表 + 两条纪律 | **本仓自持** | 根 `AGENTS.md` §4（拟另立技能库，不在本轮） |

配套三件：

- **门禁链接线**：新增 `verify:docs = spec-anchor verify`，同时挂进 `verify:fast` 与 `check`。理由是 §4 的判据表把 `docs/**`、`.agents/**` 的改动派给 `verify:fast`——不接那一层，文档门禁就永远不会为文档改动而跑。
- **region 边界写进声明**：本仓根 `AGENTS.md` 无托管区，整份属项目自定；框架级规则的家是 `docs/AGENTS.md` 与 `.agents/notes/README.md`；与上游模板对齐时唯一切点是托管区，故本文件不在切点内。
- **搬上游模板文本时落实 `## Follow-ups` 约定**：未完成的遗留工作写进 `implemented/` 的 `## Follow-ups`，每项一行「指向进度载体的链接 + 关闭条件」，不再写进提案。

## Consequences

- 本仓不再持有笔记纪律的实现，只有引用与增量。上游改阈值或文案后本仓自动跟随（gate 在引擎侧，`spec-anchor` 升级即生效）。
- `verify:fast` 从约 0.7 秒变为约 2.5 秒；`verify` 链现在依赖 PATH 上的 `spec-anchor`（外部二进制，非 devDependency）。缺它时红的是「命令不存在」，不是契约问题。
- 「已裁决就搬走」**没有**专属 gate，由 `implementedBannedHeadings` 在搬迁时强制改写正文兜住。这是有意的：判据（`proposed/` 出现 `## Decision` 即未搬走）已被反例证伪。
- 上游自陈的边界：引擎仓仍不跑 `verify`，所以除 notes 域外，其余 gate 的误伤面仍靠人工判断。
- 本仓 `proposed/` 现有 7 篇，最老的是 2026-09-21。`notes.staleness` 是 **warn**，它不会拦住任何提交——拦不住正是它被定为 warn 的原因（存量仓不追溯 fail），所以本仓的时效纪律现在**只提示、不设防**。
- 上游把 `docs/AGENTS.md` 的字数上限由 1200 提到 1300，本仓文件里那句「1200」已同步；这一类漂移没有对账机制（见 Follow-ups）。

## Follow-ups

- region opt-out 契约（上游 proposed）：关闭条件 = 上游裁定「START 无 END」处置并发布实施后，本仓根 `AGENTS.md` 改为顶格 `<!-- spec-anchor:no-agents-region -->` + 声明改写。进度见 [AGENTS.md §6](../../../AGENTS.md)。
- 模板文本 write-once 分叉：关闭条件 = 出现一条对账，使「本仓副本与上游模板的差异」可见。进度见 [AGENTS.md §6](../../../AGENTS.md)。
