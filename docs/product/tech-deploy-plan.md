# 技术与部署规划

## 栈与架构锁定
- 包管理与脚本运行：bun
- 工程组织：轻量 monorepo（bun workspaces）
- 站点框架：Astro，静态生成为默认模式
- UI：原生 CSS + 轻量动画（CSS 或 Web Animations API）
- 卦象绘制：SVG
- 数据源：本地 JSON + Markdown，随仓库发布
- 本地数据：MVP 使用 `localStorage`，后续升级 IndexedDB

## 推荐目录
- `apps/web`：前端站点（唯一发布目标）
- `packages/core`：卦计算、类型、结果模板生成
- `packages/data`：基础数据与 schema 校验

## 部署流程
- 代码托管：GitHub
- 部署平台：Cloudflare Pages
- 构建输出：`apps/web` 执行 `astro build` 的静态产物
- 发布策略：合并主分支自动部署，预览分支走 Preview

## SEO 基线
- 生成 `sitemap.xml`
- 提供 `robots.txt`
- 固定路由命名策略与 slug 规范
- 保证 `/gua` 与 `/gua/[slug]` 可稳定被抓取

## 成本与配额护栏
- 默认静态优先，不启用动态后端
- 仅在需要匿名聚合统计或只读 API 时启用 Functions/Workers
- 启用后必须配置 routes，防止全站请求进入函数
- 维持“长期接近仅域名成本”的目标

## 统计与指标
- 流量统计：Cloudflare Web Analytics
- 产品核心 KPI 优先级：
  1. 结果页复制按钮点击率
  2. 可索引页面增长与收录情况
  3. 起卦流程完成率（`/start` 到 `/result`）

## 可扩展边界
- 可扩展：更多命理模块、更多派生视图、PWA 离线、只读 API
- 不扩展：账号/订阅/强社交/实时互动系统
