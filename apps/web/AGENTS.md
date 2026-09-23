# apps/web AGENTS.md

## 模块定位

**面向最终用户的 Astro Web 应用** (`@hlw/web`)。

- **架构原则**：静态优先（SSG），本地隐私优先，零外部后端，无账号体系。
- **唯一托管目标**：Cloudflare Pages 静态站点托管。

## 职责范围

| 职责 | 说明 |
|------|------|
| 页面路由 | 首页 `/`、起卦 `/start`、结果 `/result`、卦象全解 `/gua/[slug]`、知识库 `/wiki` 与 `/wiki/[slug]` |
| 交互推演组件 | 易学卦象 SVG/图卡、动爻沙盒、本变对比看板、MDX 免 import 组件注入 |
| 本地数据管理 | IndexedDB 问卦历史存储 (`lib/storage.ts`、`lib/history-db.ts`)，JSON 导出/导入备份 |
| 分享与还原 | 结合 core 的 URL 紧凑编解码，纯客户端还原卦象结构 |

## 不负责的领域

- ❌ 云端数据库 / 后端 API 服务（项目无长期后端，无 Supabase / D1）
- ❌ 底层象数运算与起卦逻辑（委托给 `@hlw/core`）
- ❌ 基础卦象数据解析（消费 `@hlw/data` 提供的生成物）

## 本地隐私存储架构

- 用户起卦记录**仅保存在浏览器本地**（IndexedDB `hlw-history`）。
- 绝无任何敏感信息或卦辞上传云端。
- 支持单次导出完整 JSON 备份及从 JSON 恢复。

## 前端 UI 与排版设计守则（UI 任务必读）

若任务涉及 UI、页面排版、CSS 或交互组件，**必须遵守根目录 `DESIGN.md` 与 `apps/web/src/styles/tokens.css`**（非 UI/样式任务可跳过本节）：

1. **字体分工**：
   - 标题大字、章节 `h1/h2/h3` 及古籍引用（`blockquote`）必须使用 `var(--sa-font-serif)`（宋体系）；
   - 正文段落（`p`、`li`）必须使用 `var(--sa-font-sans)`（黑体系）。
2. **正文字号与行高**：
   - 正文使用 `var(--sa-text-copy, 1.02rem)`，行高 `var(--sa-leading-copy, 1.8)`；
   - **字色红线**：长文正文必须使用高对比度主文字色 `var(--theme-text)`，**严禁整段使用浅灰字 `--theme-text-muted` 承载正文**。
3. **人体工学与触控红线**：
   - 可交互按钮/爻位点击目标**最小高度不得低于 44px**（推荐 46px~48px）；
   - 双列对比（`<HexagramCompare />`）与沙盒组件在手机端（`< 640px`）必须支持降级为**上下垂直流**；
   - 保持键盘走焦圈清晰可用（`:focus-visible { outline: 2px solid var(--theme-accent); }`）。
4. **两列短对照表**：
   - 采用 `.doc-table-wrap` 紧凑自适应（最大宽 480px 并居中），严禁全宽拉伸。

## 页面构建与验证

```bash
bun run dev                 # 本地开发服务器 (http://localhost:4321)
bun run build               # 构建生产静态站点至 dist/
bun run preview             # 预览静态构建产物
bun run astro-check         # Astro 类型与模板检查
```
