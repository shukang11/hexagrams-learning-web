# apps/web AGENTS.md

## 模块定位

**Astro Web 应用**，面向最终用户的界面。

- 静态优先，本地隐私优先
- 唯一发布目标（部署到 Cloudflare Pages）

## 职责范围

| 职责 | 说明 |
|------|------|
| 用户界面 | 所有前端页面和交互 |
| 页面路由 | /, /start, /result, /gua, /gua/[slug], /preview 等 |
| 云端存储 | Cloudflare D1（用户问卦记录） |
| 用户流程 | 起卦引导、结果展示、历史记录 |
| API 集成 | Cloudflare Workers API |

## 不负责的领域

- ❌ 核心算法计算（委托给 @hlw/core）
- ❌ 数据存储管理（委托给 @hlw/data）

## 技术栈

- Astro（静态生成默认，部署到 Cloudflare Pages）
- 原生 CSS + 轻量动画
- SVG 绘制卦象
- Cloudflare Workers（API 层，边缘环境）
- Supabase（数据库 + 匿名认证）

## 边缘环境注意事项

⚠️ Cloudflare Workers 是边缘环境，限制：
- 不支持 Node.js 专用 API（`fs`、`crypto.randomBytes` 等）
- 使用 Web Standard APIs 替代
- 第三方依赖需确认支持 edge runtime
- 推荐使用 `@supabase/supabase-js`（edge-compatible）

## 后端架构

### Supabase + Cloudflare Workers

| 组件 | 用途 | 免费额度 |
|------|------|---------|
| Supabase | 数据库 + 匿名认证 | 500MB DB, 2GB 带宽, API 无限 |
| Workers | API、限流逻辑 | 10万次/天 |

⚠️ **Supabase 免费版休眠机制**：需定时访问激活（每天至少1次请求）

### API 端点（MVP）

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/divination` | POST | 记录问卦 |
| `/api/divination` | GET | 获取用户历史 |
| `/api/usage` | GET | 获取剩余次数 |

## 页面路由

| 路由 | 说明 |
|------|------|
| `/` | 首页，价值主张 + 入口 |
| `/start` | 起卦引导 |
| `/result` | 结果展示（支持多种格式复制） |
| `/gua` | 64 卦索引 |
| `/gua/[slug]` | 单卦详情 |
| `/wiki` | 知识库封面（导读 + 左树入口） |
| `/wiki/[slug]` | 知识页（左树 + 正文） |
| `/preview` | 预览页面 |

## 设计原则

### 1. 静态优先

- 默认使用静态生成
- 仅在必要时启用动态能力（如匿名聚合统计）

### 2. 本地隐私优先

- 用户敏感数据（生辰八字、问询内容）脱敏存储
- 分享链接只包含卦结构参数，不包含用户敏感文本
- 用户可导出/删除自己的数据

### 3. AI 友好

- 输出格式优先考虑大模型理解
- 支持多种格式：文本模板、JSON、纯 URL

## SEO 基线

- 生成 `sitemap.xml`
- 提供 `robots.txt`
- 固定路由命名策略与 slug 规范
- 保证 `/gua` 与 `/gua/[slug]` 可稳定被抓取

## 数据策略

### MVP 阶段（云端存储）

| 阶段 | 存储方案 | 说明 |
|------|----------|------|
| MVP | Supabase | 用户问卦记录云端存储，实现数据飞轮 |
| - | 匿名认证 | 首次访问生成设备 ID，无需注册 |
| - | 限流机制 | 免费用户 10次/天，贡献数据解锁更多次数 |
| V2 | Cloudflare D1 | Supabase 不够时迁移 |
| - | 贡献数据激励 | 贡献数据 → 增加每日次数上限 |

⚠️ **Supabase 免费版休眠**：需定时访问激活（可使用 Cloudflare Cron 定时触发）

### 数据飞轮逻辑

```
用户使用 → 数据存 D1 → 优化案例库 → 更好体验 → 更多用户
```

### 用户数据结构

```typescript
interface User {
  id: string;           // 设备指纹生成的匿名 ID
  createdAt: Date;
}

interface DivinationRecord {
  id: string;
  userId: string;
  createdAt: Date;
  
  // 用户输入（可选）
  birthDate?: string;   // 生辰八字（脱敏存储）
  question?: string;    // 问询情景
  
  // 卦象结果
  lines: number[];      // 6条爻
  primaryHexagram: number;
  changingLines: number[];
  changedHexagram?: number;
  
  // AI 上下文（生成）
  aiContext?: {
    hexagramName: string;
    guaci: string;
    relatedCases?: string;
    reasoning?: string;
  };
}
```

## 限流策略

| 用户类型 | 每日次数 | 解锁方式 |
|----------|---------|---------|
| 免费用户 | 10次/天 | 初始额度 |
| 贡献数据 | +10次/天 | 贡献问卦记录 |
| 付费用户 | 无限 | 后续 V2 阶段 |

## 成本约束

- 主要流量走静态页面
- 功能在免费配额下可运行
- 维持"长期接近仅域名成本"的目标

## 边界约束

- ❌ 不做注册登录和跨端同步
- ❌ 不做订阅和支付
- ❌ 不做评论流、私信、实时互动

## 延后模块

- 紫微斗数作为独立模块 `/ziwei`，不纳入本项目
- 互卦/错卦/综卦/纳甲作为渐进增强，默认隐藏
