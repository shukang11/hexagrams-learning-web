# packages/data AGENTS.md

## 模块定位

**数据包**，提供卦象数据查询服务 + 用户数据管理。

- 依赖 `packages/core` 的类型定义
- 是 `apps/web` 的数据来源

## 职责范围

| 职责 | 说明 |
|------|------|
| 基础数据查询 | 按 ID、Slug 查找卦象，返回列表 |
| 用户数据 | 问卦记录存储（通过 D1/Supabase） |
| 案例库 | 积累用户贡献的解卦案例 |
| 数据校验 | 验证数据字段完整性 |

## 不负责的领域

- ❌ 核心算法计算（委托给 core）
- ❌ UI/界面渲染
- ❌ 用户交互流程

## 数据模式

### 基础数据（实现）

- 模式：`generated-from-gua`
- 真源：`gua/` Markdown（64 卦在 `gua/01_周易本体/六十四卦/`，八卦在 `gua/01_周易本体/八卦/`，基础理论在 `gua/01_周易本体/理论与经传/` 及 `gua/02_象数底座/`）
- 产物：`packages/data/generated/hexagrams.generated.json`（64 卦详情）与 `hexagrams.summary.generated.json`（薄索引）
- 解析器：`packages/data/scripts/from-gua.ts`
- 完整契约见 [`docs/topics/knowledge-model/data-pipeline.md`](../../docs/topics/knowledge-model/data-pipeline.md)

### 数据维护流程（改/增/删卦怎么做）

改 `gua/` 下 Markdown 后，必须重新生成产物才能让站点生效：

```bash
bun run --cwd packages/data gen   # from-gua.ts：解析+校验+生成+size gate
bun test                          # 含 generated.test.ts 断言生成物
bun run build                     # Astro SSG 渲染静态页
```

- 产物是**构建期缓存**，提交进 git；改 md 后重跑 `gen` 即再生，勿手改 `generated/*.json`。
- `from-gua.ts` 优先读 frontmatter，无则回退解析旧表格格式（`## 卦象信息`/`## 经文`）。

### 用户数据

- 存储：Supabase（主）/ Cloudflare D1（备选）
- 表：anonymous_users, divination_records, daily_usage, cases
- 认证：匿名（设备指纹）
- 免费版休眠：需定时访问激活

### 案例库

- 来源：用户贡献（脱敏后）
- 用途：丰富 AI 上下文、提供相似案例

## 公开 API

```typescript
// 列出所有卦象摘要
listHexagrams(): HexagramSummary[]

// 列出所有卦象详情
listHexagramDetails(): HexagramDetail[]

// 按 ID 查找
getHexagramById(id: number): HexagramDetail | null

// 按 slug 查找
getHexagramBySlug(slug: string): HexagramDetail | null
```

## 数据约束

### 数据源切换原则

- 基础数据由 `from-gua.ts` 从 `gua/` Markdown 生成，**业务 API 必须保持不变**（`list*`/`get*`）。
- 用户数据：Cloudflare D1 → Supabase（或反向），需数据迁移
- 数据结构必须对齐 core 定义的 `HexagramDetail` 类型

### 数据飞轮

```
用户贡献脱敏记录 → 丰富案例库 → AI 上下文更精准 → 更好体验 → 更多用户贡献
```

### 数据校验

- 构建时进行数据完整性检查
- 必填字段：id, slug, name, upperTrigram, lowerTrigram, keywords, guaci, yaoci
- 字段类型必须符合类型定义

## 不变约束

- 分享链接只包含卦结构参数（由 core 处理）
- 不保存用户敏感数据（生辰八字等脱敏存储）
- 用户可导出/删除自己的数据
- 数据主权归用户所有

## 测试要求

- 测试数据查询函数的空值处理
- 测试数据字段完整性
- 数据源切换时确保 API 兼容性
