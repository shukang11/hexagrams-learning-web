# Agent Note: Astro 退场与 Next-only 演进路线图

Status: proposed — **终态已基本达成**（`apps/web` 已删、`bun run check` 全绿、主路由 React 化、`@hlw/web-shared` 单真源）；本 Note 保留分阶段清单供归档时对照，待移入 `implemented/` 并补 Proposal 模板字段。

## Problem

1. **双前端真源**：`apps/web`（Astro）与 `apps/web-react`（Next）并存；`src/lib/` 近乎全量复制，契约测试也各跑一份。
2. **混合架构**：多页仍为 `useEffect` + `scripts/*/init*()` + `getElementById`，继承 Astro View Transitions 时代的幂等与注释，不符合 React/Next 的 RSC + client island 惯例。
3. **工具链耦合**：`scripts/emit-start-page-tsx.ts`、`scripts/extract-gua-view-css.ts` 等仍从 `apps/web` 读源；改 React 站仍可能被要求「先改 Astro」。
4. **功能 parity 未完成**：卦详（`/gua/[slug]`）相对 Astro 仍缺 `HeroPanoramic`、`buildTeachingPayload`、关系矩阵与完整类象/爻辞区块等（React 侧曾出现 `teachingJson: "{}"` 占位）。

## 终态定义（Goal 验收标准）

下列条件**全部**满足后，方可删除 Astro 并标记本 Note `implemented`：

| # | 验收项 | 证据 |
|---|--------|------|
| A1 | 仓库无 `apps/web` 生产路由包（可保留只读归档至删除，或整树删除） | 目录树 + `package.json` workspaces |
| A2 | 根 `dev` / `build` / `check` 仅指向 `apps/web-react`；无 `dev:astro` / `build:astro` | 根 `package.json` |
| A3 | 无脚本依赖 `apps/web/**` 作为生成源 | `scripts/` grep |
| A4 | 路由 parity：`/`、`/start/`、`/result/`、`/gua/`、`/gua/[slug]/`、`/wiki/`、`/wiki/[slug]/` 与当前产品规格一致 | `link-contract` + 手工 smoke |
| A5 | 卦详 parity：教学抽屉、四维关系、沙盒、爻辞/类象维度与 `docs/topics/knowledge-model/hexagram-dimensions.md` 一致 | 组件对照 + 可选视觉回归 |
| A6 | Wiki：全部 `.md` / `.mdx` 篇目可渲染；交互 MDX 组件行为与 Astro 站等价 | 构建产物页数 + 交互 smoke |
| A7 | 共享逻辑**单真源**：`gua-detail-helper`、`wiki-content`、`storage`、`url` 等不再双份维护 | 单一 package 或仅 `web-react/src/lib` |
| A8 | 客户端 bundle 仍不含 detail 全量字段 | `apps/web-react/src/bundle-guard.test.ts` |
| A9 | `bun test` + `bun run check` 全绿；`next build` 开启 ESLint（移除 `ignoreDuringBuilds`） | CI / 本地命令 |
| A10 | 文档与 `AGENTS.md` 模块图仅描述 Next 站；`data-pipeline` 等无 Astro endpoint 表述 | `spec-anchor verify`（若触达 docs） |

**刻意不在范围**（与既有决策一致）：`/history` 留档页保持下线，除非产品单开需求。

## Alternatives considered

1. **长期双栈**：Astro 对照 + React 生产。否决：双份 `lib` 与同步脚本持续漂移，Agent 与人都无法判断真源。
2. **Big-bang 重写**：一次性删 Astro 并全 React 化。否决：卦详/起卦交互体量大，需分阶段 parity + 门禁。
3. **保留 `scripts/` 永久层**：仅把 Astro 删掉。否决：DOM 脚本层应随页迁移逐步收缩，终态以 React 状态为主、`scripts/` 为空或仅测试辅助。

## 目标架构（React 最佳实践）

```text
apps/web-react/
  app/                    # 薄路由；默认 Server Component
  components/
    ui/                   # shadcn 原子
    sa-primitives.tsx     # sa-card / sa-badge（与 dom-atoms 同源）
    <domain>/             # gua、wiki、start、result — 按域拆分
  lib/                    # 或迁至 packages/web-shared（见阶段 2）
    *-contract.test.ts    # 行为与 DOM/链接契约
  hooks/                  # 起卦、分享 URL、主题（新增，承接 scripts 逻辑）
```

原则：

- **默认 RSC**：静态文案、SEO、`listHexagramDetails` 等在 Server Component 完成。
- **Client island 最小化**：仅交互（起卦动画、Tab、沙盒、抽屉、主题切换）。
- **无 `astro:*` 事件**；导航用 Next `Link` + 组件 remount，幂等守卫仅保留在仍使用 imperative 的过渡期。
- **类型**：消除 `scripts/*` 与 `gua-detail-client.ts` 的 `@ts-nocheck`；边界用 zod/显式 config 类型。
- **数据**：构建期 `@hlw/data/detail`；浏览器仅 `summary` + `fetch /data/hexagrams/{id}.json`（现状保持）。

## 分阶段演进

### 阶段 0 — 冻结 Astro 为只读对照（1 PR）

- [ ] `git mv apps/web apps/web-astro-archived`（与 `apps/web-react/AGENTS.md` 表述对齐）。
- [ ] 根 `package.json`：`dev:astro` / `build:astro` 改为指向 archived 路径或标记 `@deprecated` 并在阶段 4 删除。
- [ ] 在 `apps/web-react/AGENTS.md` 声明：**禁止**再改 archived 树，除非为提取历史 markup 的一次性搬迁。
- [ ] 登记本 Note 为迁移总入口；更新根 `AGENTS.md` 模块图。

### 阶段 1 — 功能 parity（多 PR，优先级最高）

**1.1 卦详 `/gua/[slug]`**（阻塞删 Astro）

- 从 archived 移植或等价实现：`HeroPanoramic`、`RelationMatrix`、`EvolutionSandbox`、`YaoListSection`、`SymbolismSection`。
- 接入 `buildTeachingPayload` → 抽屉与属性胶囊；删除 `teachingJson: "{}"`。
- Tab：WAI-ARIA roving tabindex（对齐 Astro）。
- 验收：逐卦 spot check + 契约断言关键 DOM id / `data-*`（若仍保留 client 脚本则扩 `link-contract` 式 id 门禁）。

**1.2 Wiki 交互 MDX**

- 核对 `YinYangWikiArticle`、`MovingLinesWikiArticle` 与 archived `components/wiki/interactive/*` 行为一致。
- `WikiToc` / 侧栏滚动若缺失则补齐。

**1.3 起卦 / 结果 / 首页**

- 对照 archived 做交互 smoke（铜钱、手动、数字、时间、分享链接、复制提示词）。
- `/result`：将 route 内 markup 抽到 `components/result/result-page.tsx`（结构整理，可仍调用 `initResultPage`）。

**1.4 卦索引 `/gua`**

- React 视图组件（`WenwangPairsView` 等）已存在；确认世爻/进阶开关/卦序歌与 archived 一致。
- `gua-index-views.css`：**迁入**各组件 co-located CSS 或 `styles/pages/gua-index/`，删除 `extract-gua-view-css.ts` 对 Astro 的依赖。

### 阶段 2 — 共享库单真源（1–2 PR）

- [ ] 新建 `packages/web-shared`（或 `packages/site-lib`）：迁入与 UI 框架无关的 `lib/*`（`url`、`storage`、`gua-detail-helper`、`wiki-content`、`wiki-catalog` 等）。
- [ ] `apps/web-react` 改为 `import from '@hlw/web-shared'`；删除 archived 内重复文件。
- [ ] `wiki-content` 的 `parseFrontmatter` 改为 `@hlw/data` 公开导出，避免 `packages/data/scripts/` 泄漏。
- [ ] `bun test` 契约测试随 package 迁移（或保留在 web-react 扫 package 导出）。

### 阶段 3 — React 化 `scripts/`（按页 PR，可并行）

建议顺序（风险从低到高）：

| 页 | 现状 | 目标 |
|----|------|------|
| `/` | `initHomePage` | `useRouter` + controlled input |
| `/start` | `initStartPage` + 子模块 | `StartPage` 内 hooks；删除 `emit-start-page-tsx.ts` |
| `/gua` | `initGuaIndexPage` | lens/search 用 React state；虚拟化可选 |
| `/result` | `initResultPage` | 以 `CastingResult` 为 state 渲染；fetch detail 保留 |
| `/gua/[slug]` | `gua-detail-client` | Tab/沙盒/抽屉 React；lookup map 改为静态 JSON 或共享 hook |

每页迁移后：

- 删除对应 `scripts/<page>/` 或缩为薄适配层。
- 更新 `*-contract.test.ts`（断言 React 入口而非 `init*`）。
- 移除该页 `dataset.*Bound` 幂等（不再需要）。

### 阶段 4 — 删除 Astro 与遗留（1 PR）

- [ ] 删除 `apps/web-astro-archived` 整树。
- [ ] 删除 `scripts/emit-start-page-tsx.ts`、`scripts/extract-gua-view-css.ts`、`scripts/extract-astro-inner.ts`（若已无引用）。
- [ ] 删除 `apps/web` 相关 devDependencies（workspace 条目）。
- [ ] 全库 grep `astro` / `apps/web/src` 文档链接，改为 `web-react` 或 `packages/web-shared`。
- [ ] `next.config.ts`：`eslint.ignoreDuringBuilds: false`；清理未使用依赖（`next-mdx-remote`、`react-hook-form` 等以 grep 为准）。

### 阶段 5 — 加固（持续）

- [ ] `link-contract` 扩展：`getElementById` / `querySelector('#…')` 与 TSX id 并集（移植 Astro 站规则）。
- [ ] 可选：Playwright smoke（起卦一条 happy path）。
- [ ] `DESIGN.md` / 原型与 `web-react` token 单一真源确认。

## 风险与缓解

| 风险 | 缓解 |
|------|------|
| 卦详迁移漏字段 | 以 `HexagramDetail` + `hexagram-dimensions` topic 做 checklist；bundle-guard 防 detail 泄漏 |
| CSS 级联顺序变化 | 继续 `css-contract`；拆分 CSS 时保持 `@import` 顺序不变（见 archived AGENTS） |
| 双写回潮 | 阶段 2 后 CI 禁止 `apps/web-astro-archived` 存在时的 duplicate lib 路径 |
| Next 全页 client 导致 SEO 变差 | 阶段 3 每页迁完即收回 `"use client"` 范围 |

## 相关链接

- 根 [AGENTS.md](../../AGENTS.md) · [apps/web-react/AGENTS.md](../../apps/web-react/AGENTS.md)
- [docs/architecture.md](../../docs/architecture.md)
- 已实现拆分参考：`.agents/notes/implemented/2026-09-27-gua-detail-css-split.md`、`2026-09-27-result-page-split.md`

## 当前进度（手动维护）

- [x] 根 `dev`/`build` 默认 `web-react`
- [x] 契约测试镜像至 `web-react`
- [x] 阶段 0：`apps/web` 已从仓库删除（`git rm -r`）
- [x] 卦详 parity（React：Hero/关系矩阵/沙盒/爻辞/类象/序卦链 + `buildTeachingPayload`）
- [x] 根 `bun test` 排除 `apps/web`（`scripts/test-scope.test.ts` 守护）
- [x] 首页 `/` React 化（不再 `initHomePage`）
- [x] `packages/web-shared`（初版；`apps/web-react/src/lib` 多为再导出）
- [x] `apps/web` 退出 workspace；移除 `dev:astro` / `build:astro`
- [x] `src/scripts/` 已删除；逻辑迁至 `hooks/`（`dom-scripts-retirement.test.ts` 守护）
- [x] `/start` 四模式 React 化（`coin|manual|number|time` cast panels）；`hooks/start` 仅 `cast-mode.ts`
- [x] `/gua` 全交互 React 化（筛选 chip、卦序歌伴读、`gua-index-filters`）；已删除 `initGuaIndexPage`
- [x] 卦详 Tab / 教学抽屉 / 爻变沙盒 React 化（已删除 `gua-detail-client`）
- [x] Astro 树删除 + `scripts/astro-retirement.test.ts` 守护
- [x] `/result` React 化：`useResultPage` + `CompareYaoList` + `result-page-helpers`（无 `initResultPage` / DOM 占位）
