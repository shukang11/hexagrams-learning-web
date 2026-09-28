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

## 样式归属与拆分约定（改动 CSS 前必读）

`styles/` 下存在两类文件，**新增样式必须先判归属，再决定放哪**：

| 位置 | 放什么 | 例子 |
|------|--------|------|
| `styles/tokens.css` | **唯一**的主题/令牌真源（`--theme-*` / `--sa-*` 基础档位） | 全站颜色、间距、字号 |
| `styles/global.css` | 跨页共享的**基础层**：reset、`.sa-container` 版心、`.btn`/`.card`/`.tab-panel` 等通用组件 | 任何页面都会用到的原子样式 |
| `styles/components.css` | 跨页共享的**组件层** | `HexagramFigure` 等复用组件 |
| `styles/<page>.css` | **单页专用**样式（该页 markup 独有，别的页不会用） | `start.css`、`start-coins.css` |
| `styles/pages/<page>/` | 单页样式**超过 ~400 行时**按内聚分片，并留一个聚合入口 | `pages/gua-detail/`（12 片） |

### 页面 `<style>` vs 独立 `.css` 的取舍

- **默认写页面内 `<style>`**：Astro 会做 scoped 作用域，天然隔离，且无需额外 import。
- **改用独立 `.css`（frontmatter `import`）的条件**：样式需要被该页的多个子组件共享，或单页样式已超过约 400 行造成 `.astro` 文件头重脚轻。
- ⚠️ **独立 `.css` 是全局作用域，绝不可写 `:global()`**。`:global()` 只在 `.astro` 的 `<style>` 块内被 Astro 编译期剥离；写进独立 `.css` 会原样进入产物成为非法选择器，**整条规则被浏览器静默丢弃**（2026-09-27 曾因此让 `/start` 四个模式的爻线全部塌陷）。已由 `css-contract.test.ts` 机器守护。

### 拆分分片时的不变量

1. **顺序即级联**：分片的 `@import` 顺序必须严格等于原文件行序，不得借拆分之机重排规则（重排会改变同优先级规则的胜负）。
2. **聚合入口只做聚合**：`index.css`（或原文件名）只写 `@import` 与说明，不写规则。
3. **等价性必须看产物，不能只看源码文本**：搬家类重构要验证「解析 `dist` 的 CSS + 匹配注入 DOM 的选择器」，源码逐字比对**不足以**证明等价（`:global()` 的剥离是编译期行为，源码层面完全合法）。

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
bun run astro-check         # Astro 类型与模板检查（需先装 @astrojs/check）
```

## 契约门禁（改动样式/页面后必读）

以下断言由 `bun test` 驱动，任何回潮都会红：

| 文件 | 守护的契约 |
|------|-----------|
| `src/styles/css-contract.test.ts` | 类名有定义、token 有定义、声明括号平衡、无冗余 hex fallback、断点只有 900/640/560、页内不新增 `--theme-*`、无 `alert()`/内联 `on*=`、无硬编码颜色（仅按选择器块豁免铜钱）、与原型基础令牌同源 |
| `src/styles/theme-contract.test.ts` | 只有 light / zen-dark 两套主题，绝不出现 cyber-zen |
| `src/styles/container-contract.test.ts` | 版心只有 wide 1280 / prose 1040 两档，唯一由 `.sa-container` 提供；页面不得自带容器宽度 |
| `src/link-contract.test.ts` | 页面静态 `href`/`src` 必须命中 Astro 路由或 `public/` 资源；禁止引用 `prototypes/*.html`；`<script>` 中不得出现未声明的裸标识符（`foo?.`）；`getElementById` 目标须全仓库可达 |

**易踩的三个坑**（均由门禁真实拦下过）：

1. **类名不要用插值拼前缀**：`class="foo foo--${variant}"` 会让门禁看到残缺的 `foo--` 而误报。
   改用完整静态字符串：`variant === "error" ? "foo foo--error" : "foo"`。
2. **注释里写 `alert(` / `onclick=` 不会报错**（门禁剔除注释后再判），但真代码里出现就会被拦。
3. **`?.` 不保护「标识符不存在」**：`tabCoin?.addEventListener(...)` 在 `tabCoin` 未声明时会立即抛
   `ReferenceError`，**中止整个 `<script>`**，页面上所有 handler 都不注册（表现为「点什么都不反应」）。
   而 `bun test` / `astro build` / `astro check` 全绿——它们不执行浏览器脚本。
   `link-contract` 会拦下这种写法；请确保每个 `foo?.` 的 `foo` 真的声明过。

