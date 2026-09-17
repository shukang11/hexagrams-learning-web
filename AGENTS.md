# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Project Structure

- `packages/core` - 核心六爻逻辑库 (`@hlw/core`)
- `packages/data` - 数据包 (`@hlw/data`)，依赖 core
- `apps/web` - Astro Web 应用 (`@hlw/web`)
- `apps/cli` - 命令行工具 (`@hlw/cli`)

## Deployment & Infrastructure

### 推荐架构

```
用户 → Cloudflare Pages (Astro/Next.js 静态前端)
              ↓
        Cloudflare Workers (API 层)
              ↓
        Supabase (数据库 + 匿名认证)
```

### Hosting
- **Cloudflare Pages** - 静态站点部署，免费额度：无限带宽/请求

### Backend
- **Supabase** - 主数据库 + 匿名认证
  - 500MB 数据库、2GB 带宽、无限 API 请求
  - 免费版有休眠机制，需定时访问激活
- **Cloudflare Workers** - API 层（限流），10万次/天免费
- **Cloudflare D1** - 备选数据库方案（5GB）

### Edge 环境注意事项

⚠️ **Cloudflare Workers 是边缘环境**，需注意：
- 使用 edge-compatible 的 Supabase 客户端 (`@supabase/supabase-js`)
- 不支持 Node.js 专用 API（如 `fs`、`crypto.randomBytes`）
- 需要使用 `Web Standard APIs` 替代
- 第三方依赖需确认支持 edge runtime

### Data Strategy
- 基础数据（64卦）：本地 JSON/Markdown，随代码发布
- 用户数据（问卦记录）：Supabase，匿名认证
- 数据飞轮：用户贡献数据 → 优化案例库 → 更好体验

## Build/Test Commands

```bash
bun run dev       # 开发服务器 (apps/web)
bun run build     # 构建生产版本
bun run test      # 运行所有测试
bun run check     # 运行测试 + 构建
bun run cast      # 运行 CLI 应用
```

**运行单个测试**:
```bash
bun test packages/core/src/casting.test.ts
```

## Common Conventions

### 1. 测试规范

- 使用 Bun 内置测试框架 `bun:test`
- 测试文件与源文件放在**同一目录**（不是 `__tests__` 目录）

### 2. 工作区包管理

- 使用 `workspace:*` 协议引用内部包（不是 npm tags）
- 各子项目独立配置 tsconfig，无全局 TypeScript 配置

### 3. 六爻核心类型

- `LineValue`: 6|7|8|9 (老阴/少阳/少阴/老阳)
- `LinePos`: 1-6 (初爻到上爻)

### 4. CLI 运行规范

- CLI 直接运行 TypeScript 文件 `bun run src/index.ts`，无编译步骤

## Module Boundaries

### packages/core（核心算法库）

- 纯 TypeScript，无 UI 依赖，是项目基础
- 职责：卦象计算、类型定义、分享编码、AI 模板生成
- 详细规范见 [packages/core/AGENTS.md](packages/core/AGENTS.md)

### packages/data（数据包）

- 依赖 core 的类型定义，提供数据查询服务
- 职责：卦象数据查询、用户数据管理、案例库
- 详细规范见 [packages/data/AGENTS.md](packages/data/AGENTS.md)

### apps/web（Astro Web 应用）

- 面向最终用户的界面，静态优先，本地隐私优先
- 职责：用户界面、页面路由、云端存储（Supabase）
- 详细规范见 [apps/web/AGENTS.md](apps/web/AGENTS.md)

### apps/cli（命令行工具）

- 终端用户的快速起卦工具
- 职责：CLI 参数解析、终端输出
- 详细规范见 [apps/cli/AGENTS.md](apps/cli/AGENTS.md)

<!-- spec-anchor:docs-framework -->

## 开工读序

1. 本文件
2. **`docs/AGENTS.md`** — 文档宪法：`docs/` 的职责、分层与写作规则（**动 `docs/` 前先读**）
3. 与任务相关的 `.agents/notes/**/*.md` — 决策记录
4. `docs/README.md` → `docs/architecture.md` → `docs/topics/<kebab-case>/` → 具体规格

产品规格一律写进 `docs/`；`docs/` 里放什么、怎么分层、写作规则，**以 [`docs/AGENTS.md`](docs/AGENTS.md) 为准**，本文件不重复。

## 目录分工

| 路径 | Git | 用途 |
|------|-----|------|
| `docs/` | 是 | 产品规格 Markdown（spec-anchor 预览；职责见 `docs/AGENTS.md`） |
| `prototypes/` | 可选 | HTML 原型（**设计参考，非真源**；见 `DESIGN.md` §0.1）；有界面时从 `_template.html` 复制 |
| `.agents/notes/` | 是 | 决策记录（proposed / implemented / rejected / archived） |
| `.agents/skills/` | 是 | 项目内 Agent 技能 |

<!-- /spec-anchor:docs-framework -->
