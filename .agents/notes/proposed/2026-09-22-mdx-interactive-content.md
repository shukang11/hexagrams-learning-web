# Agent Note: MDX 交互式推演内容支持（双轨内容体系）

Status: proposed

## Problem

当前知识体系（`gua/`）的内容全部为通用 Markdown，由轻量自研构建期渲染器 `apps/web/src/lib/markdown.ts` 处理。
这种架构保持了工具中立（在 Obsidian、VSCode、GitHub 等任何阅读器中直接打开即可阅读，零格式污染），且在 Cloudflare Pages 边缘构建非常快速稳定。

但在讲解高阶内容时存在瓶颈：
- **易经/六爻推演高度依赖象数直观**：在介绍动爻变卦推演（如初爻发动、乾之姤）、八宫卦序推演、断卦案例复盘时，纯静态文字和代码块表达力受限。
- **缺乏交互演练能力**：读者无法在正文中直接观察动爻变化、点击切爻、对比本卦变卦，无法享受类似交互式教程（Interactive Playground）的体验。
- **现阶段转义保护阻止了组件渲染**：`markdown.ts` 对正文 HTML 实行全面转义（`escapeHtml`），无法直接内嵌任何 Web 组件或交互小部件。

如果直接全面引入常规 MDX 并强行改写所有文件，又会面临：
1. 破坏 `gua/` 典籍原文的通用性和离线可读性；
2. 顶部复杂的 `import ... from '...'` 相对路径脆弱且污染通用笔记体验。

## Alternatives considered

1. **全面纯 MDX 化（全量迁移 `.md` → `.mdx`）**：
   否决——64 卦典籍、经传原文等标准参考资料无需前端交互，全面改用 MDX 带来不必要的编译开销，且彻底破坏了 Obsidian / 离线编辑器阅读体验。
2. **纯 Fenced Code Block 代码块拦截（```hexagram ... ```）**：
   部分采纳为备选——代码块在静态图表上有优势，但无法承载复杂的用户交互（如点击切爻、多步推演、动态展开抽屉等丰富 Web 体验）。
3. **原生 HTML / Web Component 白名单放行**：
   保留潜力——能在纯 MD 中使用，但编写手感不如组件标签直观，且无法直接复用 Astro 的生态组件。
4. **采用本提案：渐进双轨制 + Zero-Import 全局 MDX**：
   - 基础典籍保持 `.md`（走 `markdown.ts`，极速构建，保证真源纯粹性）；
   - 推演教学与复盘实战采用 `.mdx`，并通过 Astro MDX 配置全局免 import 易学组件白名单，兼顾书写舒适度与阅读器友好度。

## Proposal

### 1. 双轨内容模型

| 维度 | 基础/典籍轨道 (`.md`) | 交互/推演轨道 (`.mdx`) |
|:---|:---|:---|
| **文件后缀** | `.md` | `.mdx` |
| **主要覆盖** | 64卦原文经传、八卦字典、哲学/基础概念 | 动爻推演教程、起卦排盘实战、案例复盘、交互实验 |
| **编译管线** | 轻量构建期自研渲染器（`markdown.ts`，零外部依赖） | Astro MDX 集成（`@astrojs/mdx`） |
| **组件能力** | 纯文本、标准 Markdown 语法、专用旁注标记 | 自由使用预注册的前端交互组件与 Astro 组件 |
| **构建开销** | 极小，零运行时 JS 负担 | 按需水合（仅交互岛载入 JS） |

### 2. 免 Import 体验（Zero-Import DX）

在 MDX 文件内撰写时，**作者无需在文件头部书写任何 `import` 语句**。
由 Astro MDX 配置注入全局组件映射，内容作者直接像原生 HTML 标签一样书写：

```mdx
---
title: 乾卦动爻推演实战：初九潜龙
order: 25
tree: [advanced, practice]
kind: interactive-guide
---

# 初爻发动：天风姤

当起得乾卦，初爻发动时，乾卦变为天风姤：

<HexagramCompare primary={1} movingPositions={[1]} />

最底部的初九阳爻动变转为初六阴爻，整个卦象的气机由纯阳转为阴生于下...
```

在本地非 MDX 宿主（如 Obsidian）中打开时，这些标签呈现为语义清晰的自定义 XML 标签，不会因为顶部缺少 JS 模块导入而破坏排版或报语法错误。

### 3. 首批核心组件规划

- `<Hexagram id={number | string} movingPositions={number[]} />`：单卦可视化（爻画条形图、上下卦象、高亮动爻）。
- `<HexagramCompare primary={number} changed={number} movingPositions={number[]} />`：本卦 ⇄ 变卦 对比看板（带演变箭头与动爻标红）。
- `<Trigram name={string} />`：单体经卦徽章卡片（象意、五行、八卦符号）。
- `<YaoDetail hexagram={number} position={number} />`：爻位详解折叠卡。

## Acceptance criteria

- `apps/web` 安装并配置 `@astrojs/mdx`，能正确识别并编译 `gua/` 下的 `.mdx` 篇目。
- 现存的所有 `.md` 文件不受任何影响，继续经由 `markdown.ts` 解析并保持零破坏。
- `.mdx` 文件无需显式 `import` 即可直接使用 `<Hexagram />` 与 `<HexagramCompare />` 组件。
- 静态展示组件默认零客户端 JavaScript 消耗；带交互的组件遵循 Astro Islands 按需水合。
- 全站构建（`bun run build`）通过，且 Cloudflare Pages 边缘打包成功。

## Risks

- **Astro Content Collections 跨目录加载限制**：`gua/` 位于仓库根目录，可能需要软链接或配置 Astro `rootDir` / 自定义路由加载机制以兼容 MDX 解析。
- **样式割裂**：MDX 编译出的 HTML 需要继承站点知识库正文的统一 Typography 与深浅主题变量（需复用 `wiki.css`）。
