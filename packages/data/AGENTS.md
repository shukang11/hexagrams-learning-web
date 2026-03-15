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

### 基础数据（MVP）

- 模式：`sample-json`
- 位置：`packages/data/src/hexagrams-sample.json`
- 覆盖：部分卦象样本数据
- 后续替换计划：新增 `gua` 目录解析器，输入：`gua/02_八卦详解/64卦/*.md`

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

- 基础数据源可从 JSON 切换为 Markdown 解析，**业务 API 必须保持不变**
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
