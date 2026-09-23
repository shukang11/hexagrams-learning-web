# AGENTS.md

本文件是 Agent 进入本代码库的唯一总入口与交通地图。

## 1. 系统本质与绝对边界

- **系统本质**：面向 AI 工具用户的易经起卦与推演学习平台。**纯静态、无长期后端、无账号体系**。
- **数据策略**：
  - **易学知识真源**：本地 Markdown/MDX（`gua/`），构建期编译生成静态 JSON（`packages/data`）；
  - **用户记录**：纯本地浏览器存储（IndexedDB），不设云端数据库，**绝无 Supabase / D1 / Workers 后端**；
  - **卦象分享**：URL 参数紧凑编码（`v=1`），仅包含卦象结构，不落盘、不存敏感文本。
- **部署环境**：Cloudflare Pages 静态托管（全量 Astro SSG 预渲染）。

## 2. 模块地图与所有权（Module Map）

| 路径 | 角色与职责 | 详细入口 |
|------|-----------|---------|
| `apps/web/` | 前端 Astro Web 应用（静态站点，页面路由，IndexedDB 本地隐私存储，UI 组件） | [apps/web/AGENTS.md](apps/web/AGENTS.md) |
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
5. **历史决策与设计意图** → 查阅 [.agents/notes/](.agents/notes/)

## 4. 验证与门禁命令

```bash
bun test                    # 运行全量自动化测试（死链、Token契约、数据生成物）
bun run --cwd apps/web build # 验证 Astro 静态生产构建
bun run check               # 运行测试 + 生产构建全量验证
bun run cast                # 运行 CLI 起卦验证
```
