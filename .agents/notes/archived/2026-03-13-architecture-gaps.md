# Agent Note: 架构设计对照表（归档待办参考）

Status: archived — 2026-03-13 冻结的旧架构差距清单，仅作历史参考

## Problem

这个文档是 2026-03-13 归纳到新框架时冻结的旧架构差距清单。当前技术选型与差距以 [.agents/notes/implemented/](../../.agents/notes/implemented/) 为准；未实现项转入产品 backlog。以下为冻结的原文，仅作历史参考。

## Alternatives considered

归档时选项：继续更新维护旧清单 vs 将未实现项拆入产品 backlog 并将本文件冻结（采纳）→ 现状以 implemented 目录与 roadmap 为准。

# 架构设计对照表

> 记录提案架构与现状的差距，作为后续增补的参考清单

---

## 一、架构设计提案

### 核心思想

- **Hub and Spoke 模式**：物理隔离 + 按需扩展
- **边缘优先**：拥抱 Cloudflare 边缘计算环境

### 技术栈

| 技术 | 用途 |
|------|------|
| Bun | 包管理与运行时 |
| Astro | 前端 + API 路由 |
| Drizzle ORM | 数据库接入层 |
| Supabase / D1 | 数据库 |
| Firebase Analytics | 行为分析 |

### 目录结构

```
my-metaphysics-platform/
├── apps/
│   └── web/                    # Astro 主应用
│       └── src/
│           ├── pages/          # 页面
│           └── api/            # API 端点
├── packages/
│   ├── core/                  # 全局通用逻辑 (traceId 生成等)
│   ├── db/                    # Drizzle ORM + 数据库
│   ├── domain-zhouyi/         # 周易业务包
│   └── data/                  # 数据包
```

### 核心业务流转

```
用户请求 → API 端点 → TraceID 生成 → 领域路由分发 
         → 业务处理 → RAG 上下文返回 → 日志异步落库
```

---

## 二、现状实现

### 已完成

| 组件 | 状态 | 说明 |
|------|------|------|
| Bun Workspaces | ✅ | Monorepo 包管理 |
| Astro 前端 | ✅ | 静态生成 |
| packages/core | ✅ | 起卦算法、类型定义 |
| packages/data | ✅ | 卦象数据查询 |
| CLI 工具 | ✅ | 命令行起卦 |
| 64 卦数据 | ⚠️ | 8 卦完整，56 卦基础 |
| localStorage | ✅ | 本地历史记录 |

### 待实现

| 组件 | 优先级 | 说明 |
|------|--------|------|
| API 层 (TraceID + 路由) | 高 | 核心业务流转 |
| Supabase / D1 | 高 | 云端数据存储 |
| Drizzle ORM | 中 | 数据库类型安全 |
| 前端打点 | 中 | Firebase / Cloudflare |
| 物理隔离架构 | 低 | 核心日志与业务分离 |

---

## 三、缺失清单

### 3.1 数据库层 (packages/db)

| 缺失项 | 提案设计 | 当前状态 |
|--------|----------|----------|
| Drizzle ORM | ✅ 需引入 | ❌ 未引入 |
| SQLite 本地 | ✅ local.db | ❌ JSON 文件 |
| D1 远程 | ✅ 需配置 | ❌ 未配置 |
| Supabase | 备选 | ⚠️ 计划中 |

**待补充表结构**：
```sql
-- 核心查询日志表
CREATE TABLE core_query_logs (
  trace_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  domain_type TEXT NOT NULL,  -- 'zhouyi', 'ziwei'
  domain_request_params JSON,
  topic_tag TEXT,
  is_copied BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 周易领域表
CREATE TABLE zy_hexagrams (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE zy_lines (
  id INTEGER PRIMARY KEY,
  hexagram_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  line_text TEXT NOT NULL
);
```

### 3.2 API 层

| 缺失项 | 提案设计 | 当前状态 |
|--------|----------|----------|
| TraceID 生成 | ✅ 需实现 | ❌ 未实现 |
| 领域路由分发 | ✅ 需实现 | ❌ 未实现 |
| 异步日志落库 | ✅ 需实现 | ❌ 未实现 |
| RAG 上下文生成 | ✅ 需实现 | ❌ 未实现 |

**待补充 API 端点**：
```
POST /api/divinate     # 起卦主入口
POST /api/track-copy   # 复制打点
GET  /api/history      # 历史记录
```

### 3.3 前端打点

| 缺失项 | 提案设计 | 当前状态 |
|--------|----------|----------|
| Firebase SDK | ✅ 需引入 | ❌ 未引入 |
| 行为事件埋点 | ✅ 需实现 | ❌ 未实现 |
| 数据库 isCopied 更新 | ✅ 需实现 | ❌ 未实现 |

**待补充打点事件**：
```typescript
// 前端打点
firebaseAnalytics.logEvent('context_copied', {
  trace_id: traceId,
  domain: 'zhouyi'
});

// 回调更新
await fetch('/api/track-copy', {
  method: 'POST',
  body: JSON.stringify({ traceId })
});
```

### 3.4 包结构

| 缺失包 | 提案设计 | 当前状态 |
|--------|----------|----------|
| packages/db | ✅ 需新建 | ❌ 未实现 |
| packages/core | ✅ 已有 | ✅ |
| packages/domain-zhouyi | 可合并到 data | ⚠️ 待定 |

---

## 四、后续增补优先级

### Phase 1: 核心业务流转 (高优先级)

- [ ] 接入 Supabase (免费版已可用)
- [ ] 实现 TraceID 生成
- [ ] 实现 API 端点 (divinate, track-copy)
- [ ] 异步日志落库

### Phase 2: 数据与分析 (中优先级)

- [ ] 引入 Drizzle ORM
- [ ] 配置 D1 数据库 (备选)
- [ ] 引入 Firebase Analytics
- [ ] 实现前端打点

### Phase 3: 架构优化 (低优先级)

- [ ] 拆分 packages/db
- [ ] 物理隔离核心日志与业务
- [ ] 新增领域包 (如 domain-ziwei)

---

## 五、参考文档

- [玄学 RAG 中台 (MVP 版) 核心技术实施文档] - 原始提案
- [AGENTS.md](./AGENTS.md) - 项目技术约束
- [tech-deploy-plan.md](./tech-deploy-plan.md) - 部署规划

---

**最后更新**: 2026-03-15
**版本**: v1.0
