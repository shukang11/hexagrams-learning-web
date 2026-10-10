# apps/web AGENTS.md

## 模块定位

**面向最终用户的 Next.js 静态 Web 应用**（`@hlw/web`）。

- `output: 'export'` → 产物 `out/`，托管于 Cloudflare Pages / 任意静态服务器
- 原 Astro 站已退场；演进路线见 [.agents/notes/proposed/2026-10-09-astro-removal-next-only-evolution.md](../../.agents/notes/proposed/2026-10-09-astro-removal-next-only-evolution.md)

## 命令

```bash
bun run dev          # 根 package.json → 本应用
bun run build        # prebuild 复制 64 卦 JSON → public/data/hexagrams/
```

## 样式

- 主题真源：`src/styles/tokens.css` + `src/app/globals.css`（shadcn 变量桥接；含 `components.css` 的 `sa-card` / `sa-btn`）
- 页级 CSS：`src/styles/*.css` 与 `src/styles/pages/**`；`/gua` 视图见 `gua-index-views.css`
- 页面交互：`components/**` + `hooks/use-*-page.ts`；`/start` 四模式在 `components/start/*-cast-panel.tsx`
- `/start` 主标记：`components/start/start-page.tsx`

## 共享逻辑

- 站点 `lib/` 真源在 **`@hlw/web-shared`**；本目录下同名文件仅为 `export *` 再导出（兼容 `@/lib/*` 导入）。

## 契约测试

- `src/link-contract.test.ts` — App Router 死链门禁
- `src/styles/css-contract.test.ts`、`theme-contract.test.ts`、`container-contract.test.ts`
- `src/bundle-guard.test.ts` → 扫描 `out/`
- `src/lib/*-contract.test.ts` → Next 页面路径
