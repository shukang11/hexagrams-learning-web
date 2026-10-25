# 文档宪法

本页定义 `docs/` 的写作与分层规则。

## 文档结构

产品规格以 **`docs/topics/<kebab-case>/`** 为唯一真源。`architecture.md` 只导航，扩展点只链 topics。

人写 topic `00-index.md` 四节：范围 / 行为契约 / 失败与边界 / 相关链接。同目录可增 `01-…md` 等补充页。

决策记在 `.agents/notes/`，不写进产品规格。

目录因真实内容启用，不因未来需要预建。

## 七条军令

1. **每个事实一个家**；复述改为链接。`architecture.md` 只导航，不写操作级细则。
2. **先判 tutorial 还是 reference**；两者分开，混写要拆。
3. **写当前状态**。变更史进 git 或 `.agents/notes/`；不要写「以前 / 现在改成」。
4. **非平凡改动**同变更新增或更新一篇 `.agents/notes/`。
5. **产品规格**不写内部工具命令，也不写原型模板文件名（`_template.html`、`_tokens.css`）。
6. **注释与公开文档**写完整契约（行为、失败、所有权），不写推理过程与测试走读。
7. **链接用相对 Markdown 路径**；改名必须同变更修完全部入链。

## Slop 检查单

- 同一规则是否在多个家重复？只保留一处，其余改链接
- 是否在 `docs/` 产品页写了变更史叙事（「以前 / 现在」）？
- `implemented/` Note 是否仍含 `## Proposal` 或验收清单语气？
- 交叉引用是否用相对 Markdown 路径？

## 分层

| 路径 | 职责 |
|------|------|
| `docs/README.md` | 规格文档索引 |
| `DESIGN.md`（根目录） | 设计规范：token、组件状态、文案与动效（token 实现在 `apps/web/src/styles/tokens.css` 与 `globals.css`） |
| `docs/architecture.md` | 薄总图：组成、主链路、扩展点表 |
| `docs/topics/<kebab-case>/` | 产品规格唯一真源 |
| `.agents/notes/` | 决策与提案 |

## 参考

- 根 [`AGENTS.md`](../AGENTS.md) — 项目级 Agent 约定
- [`.agents/notes/README.md`](../.agents/notes/README.md) — Note 格式与生命周期
