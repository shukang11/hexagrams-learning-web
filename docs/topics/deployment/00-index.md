---
nav:
  title: 部署与技术栈
---

# 部署与技术栈

## 范围

定义工程组织、技术栈锁定与生产部署方式。本 topic 解决：项目如何构建、部署到哪、静态/动态边界、SEO 与成本护栏。

不解决：数据库表结构（当前无服务器端持久化）、数据内容（见 [数据模式](../data-mode/)）。

## 行为契约

- **工程组织**：bun + 轻量 monorepo（`apps/web`、`packages/core`、`packages/data`、`apps/cli`）。脚本与包管理统一用 bun。
- **框架**：Astro，默认静态生成本（`astro build`）；UI 用原生 CSS + 轻量动画，卦象用 SVG。
- **部署**：GitHub 托管，Cloudflare Pages 发布 `apps/web` 静态产物；合并主分支自动部署，预览分支走 Preview。
- **本地数据**：MVP 用 `localStorage`，V1 迁移 IndexedDB。

## 失败与边界

- **静态优先**：默认不启用动态后端；仅在需要匿名聚合统计或只读 API 时启用 Pages Functions/Workers。
- 启用 Functions 后**必须配置 `routes`**，防止全站请求进入函数。
- SEO 基线：生成 `sitemap.xml`、`robots.txt`，固定 slug 规范，保证 `/gua` 与 `/gua/[slug]` 可稳定抓取。
- 统计用 Cloudflare Web Analytics；成本目标接近"仅域名"。
- 可扩展（更多命理模块、只读 API、PWA 离线）；明确不扩展账号/订阅/强社交/实时互动。

## 相关链接

- [产品与页面](../product/) — 页面与路由范围
- [分享与隐私](../privacy-share/) — 本地数据存储边界
- `site.config.yaml`（spec-anchor 预览配置）
- `package.json` / `apps/web/astro.config.*`
