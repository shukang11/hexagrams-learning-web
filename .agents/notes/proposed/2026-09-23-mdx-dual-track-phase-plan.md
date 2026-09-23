# Agent Note: 方案 B 渐进扩展落地计划（MDX 双轨制与 Zero-Import 架构）

Status: proposed — 明确方案 B 渐进架构的四阶段落地实施步骤与契约设计

## Problem

在提案 [2026-09-22-mdx-interactive-content.md](./2026-09-22-mdx-interactive-content.md) 中，我们明确了推演系统需要 MDX 交互能力与免 import 组件体系，但尚未敲定具体的工程实施路线。

经讨论，我们放弃了侵入性强、依赖 `src/content/` 软链接的方案 A（Astro Content Layer 全面接管），选定**方案 B（渐进双轨制扩展）**。
方案 B 的核心挑战在于：
1. `gua/` 位于仓库根目录而非 `apps/web/src/`，需通过 Vite/Rollup 构建管线与 Astro 页面完成解耦加载；
2. 需在同一动态路由 `/wiki/[slug].astro` 下无缝支持 `.md`（自研轻量极速 HTML 渲染）与 `.mdx`（Astro MDX 组件实例化渲染），且保持左侧导航树、右侧目录大纲（WikiToc）、前向后向跳转的完全一致；
3. 免 import 组件需要优雅地暴露给 MDX 渲染上下文，同时保持样式与项目 Token 一致。

## Alternatives considered

- **方案 A（Astro 原生 Content Collections）**：
  将根目录 `gua/` 软链接至 `apps/web/src/content/gua/`。虽然符合 Astro 官方范式，但跨目录软链接在 Windows/CI/Cloudflare Pages 边缘构建环境中可能存在权限、路径解析或 Git 跟踪边界问题，侵入性较大。
- **方案 B（双分支加载器，本实施方案）**：
  保持 `apps/web/src/lib/wiki-content.ts` 为元数据唯一扫描源（扩展扫描 `*.{md,mdx}`）；在 `/wiki/[slug].astro` 路由中，对 `.md` 走自研 `renderMarkdown()` 生成静态 HTML，对 `.mdx` 走 Vite `import.meta.glob` 动态载入 MDX 组件，并显式注入免 import 组件映射表 `components={mdxComponents}`。零破坏、低耦合。

## Proposal: 实施阶段规划 (Implementation Phases)

### 阶段一：依赖与基础设施就绪 (Infrastructure & Loader)

1. **依赖安装与集成配置**：
   - 在 `apps/web` 安装 `@astrojs/mdx`。
   - 配置 `apps/web/astro.config.mjs`，引入 `mdx()` 插件。
2. **知识库元数据收集扩展 (`wiki-content.ts`)**：
   - 将扫描通配由 `gua/**/*.md` 扩展为 `gua/**/*.{md,mdx}`。
   - 提取逻辑：对于 `.mdx`，利用一致的 YAML frontmatter 解析规范提取 `title`, `slug`, `tree`, `order`, `kind` 等。
   - 暴露文件物理路径或 `extension`（`'md' | 'mdx'`），便于路由层进行分支渲染。
3. **测试保障**：
   - 确保 `wiki-content.test.ts` 和所有死链检测对 `.mdx` 文件无差别生效。

### 阶段二：免 Import 交互推演组件库封装 (Zero-Import Components)

在 `apps/web/src/components/wiki/interactive/` 中构建 MDX 专用组件，并由统一索引 `mdx-components.ts` 导出：

1. **`<Hexagram />` (可视化卦象图)**：
   - 支持通过卦名（如 `name="乾"`）、卦序（如 `id="01"`）或爻画（如 `lines="111111"`）直接绘制精准六爻条形图。
   - 支持标出动爻位置（如 `moving={[1]}`）与变色高亮。
2. **`<HexagramCompare />` (本变卦推演对比板)**：
   - 接收 `primary`（本卦）与 `changed` 或 `moving`（变卦/动爻），左右并列展示。
   - 标注“动爻所在”、“气化生克”，适配亮/暗主题。
3. **`<YaoSandbox />` (轻量切爻演练微沙盒)**：
   - 支持客户端点击任意爻位实时翻转阴阳，下方联动显示即时变卦名称。

### 阶段三：路由分支渲染与样式统一 (`/wiki/[slug].astro`)

1. **分支加载渲染**：
   - 使用 Vite `import.meta.glob('/../../gua/**/*.mdx')` 预加载所有 MDX 组件工厂。
   - 渲染路由判断：
     ```astro
     {entry.ext === 'mdx' && MdxComponent ? (
       <article class="doc-body mdx-body">
         <MdxComponent components={interactiveComponents} />
       </article>
     ) : (
       <article class="doc-body" set:html={html} />
     )}
     ```
2. **目录大纲（TOC）适配**：
   - `.md` 继续由正则生成 headings；
   - `.mdx` 可由编译后的导出 `getHeadings()` 或统一 ast 提取大纲，传给右侧 `WikiToc.astro`。
3. **样式与排版对齐**：
   - 确保 `mdx-body` 继承已有的 `wiki.css` 风格体系，字体、代码块、引用块及组件外边距无缝衔接。

### 阶段四：推演实战样例篇目落地与验收 (Validation & Docs)

1. **试点篇目改造/新增**：
   - 在 `gua/03_推演系统/六爻预测/` 目录落地第一篇实战 MDX：如 `03_推演系统/六爻预测/动爻变卦推演.mdx`（或对已有章节做试点）。
   - 验证无需写任何 `import` 即可直接在正文中渲染 `<Hexagram />` 与 `<HexagramCompare />`。
2. **构建与边缘环境门禁**：
   - 运行 `bun run check`（包含 TypeScript 检查、astro-check、全部单元测试）。
   - 验证 Cloudflare Pages 边缘构建产物大小与运行正常。

## Acceptance criteria

- [ ] `apps/web` 成功安装并配置 `@astrojs/mdx`。
- [ ] `wiki-content.ts` 具备 `.md` 与 `.mdx` 统一扫描与解析能力。
- [ ] `/wiki/[slug].astro` 实现双轨分支渲染：`.md` 走轻量 HTML 拼接，`.mdx` 走组件挂载。
- [ ] MDX 撰写无需任何顶部 `import` 即可调用 `<Hexagram />` 与 `<HexagramCompare />`。
- [ ] 现存 16 篇上线篇目及 82 篇全量纯 Markdown 渲染和测试行为 100% 不受影响。
- [ ] `bun run test` 与 `bun run build` 100% PASS。

## Risks

1. **Vite `import.meta.glob` 跨目录相对路径限制**：从 `apps/web/src/pages/` 动态引入仓库根目录 `../../gua/**/*.mdx`，需注意构建时根路径解析及 Vite alias 配合。
2. **Headings 大纲提取契约一致性**：需确保 MDX 导出的 `getHeadings()` 数据结构与现有自研 TOC 所需的 `HeadingItem` 接口平滑对齐。
