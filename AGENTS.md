# AGENTS.md

This file provides guidance to agents when working with code in this repository.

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

## Project Structure

- `packages/core` - 核心六爻逻辑库 (`@hlw/core`)
- `packages/data` - 数据包 (`@hlw/data`)，依赖 core
- `apps/web` - Astro Web 应用 (`@hlw/web`)
- `apps/cli` - 命令行工具 (`@hlw/cli`)

## Key Non-Obvious Patterns

1. **测试**: 使用 Bun 内置测试框架 `bun:test`，测试文件与源文件放在**同一目录**（不是 `__tests__` 目录）

2. **CLI 运行**: CLI 直接运行 TypeScript 文件 `bun run src/index.ts`，无编译步骤

3. **工作区包**: 使用 `workspace:*` 协议引用内部包（不是 npm tags）

4. **无全局 TypeScript 配置**: 各子项目独立配置 tsconfig

5. **六爻类型**: 
   - `LineValue`: 6|7|8|9 (老阴/少阳/少阴/老阳)
   - `LinePos`: 1-6 (初爻到上爻)
