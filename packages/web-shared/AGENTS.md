# packages/web-shared AGENTS.md

## 模块定位

**站点共享逻辑库**（纯 TS + 少量 Node 构建期 API），供 `apps/web` 消费；为站点 `lib/` 逻辑的唯一真源。

## 职责

- URL 分享编解码、本地存储（IndexedDB）、卦详解析/教学文案、Wiki 聚合、Markdown 渲染辅助等
- **不含** React/Next 组件与路由

## 不负责

- UI 渲染
- Next 页面专属 model（留在 `apps/web/src/lib/gua-index-model.ts`）
