# Agent Note: 「可查」速查组上线与 /wiki 四阶路线卡

Status: implemented — 三篇存量页补齐 frontmatter 上线，跨组「可查」有了成员，/wiki 顶部给出起步顺序。

## Problem

`TREE_GROUPS` 里声明了 `reference`（可查）分组，但没有任何篇目用 `tree: [reference]` 声明归属，
所以它一直是空组、不渲染。同时三篇已经写好的存量页（八卦速查总表、八宫与世爻、断卦规则）没有
frontmatter，`listWikiArticles()` 判定为未就绪，一条都上不了站；其中《断卦规则》里的
`<YaoPositionDrill drill="liu-chong-he" />` 因此从未执行过。

另一侧，`/wiki` 只有五阶树。树适合查阅，不回答「第一次来从哪儿开始」。读者看到的是 23 条平铺链接，
没有先后。

## Alternatives considered

- **把路线卡做成第六个树分组**：树是「篇目归属」的事实，路线卡是「阅读顺序」的建议。混进去后
  同一篇会在树里出现两次，分组语义也会从「知识簇」漂移成「课程」。
- **直接删除空的可查组**：速查表确实存在（八卦属性、八宫世爻），删组等于承认知识库里没有可查层。
- **只加 frontmatter、不做路线卡**：能上线，但首访仍然面对一张没有入口的目录。
- **把《断卦规则》留在 `.md`、去掉练习**：`liu-chong-he` 是六冲六合唯一的动手入口，去掉等于把刚接通的题组闲置。

## Decision

- 三篇补 `slug` / `order` / `kind: concept` / `cluster`：
  八卦速查总表 `tree: [reference]`（跨组，进「可查」）、八宫与世爻 `tree: [deduction, reference]`、
  断卦规则 `duan-gua-gui-ze`。
- 《断卦规则》改名为 `.mdx`，因为它「表 + 练」并存：GFM 表格走 `remark-gfm`，
  练习走 MDX 组件映射。`.md` 的自研渲染器没有组件能力。
- `/wiki` 顶部新增四阶路线卡（符号与五行底座 → 周期与爻位规律 → 京房八宫过 64 卦 → 纳甲装卦进阶），
  每阶只给两个真实入口；下方 `TREE_GROUPS` 五阶树原样保留。
- 两篇正规化正文里的 `[[]]` 换成站内路由链接，`legacy-obsidian-baseline.json` 因此清空（只收窄，不新增）。

## Consequences

- 知识页 23 → 26 篇；`order` 24/25/26 不与既有篇目撞号（门禁 `wiki-content.test.ts` 守着）。
- 「可查」组从空组变成 2 篇，左树与 `/wiki` 封面同时出现。
- 《断卦规则》现在有 slug，旧的「无 slug、不上线」表述已在 `syllabus` / `roadmap` / `content-map` 同步改写。
- 改名后同步修了 `gua/03_推演系统/六爻预测/README.md` 的入链（改名必须修完全部入链，见 `docs/AGENTS.md` 军令 7）。
- 基线清空后，任何新增 `[[]]` 都会直接红，不再有存量豁免。
