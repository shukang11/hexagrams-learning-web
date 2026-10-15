# AGENTS.md

本文件是 Agent 进入本代码库的唯一总入口与交通地图。

> **托管区边界**：本文件**没有** spec-anchor 托管区（`<!-- spec-anchor:docs-framework -->` / 对应结束标记），整份属**项目自定**。
> 框架级规则的家在 [`docs/AGENTS.md`](docs/AGENTS.md)（文档宪法：`docs/` 的分层与写作规则、七条军令）与 [`.agents/notes/README.md`](.agents/notes/README.md)（笔记体例与生命周期）——两份与 spec-anchor 上游模板内容基本重合，本仓在其上另有增量。
> 与上游模板对齐时，**唯一切点是托管区**：托管区内归上游，托管区外归项目。本文件不在切点内，因此对齐不得整份覆盖；要动，先按 region 语义把框架级规则归位。

## 1. 系统本质与绝对边界

- **系统本质**：面向 AI 工具用户的易经起卦与推演学习平台。**纯静态、无长期后端、无账号体系**。
- **数据策略**：
  - **易学知识真源**：本地 Markdown/MDX（`gua/`），构建期编译生成静态 JSON（`packages/data`）；
  - **用户记录**：纯本地浏览器存储（IndexedDB），不设云端数据库，**绝无 Supabase / D1 / Workers 后端**；
  - **卦象分享**：URL 参数紧凑编码（`v=1`），仅包含卦象结构，不落盘、不存敏感文本。
- **部署环境**：Cloudflare Pages 静态托管（Next.js `output: 'export'` 全量 SSG）。

## 2. 模块地图与所有权（Module Map）

| 路径 | 角色与职责 | 详细入口 |
|------|-----------|---------|
| `apps/web/` | **唯一生产** Next.js 静态 Web 应用（页面路由，IndexedDB，shadcn/Tailwind） | [apps/web/AGENTS.md](apps/web/AGENTS.md) |
| `packages/web-shared/` | 站点共享逻辑（原 `lib/` 单真源：存储、URL、卦详解析、Wiki 聚合） | [packages/web-shared/AGENTS.md](packages/web-shared/AGENTS.md) |
| `packages/core/` | 核心算法库（纯 TypeScript，无 UI 依赖，卦象换算、起卦变卦、分享编解码、AI 提示词） | [packages/core/AGENTS.md](packages/core/AGENTS.md) |
| `packages/data/` | 静态数据包（通过 `from-gua.ts` 从 `gua/` 编译静态 JSON 产物，向应用层暴露查询 API） | [packages/data/AGENTS.md](packages/data/AGENTS.md) |
| `apps/cli/` | 终端命令行起卦工具（直接运行 TypeScript，无构建步骤） | [apps/cli/AGENTS.md](apps/cli/AGENTS.md) |
| `gua/` | 易学知识体系与 64 卦正交 Markdown/MDX 唯一真源（层级 $\le 3$ 层的五大正交域） | [packages/data/AGENTS.md](packages/data/AGENTS.md) |

## 3. 任务开工读序（Progressive Disclosure）

严禁全库盲搜。根据当前任务类型进入对应专属入口：

1. **UI、前端排版、CSS 或交互任务** → 必读 [DESIGN.md](DESIGN.md) 与 [prototypes/components.html](prototypes/components.html)（非 UI 任务可跳过）
2. **产品规格、业务流程、文档修改** → 必读 [docs/AGENTS.md](docs/AGENTS.md) 与 [docs/architecture.md](docs/architecture.md)
3. **知识库正文（`gua/`）或数据生成** → 必读 [packages/data/AGENTS.md](packages/data/AGENTS.md)
4. **底层象数算法（排卦、变卦、编码）** → 必读 [packages/core/AGENTS.md](packages/core/AGENTS.md)
5. **教学内容与教程设计（写课、写表、写练习、改大纲）** → 必读 [docs/topics/learning-path/](docs/topics/learning-path/)（**先读该 topic 的 `00-index.md` 里的「教学规格读序」**；设计依据见 [.agents/research/tutorial-methodology/](.agents/research/tutorial-methodology/)）
6. **历史决策与设计意图** → 查阅 [.agents/notes/](.agents/notes/)

## 4. 改完必须做的验证（不可跳过）

**`bun run verify` 是本仓库对「没改坏」的唯一定义。** 任何改动完成后、提交之前：

1. 跑 `bun run verify`
2. 有红 → 修掉 → 再跑，直到全绿
3. **全绿才允许提交**

| 命令 | 用途 | 量级 |
|------|------|------|
| `bun run verify:fast` | 边改边跑的紧循环：`bun test` + 文档契约门禁 | 约 2.5 秒 |
| `bun run verify:docs` | 只跑 `spec-anchor verify`（文档契约门禁） | 约 2 秒 |
| `bun run verify:smoke` | 只跑核心链路冒烟（真实浏览器） | 约 2 秒 |
| `bun run verify` | **提交前必跑**：测试 + 文档契约门禁 + 生产构建 + 核心链路冒烟 | 约 33 秒 |
| `bun run cast` | 手工验证 CLI 起卦 | — |

**改动落在哪里，决定跑到哪一层。** 判据是「会不会改变站点产物或契约」，**不是「文档还是代码」**：

| 改动落在 | 跑到哪一层 |
|---------|-----------|
| `apps/**`、`packages/**`、`scripts/**`、根配置文件 | `bun run verify` |
| `gua/**`、`docs/**`、`.agents/**`、`AGENTS.md`、顶层 Markdown | `bun run verify:fast` |

两条说明：

- **能被豁免的从来不是「跑测试」，而是「构建与冒烟」（约 26 秒）**。`verify:fast` 只要两秒多，没有任何理由省它——省掉的恰恰是 `gua/` 上的真实门禁（`[[]]` 链接、死链、作者旁注泄漏、`order` 撞号）与 `docs/` 上的契约门禁。这些抓的是内容改动里的高频事故，不是形式。按「文档」一刀切免测，会正好放过它们。
- **文档契约门禁在 `verify:fast` 这一层，不在 `verify` 独有**：`verify:docs`（`spec-anchor verify`）同时挂在 `verify:fast` 与 `check` 上，所以 `docs/**`、`.agents/**` 的改动跑到 `verify:fast` 就覆盖了全部门禁。代价是 `verify` 链依赖 PATH 上的 `spec-anchor`（外部二进制，不是 devDependency）：未安装时红的是「命令不存在」，不是契约问题。
- **改 `gua/**` 时必须同时重跑 `bun run --cwd packages/data gen` 并提交生成物。** 目前没有门禁校验「生成物是否与真源同步」（见 §6），所以这一条现阶段靠纪律。

### 三条硬规则

- **`verify` 绿了但用户可见的功能坏了，视为验证本身的缺陷，按 P0 立即补，不允许当成「这次运气不好」放过。** 本仓库没有第二道关，绿灯就是唯一真相。
- **一次只允许一个 agent 写这个仓库。** 并发写入时 `verify` 的绿灯不可信：它可能是在对方写到一半的树上算出来的。动手前先确认没有别的会话在同一 cwd 工作。
- **不要并发跑 `verify` 或任何构建。** 两个 `next build` 共享同一个 `apps/web/.next`，会互相清空中间产物，让门禁**随机红**。它与上一条是同一类（上一条防源文件互相覆盖，这条防构建产物互相清空），后果也相同：绿灯不可信，人开始无视红灯。
  **失败签名**：构建在 `Collecting page data` / `Collecting build traces` / export 阶段报 `.next` 下某个 manifest 或 pack 的 `ENOENT`（`build-manifest.json`、`pages-manifest.json`、`*.nft.json`、`webpack/*.pack_`），而**首次编译与 `Generating static pages` 是过的** → 先确认有没有并发构建，**再怀疑代码**。（也可能是真被中断的构建，不是万能挡箭牌。不建议为此加锁文件：崩溃会留死锁，解锁成本高于偶发重跑。）

### 修 bug 时比上面多一步

上面那套只能证明「没改坏别人」，不能证明「这个 bug 修好了」。所以：

1. **先写一条能复现它的验证，确认它现在是红的**（红的才证明你真的复现了）
2. 改代码
3. 跑到绿
4. 跑 `bun run verify` 确认没改坏别的

核心链路冒烟在 `tests/smoke/`（零依赖，直接说 CDP 协议；不用 Playwright）。

## 5. 已复发的教训（十条以内，超了就合并）

这些是踩过坑且**已证实造成事故**的。写在入口，不埋在笔记里：

> 其中第 5–7 条同属**「静默失效」**一族：症状都是「构建绿、单测绿、页面坏」。**因此它们的检测手段必然不在源码层** —— 第 5 条要跑门禁，第 6 条要看构建产物里真的生成了 `<table>`，第 7 条要量几何。源码级检查对这一族一定会漏。

1. **搬家类重构（挪文件、拆组件、改目录）的等价性判定必须看构建产物，不能只比对源码文本。**
   事故：[.agents/notes/implemented/2026-09-27-page-and-style-splits.md](.agents/notes/implemented/2026-09-27-page-and-style-splits.md)。`:global()` 只在 `.astro` 的 `<style>` 里被剥离，抽成独立 CSS 后残留会让**整条规则被浏览器静默丢弃**，而文件体积与选择器顺序全都正常。
2. **改核心链路前，先确认 `bun run verify` 里有能看见它的断言。**
   现有门禁对「运行时初始化时序」类故障是盲的 —— 那正是两次线上事故的形态（`32aad3d` 软导航后交互全失效、`12babcc` `/start` 整页脚本死亡），当时 build 与全部单测都是绿的。
3. **新增门禁必须反向验证它会红**（注入一个已知的错，确认被拦下），否则就是真空绿灯。
   既有先例：`findDeadLinks` 的对抗样本与变异测试、`HARDCODED_COLOR_EXEMPT_BLOCKS` 清空后确认 8 处被报出。
4. **不要手写会漂移的清单。** 白名单式枚举（某目录允许哪些文件之类）一定会腐坏，改成命名规则或对账式检查。`lib-test-scope` 的白名单已经漂移过一次。
5. **`var(--x)` 用了必须在 tokens 里有定义或 fallback。**
   `--theme-ok` 曾经全仓库只有引用没有定义，`/about` 一条颜色规则从未生效。**注意这条的教训不是「检测不到」——门禁抓到了它，是红灯长期挂在 HEAD 上没人跑。**
6. **依赖「声明了」不等于「接线了」。**
   `remark-gfm` 在 `apps/web/package.json` 与 `bun.lock` 里躺了很久，却从未接进 `wiki-mdx.tsx`，于是 `.mdx` 里的 GFM 表格**静默降级**为带字面 `|` 的段落。之所以一直没暴露，是因为之前没有任何 `.mdx` 用过表格。**「从未被用到的组合」是最容易漏的门禁盲区**：新语法/新形态第一次上场时，要顺带确认它的渲染路径真的通了，而不是假定在 package.json 里就算接好了。
7. **进 wiki 正文的组件，样式选择器必须限定在组件命名空间内。**
   `.doc-body p` / `.doc-body ul, ol, blockquote`（类+元素，0-1-1）会**静默压过**组件内的裸类名（0-1-0）的 `max-width` / `margin` / `padding-left` / `color`。症状是「看着只是差一点」：依据列表比题板宽出一截且左对齐、语义色不生效，不报错不发红。**每个进正文的交互组件都会踩。**
8. **不要用码位或转义来写中文，直接写汉字。**
   事故：把「抓」写成 `U+62B3`「抳」，同一批里 8 处 + 存量 1 处（`css-contract.test.ts:411`），跳会话复发。根因不是校对不仔细，而是**写码位时你看不见字**——数字错一位，产出的仍是一个合法汉字，只是错了。
   注意：**这一类没有门禁可拦**。机械轮的「排版告密项」查的是破折号 / 省略号 / 智能引号，查不到「用错了字」；写一条常见错字清单又会漂移（见第 4 条）；而“禁止 `\u` 转义”拦不到本形态（产物里是错字，不是泄漏的转义），还会对合法的 CJK 正则区间误报。所以它只能靠**写法约束**。
   （**反例样本**：本条自己就含一次那个错字。也就是说，任何「常见错字清单」门禁都会**红在记录这个错误的文档本身上**，只好再加一条豁免，于是退化成第 4 条那种「手写清单 + 例外」，甚至逼人为了过闸把例子删掉。这就是它不该做成门禁的直接证据。）

## 6. 待办：需要工程改造的教训（登记表）

`.agents/notes/` 的教训有三个出口，按优先级：

- **能写成一条断言的** → 当场写进测试，并在 §5 登记一行。这是最优出口：**断言不需要被记住就会生效。**
- **需要装新工具 / 改构建 / 改流程的** → 进 [.agents/notes/proposed/](.agents/notes/proposed/)，并**在本节登记一行**，写明完成定义。这类不会自己生效，需要有人认领。
- **两者都不行的** → 大概率不是教训，是一次巧合。不写。

| 教训 | 完成定义 | 状态 |
|------|---------|------|
| 真实浏览器冒烟（起卦、卦详与答题组件的一条 happy path） | `bun run verify` 能在真实浏览器里跑通核心链路 | ✅ 已完成 → `tests/smoke/`（`soft-navigation.test.ts`、`lesson-drill.test.ts`），见 §4 |
| `gua/` 真源与生成物对账（改了内容忘重新生成） | 重跑 `from-gua.ts` 到临时目录，与 `packages/data/generated/` 逐字节比对；不一致即红 | ⬜ 待做（§4 里 `gua/**` 的轻量路径依赖它） |
| 「内容 → 页面」渲染契约与对账（组件样式命名空间、正文能力 ↔ 渲染器支持） | `bun test` 里有对账断言：正文用到的每种块级语法都能对上渲染路径登记；`DESIGN.md` 有可引用的样式规则；`review.md` §2.1 射程含规格承诺 | ⬜ 待做 → [.agents/notes/proposed/2026-10-14-lesson-render-contract-and-reconciliation.md](.agents/notes/proposed/2026-10-14-lesson-render-contract-and-reconciliation.md) |
| 笔记与文档的相对链接完整性（改引用后静默断链） | `bun test` 里有一条断言：`AGENTS.md`、`.agents/notes/**`（除 `archived/`）、`docs/**` 的相对链接都能解析到存在的文件 | ⬜ 待做（实测 2026-10-14：11 条断链，`archived/` 外 4 条；本轮手改 14 处引用时无任何安全网） |
| `dependsOn` / `relatedTo` 的派生渲染 | 知识页尾部出现「前置知识 / 相关阅读」两组派生链接，由 frontmatter 聚合，不手写死链；字段缺失或指向不存在文件时降级不报错 | ⬜ 待做（字段已进产物但无渲染层读取；现状已在 [learning-path/00-index.md](docs/topics/learning-path/00-index.md)「知识页契约」写明） |
| 新门禁的**误伤面**（假阳性）没有被反向验证过 | 新增或修改门禁时，先用全量真实语料跑一遍并留痕（误伤数写进当轮 Note 的 `## Consequences`）；本仓语料至少覆盖 `gua/**` 内容、`.agents/notes/**` 笔记、`docs/**` 规格三类 | ⬜ 待做（§5 第 3 条只防了假阴——门禁会不会红；这是另一半。上游 2026-10-15 的反例：自仓语料里 1 篇违例，因为引擎仓从不跑 `verify`） |
| region opt-out 契约未落地 | 上游裁定「START 无 END」处置并发布实施后，本仓根 `AGENTS.md` 改为顶格 `<!-- spec-anchor:no-agents-region -->` + 声明改写 | ⬜ 待做（等上游裁决；现状见 §4 前后的「托管区边界」声明） |
| 模板文本 **write-once** 分叉（无对账、无迁移通道） | 上游改模板后本仓能知道差异：至少一条对账（本仓副本 vs 模板逐字节比对并列出人工增量） | ⬜ 待做（`spec-anchor init` 是复制清单，无 hash、无 upgrade；实测 2026-10-15：本仓 `docs/AGENTS.md` 的字数上限还是 1200，上游已提到 1300） |
| 手写刻度无对账（`estimatedMinutes` ↔ syllabus「时长」列） | 两个量都在规格里写明口径（预算上限 / 实测折算规则），且 `estimatedMinutes` 能按正文体量复算出来，或有断言钉住 | ⬜ 待做（实测 2026-10-15：全库 45 节只有 2 篇写了这个字段；《五行》1006 字 ↔ 16 分钟与折算公式吻合，《阴阳》302 字 ↔ 15 分钟不吻合；`review.md` 机械轮声称有「与 syllabus 节时之和」的对账，实际不存在，本轮已按真实口径改写） |
