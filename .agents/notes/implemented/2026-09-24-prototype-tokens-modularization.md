# Agent Note: 原型样式表与设计令牌模块化拆分

Status: implemented — 完成 prototypes/_tokens.css 模块化解耦、大厂标准规范演进、全原型页面双主题收敛与守护测试升级

## Problem
随着设计系统演进，`prototypes/_tokens.css` 膨胀至近 1000 行，将纯设计变量（CSS Variables）、多主题覆写、全局 CSS Reset、通用组件零件（按钮体系、表单、徽章、标签页等）以及原型顶栏导航全部杂糅在一个单文件中，导致维护与扩展困难；同时缺乏对现代大厂（Google M3、Apple HIG、Linear）在色彩角色对、Tracking 字距反比、物理微弹动效及材质层次规范的系统化支持。

## Alternatives considered
- **保持单文件并在文件内通过注释分段**：无法解决文件规模过大、多人或多智能体编辑容易冲突的问题。
- **构建时使用 PostCSS/Sass 打包**：增加不必要的构建工具链，破坏了原型层直接在浏览器双击或静态预览开箱即用的轻量性。
- **采用原生 CSS `@import` 模块化组织**：浏览器原生标准支持，无需任何打包工具；单入口导出兼顾零破坏兼容。

## Decision
采用基于职责正交解耦的模块化结构，将单体 `_tokens.css` 拆分为 `prototypes/styles/` 下的独立子样式表，并由 `_tokens.css` 作为统一聚合出口通过 `@import` 导入：

```text
prototypes/
├── _tokens.css                   # 主聚合入口 (@import 引入以下子模块，保持既有原型 100% 引用兼容)
└── styles/
    ├── tokens-vars.css          # [核心纯变量] :root 基础设计令牌（色彩角色对、字距标尺、六爻常数、物理贝塞尔）
    ├── tokens-themes.css        # [主题覆写] 统一收敛为素宣纸墨（浅色）与观象玄黑（暗色），彻底剔除赛博玉律杂音
    ├── base-reset.css           # [基础重置] 基础排版、字阶辅助类、屏幕骨架与动效节流
    ├── components-atoms.css     # [通用原子零件] 按钮体系、表单体系、徽章、标签页、反馈条、空状态等
    └── components-nav.css       # [原型导航条] 原型统一顶栏与胶囊导航（集成 Apple HIG 透光材料）
```

同时升级 `scripts/check-design-tokens.test.ts`，增加递归解析 `@import` 的能力，守护原型对设计令牌消费的完整契约。并在 `DESIGN.md` 中补充 §8.3（物理动力学与生态映射）与 §8.4（现代样式库生态与纯 CSS 仿真）。

最后将全部 12 个原型页面（`index` / `start` / `result` / `gua-index` / `gua-detail` / `wiki` / `learn` / `quiz` / `history` / `article` / `components` / `example`，加上 `_template` 脚手架）收敛到同一规范：

- `<html data-theme="light">` 作为统一默认值；
- 右上角主题切换只剩两个按钮（☀️ 素宣 / 🌙 玄墨），页内 `cyber-zen` 变量块与按钮全部删除；
- `switchTheme()` 统一做历史别名收敛（`cyber-zen` / `dark` → `zen-dark`），防旧 localStorage 值造成死状态；
- 卡片统一采用 `--sa-shadow-card` / `--sa-shadow-hover`，移除页内自造阴影；
- `DESIGN.md` 新增 §1.3（双主题唯一性）与 §1.4（原型页面清单与收敛要求）。

## Consequences
- **维护性提升**：修改设计变量、主题色彩或特定基础组件时，职责清晰隔离，单文件规模降至 100~300 行内。
- **向后兼容**：既有 10+ 个 HTML 原型无需修改任何 `<link>` 路径；所有 `--sa-*` 变量的消费契约完整保留并通过自动化测试守护。
- **双主题唯一**：`light` / `zen-dark` 两套变量成为全站唯一事实，旧 `cyber-zen` 仅作为已废弃别名被收敛，不再产生第三种视觉。
- **为 Web 端铺平道路**：为后续 `apps/web/src/styles/` 的对称解耦提供了经过验证的结构蓝图，确立了向 Astro View Transitions、Open Props、Radix Colors 平滑落地的生产生态通道。
