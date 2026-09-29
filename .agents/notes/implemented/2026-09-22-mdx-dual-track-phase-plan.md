# Agent Note: 方案 B 渐进扩展落地（MDX 双轨制与 Zero-Import 架构）

Status: implemented — 四阶段全部落地：依赖与 loader、免 import 组件库、路由分支渲染、试点篇目上线

## Problem

在提案 [2026-09-22-mdx-interactive-content.md](../proposed/2026-09-22-mdx-interactive-content.md) 中，我们明确了推演系统需要 MDX 交互能力与免 import 组件体系，但尚未敲定具体的工程实施路线。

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

## Decision

按方案 B 的四阶段推进，全部落地：

**阶段一（基础设施与 loader）**：`apps/web` 安装 `@astrojs/mdx`（`^4.3.14`）并在 `astro.config.mjs` 的 `integrations` 中引入 `mdx()`；`wiki-content.ts` 扫描通配扩展为 `*.{md,mdx}`，`ArticleDoc` 暴露 `ext: "md" | "mdx"`（判定按文件后缀，非内容嗅探），死链与元数据测试对两种扩展无差别生效。

**阶段二（免 import 组件库）**：`components/wiki/interactive/` 落成三个组件——`HexagramView`（可视化卦象图，支持卦名/卦序/爻画入参）、`HexagramCompareView`（本变卦对比板）、`YaoSandboxView`（切爻演练微沙盒）。统一由 `mdx-components.ts` 导出 `interactiveComponents`（同时登记短名与组件原名），MDX 撰写侧无需任何 `import`。

**阶段三（路由分支渲染）**：`/wiki/[slug].astro` 用 `import.meta.glob("../../../../../gua/**/*.mdx")` 预加载全部 MDX 工厂；`article.ext === "mdx"` 时按 POSIX 归一化路径匹配 glob key、`await` 出 `default` 作为 `MdxContent`，并以 `<MdxContent components={interactiveComponents} />` 渲染；`.md` 仍走 `renderMarkdown()`。两者共用同一套左树 / WikiToc / 前后篇跳转，正文容器分别为 `.doc-body` 与 `.doc-body--mdx`（后者用 `flow-root` 隔离交互组件的边距折叠）。

**阶段四（试点与门禁）**：落地两篇 `.mdx` 试点——`gua/01_周易本体/理论与经传/阴阳.mdx` 与 `gua/03_推演系统/六爻预测/动爻与变卦推演.mdx`，验证免 import 直接渲染 `<Hexagram />` 与 `<HexagramCompare />`。

## Consequences

- **正面**：推演系统章节可写交互式内容而无需维护 `import` 头部；`.md` 与 `.mdx` 在同一路由下行为一致，既有 82 篇纯 Markdown 渲染与测试零改动；`gua/` 保持在仓库根目录，不引入软链接的跨平台风险。
- **构建期契约**：新增一篇 `.mdx` 后，`import.meta.glob` 在构建期静态收集，无需改页面代码；但 glob 模式硬编码了从 `pages/wiki/` 到仓库根 `gua/` 的相对层级（`../../../../../`），移动页面目录或改变 `gua/` 位置会静默失效。
- **TOC 契约**：MDX 分支的目录大纲仍由 frontmatter 与正文统一提取，未采用 MDX 编译产物导出的 `getHeadings()` —— 两轨的 heading 数据结构因此保持同一份 `HeadingItem`，避免出现第二套大纲真源。
- **组件层待补**：提案中的 `mdx-dual-track-phase-plan` 只承诺三个组件，若后续需要新交互组件，仍在 `mdx-components.ts` 统一登记（此处是免 import 的唯一真源）。

## 相关

- 上游提案：[2026-09-22-mdx-interactive-content.md](../proposed/2026-09-22-mdx-interactive-content.md)
- 知识库分层：[2026-09-21-knowledge-base-and-guided-path.md](../proposed/2026-09-21-knowledge-base-and-guided-path.md)
- 路线图：[docs/topics/overview/roadmap.md](../../../docs/topics/overview/roadmap.md)
