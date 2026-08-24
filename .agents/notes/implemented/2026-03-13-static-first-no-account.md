# Agent Note: 静态优先 + 不建账号（架构锁定）

Status: implemented — 全站默认 Astro 静态生成 + Cloudflare Pages 部署，无长期后端

## Problem

需要明确站点的部署与数据架构，避免引入长期后端、账号体系或付费边界，控制成本并满足隐私诉求。

## Alternatives considered

1. 自建服务器 + 关系数据库——运维成本高，违背"长期接近仅域名成本"。
2. Cloudflare Functions/Workers 全面负担动态——MVP 不必要，且需配置路由防全站进函数。
3. **静态优先 + 按需无服务器（采纳）**：全站 Astro 静态生成；动态能力仅在需要匿名聚合统计或只读 API 时按需启用 Functions/Workers。

## Decision

- 仅发布 `apps/web` 的 `astro build` 静态产物；部署 Cloudflare Pages，合并主分支自动部署。
- 用户数据默认只存浏览器本地（MVP `localStorage`，V1 迁移 IndexedDB）。
- 分享链接只编码卦结构，不含敏感文本。
- 不建账号、不订阅付费、不做强社交。

## Consequences

- 免费额度内可长期运行，主要流量走静态。
- 隐私边界清晰：无服务器端用户数据持久化。
- 动态能力作为可选扩展点保留，不进入 MVP。
