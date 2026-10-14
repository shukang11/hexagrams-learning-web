# AGENTS.md

本文件是 Agent 进入本代码库的唯一总入口与交通地图。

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
| `bun run verify:fast` | 边改边跑的紧循环（等同 `bun test`） | 约 0.5 秒 |
| `bun run verify:smoke` | 只跑核心链路冒烟（真实浏览器） | 约 2 秒 |
| `bun run verify` | **提交前必跑**：测试 + 生产构建 + 核心链路冒烟 | 约 32 秒 |
| `bun run cast` | 手工验证 CLI 起卦 | — |

### 两条硬规则

- **`verify` 绿了但用户可见的功能坏了，视为验证本身的缺陷，按 P0 立即补，不允许当成「这次运气不好」放过。** 本仓库没有第二道关，绿灯就是唯一真相。
- **一次只允许一个 agent 写这个仓库。** 并发写入时 `verify` 的绿灯不可信：它可能是在对方写到一半的树上算出来的。动手前先确认没有别的会话在同一 cwd 工作。

### 修 bug 时比上面多一步

上面那套只能证明「没改坏别人」，不能证明「这个 bug 修好了」。所以：

1. **先写一条能复现它的验证，确认它现在是红的**（红的才证明你真的复现了）
2. 改代码
3. 跑到绿
4. 跑 `bun run verify` 确认没改坏别的

核心链路冒烟在 `tests/smoke/`（零依赖，直接说 CDP 协议；不用 Playwright）。

## 5. 已复发的教训（十条以内，超了就合并）

这些是踩过坑且**已证实造成事故**的。写在入口，不埋在笔记里：

1. **搬家类重构（挪文件、拆组件、改目录）的等价性判定必须看构建产物，不能只比对源码文本。**
   事故：[.agents/notes/implemented/2026-09-27-start-page-split.md](.agents/notes/implemented/2026-09-27-start-page-split.md)。`:global()` 只在 `.astro` 的 `<style>` 里被剥离，抽成独立 CSS 后残留会让**整条规则被浏览器静默丢弃**，而文件体积与选择器顺序全都正常。
2. **改核心链路前，先确认 `bun run verify` 里有能看见它的断言。**
   现有门禁对「运行时初始化时序」类故障是盲的 —— 那正是两次线上事故的形态（`32aad3d` 软导航后交互全失效、`12babcc` `/start` 整页脚本死亡），当时 build 与全部单测都是绿的。
3. **新增门禁必须反向验证它会红**（注入一个已知的错，确认被拦下），否则就是真空绿灯。
   既有先例：`findDeadLinks` 的对抗样本与变异测试、`HARDCODED_COLOR_EXEMPT_BLOCKS` 清空后确认 8 处被报出。
4. **不要手写会漂移的清单。** 白名单式枚举（某目录允许哪些文件之类）一定会腐坏，改成命名规则或对账式检查。`lib-test-scope` 的白名单已经漂移过一次。
5. **`var(--x)` 用了必须在 tokens 里有定义或 fallback。**
   `--theme-ok` 曾经全仓库只有引用没有定义，`/about` 一条颜色规则从未生效。**注意这条的教训不是「检测不到」——门禁抓到了它，是红灯长期挂在 HEAD 上没人跑。**

## 6. 待办：需要工程改造的教训（登记表）

`.agents/notes/` 的教训有三个出口，按优先级：

- **能写成一条断言的** → 当场写进测试，并在 §5 登记一行。这是最优出口：**断言不需要被记住就会生效。**
- **需要装新工具 / 改构建 / 改流程的** → 进 [.agents/notes/proposed/](.agents/notes/proposed/)，并**在本节登记一行**，写明完成定义。这类不会自己生效，需要有人认领。
- **两者都不行的** → 大概率不是教训，是一次巧合。不写。

| 教训 | 完成定义 | 状态 |
|------|---------|------|
| 真实浏览器冒烟（起卦与卦详的一条 happy path） | `bun run verify` 能在真实浏览器里跑通核心链路 | ✅ 已完成 → `tests/smoke/`，见 §4 |
