
> **归档历史**：原 `docs/product/roadmap.md`，2026-03-13 归纳为新框架后冻结。当前产品规划以 [docs/topics/product/](../../docs/topics/product/) 与 [docs/topics/deployment/](../../docs/topics/deployment/) 为准。

﻿# 路线图

## Phase 0：静态基础、bun 工作区与数据就绪
目标：搭建可发布骨架，完成 64 卦基础数据准备。  
交付：
- bun workspace 初始化
- 轻量 monorepo 结构（`apps/web`、`packages/core`、`packages/data`）
- Astro 站点基础结构与 Cloudflare Pages 构建配置
- `/`、`/gua`、`/gua/[slug]` 静态页面可生成
- `sitemap.xml` 与 `robots.txt` 生效
验收：
- Cloudflare Pages 可一键部署
- 64 卦路由稳定生成，页面可索引

## Phase 1：起卦流程闭环 + AI 友好输出
目标：完成 `/start -> /result` 可用闭环，并支持多种输出格式。  
交付：
- 分步起卦引导
- 结果页展示本卦/动爻/变卦/原文
- **格式选择器：文本模板 / JSON / 纯 URL**
- `packages/core` 承载核心计算与模板拼装
- `buildJsonTemplate()` 生成 JSON 格式
验收：
- 用户可在一次流程内完成起卦并选择格式复制
- JSON 格式包含自然语言（卦名而非 ID）
- 移动端可用，核心交互不卡顿

## Phase 2：本地记录与复现分享 + 八卦象意数据
目标：提升复访和复盘能力，同时保持隐私边界；增加八卦象意数据供 AI 使用。  
交付：
- `localStorage` 最近记录
- URL 复现卦象（仅结构信息）
- 历史记录回看与二次复制
- **八卦基础数据表**：乾/坤/震/巽/坎/离/艮/兑 的象征意义
- JSON 模板包含八卦象意
验收：
- 分享链接可复现同一卦象
- 不保存或不暴露敏感文本
- AI 可获取更丰富的上下文信息

## Phase 3：内容增长与离线准备
目标：增强 SEO 长尾与学习路径。  
交付：
- 卦页内容增强（术语解释、常见问法模板等）
- `/learn` 学习入口完善
- IndexedDB 迁移设计与 PWA 准备项
验收：
- 可索引页面规模可持续扩展
- 复制行为和复访行为有可观测提升

## Phase 4：可选无服务器扩展
目标：仅在必要时加入最小动态能力。  
交付（按需）：
- Pages Functions 或 Workers 的匿名聚合统计
- 只读结构化 API（无账号）
- 路由隔离配置，避免静态流量误入函数
验收：
- 主要流量仍走静态页面
- 功能在免费配额下可运行

## 明确延后与边界
- 紫微斗数延后，作为独立模块 `/ziwei`
- 互卦/错卦/综卦/纳甲为渐进增强，默认隐藏
- 不进入账号、社交流、实时互动范畴
