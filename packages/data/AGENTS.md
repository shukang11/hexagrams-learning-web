# packages/data AGENTS.md

## 模块定位

**静态数据包** (`@hlw/data`)，提供卦象数据查询服务与生成管线。

- 依赖 `packages/core` 的类型定义
- 是 `apps/web` 与 `apps/cli` 的结构化数据来源

## 职责范围

| 职责 | 说明 |
|------|------|
| 数据生成管线 | 由脚本 `from-gua.ts` 从 `gua/` Markdown/MDX 提取并校验生成静态 JSON |
| 基础数据查询 | 按 ID、Slug 查找卦象，返回详情或列表 |
| 薄索引导出 | 提供极轻量 `hexagrams.summary.generated.json` 供前端打包 |
| 数据完整性门禁 | 校验所有 64 卦与易学概念的必填字段、八宫卦序完整性 |

## 不负责的领域

- ❌ 核心象数算法推演（委托给 `@hlw/core`）
- ❌ UI/界面渲染
- ❌ 云端数据库与用户数据存储（无 Supabase / D1，用户数据仅在 web 端 IndexedDB）

## 数据模式与生成管线

### 基础数据管线（`generated-from-gua`）

- **真源（Single Source of Truth）**：
  - 64 卦：`gua/01_周易本体/六十四卦/`
  - 八经卦：`gua/01_周易本体/八卦/`
  - 理论经传：`gua/01_周易本体/理论与经传/`
- **构建生成物**（提交至 git，构建期快速消费）：
  - `packages/data/generated/hexagrams.generated.json`（64 卦完整详情）
  - `packages/data/generated/hexagrams.summary.generated.json`（薄索引）
  - `packages/data/generated/detail/{id}.generated.json`（单卦按需详情）
- **解析器**：`packages/data/scripts/from-gua.ts`

### 数据维护与重新生成流程

改动 `gua/` 下的 Markdown/MDX 后，必须重新生成产物才能让站点与数据层生效：

```bash
bun run --cwd packages/data gen   # from-gua.ts：解析 + 校验 + 生成产物
bun test                          # 执行全量测试断言生成物一致性
```

*注：严禁手工修改 `generated/*.json`，它们纯粹是构建期生成产物。*

## 公开 API

```typescript
// 列出所有卦象摘要（薄索引）
listHexagrams(): HexagramSummary[]

// 列出所有卦象详情
listHexagramDetails(): HexagramDetail[]

// 按 ID 查找卦象详情
getHexagramById(id: number): HexagramDetail | null

// 按 slug 查找卦象详情
getHexagramBySlug(slug: string): HexagramDetail | null
```

## 数据约束与门禁

- **业务 API 稳定性**：无论底层数据如何从 `gua/` 演进，数据查询函数签名必须保持向后兼容。
- **数据结构契约**：必须严格对齐 `@hlw/core` 定义的 `HexagramDetail` / `HexagramSummary`。
- **门禁校验断言**：
  - 必填字段：`id, slug, name, upperTrigram, lowerTrigram, keywords, guaci, yaoci`
  - 字段类型必须符合类型契约，64 卦一条不漏。
