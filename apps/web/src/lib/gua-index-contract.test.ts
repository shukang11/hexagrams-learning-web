import { describe, expect, it } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * /gua（64 卦速查）页交互契约 —— 守护「脚本已抽离、且确实进入产物」。
 *
 * 背景：2026-09-27 拆分 `pages/gua/index.astro`（911 → 298 行）。本轮把
 * `<script is:inline>`（201 行）抽成 `scripts/gua-index/index.ts`，并**去掉了 `is:inline`**。
 *
 * 这是本仓库唯一一次「脚本打包方式改变」的重构（见
 * .agents/notes/implemented/2026-09-27-gua-index-split.md），原因与风险：
 *
 *   - `is:inline` 的原语义：不转换、不打包，按书写位置**立即执行**。
 *     原脚本把全部逻辑包在裸 `DOMContentLoaded` 监听里，靠「立即执行 → 事件尚未触发」成立。
 *   - 去掉 `is:inline` 后脚本成为**打包模块**（defer 语义）。按 HTML 规范，
 *     deferred module 仍在 `DOMContentLoaded` **之前**求值，故裸监听仍会触发——
 *     但这属于**依赖规范时序**的脆弱假设。
 *   - 故同时改用 `readyState` 守卫（与 scripts/start、scripts/result 一致），
 *     两种情形都覆盖，且绑定时机等价（模块本身已 defer，DOM 就绪）。
 *
 * 本测试即钉住这两点，防止有人「顺手」改回 `is:inline` 或改回裸监听。
 */

const webRoot = join(import.meta.dir, "..");
const pagePath = join(webRoot, "pages", "gua", "index.astro");
const modPath = join(webRoot, "scripts", "gua-index", "index.ts");
const distHtml = join(webRoot, "..", "dist", "gua", "index.html");

describe("/gua 页交互契约", () => {
  it("页面不再使用 is:inline，且显式调用 initGuaIndexPage()", () => {
    const src = readFileSync(pagePath, "utf8");
    // 去掉 is:inline 是本轮的刻意决策（打包方式变化），不得回退
    expect(src, "页面 <script> 不得再带 is:inline（会退回非打包、按位置立即执行的旧语义）")
      .not.toMatch(/<script[^>]*\bis:inline/);
    expect(src).toMatch(/import\s*\{[^}]*\binitGuaIndexPage\b[^}]*\}\s*from\s*["'][^"']*scripts\/gua-index/);
    expect(src).toMatch(/^\s*initGuaIndexPage\(\)\s*;/m);
  });

  it("脚本模块用 readyState 守卫，而非裸 DOMContentLoaded 直包全体", () => {
    const mod = readFileSync(modPath, "utf8");
    expect(mod).toMatch(/export\s+function\s+initGuaIndexPage\s*\(/);
    expect(mod, "必须含 readyState 守卫").toMatch(/if\s*\(\s*document\.readyState\s*===\s*["']loading["']\s*\)/);
    // 反例：把整个函数体重新包回 `document.addEventListener("DOMContentLoaded", () => { ... })`
    // 是原 is:inline 时代的形态，改打包模块后属脆弱写法。
    expect(mod).not.toMatch(/document\.addEventListener\(\s*["']DOMContentLoaded["']\s*,\s*\(\s*\)\s*=>\s*\{/);
  });

  it("必须挂 astro:page-load 兜底，且初始化幂等（否则跨页导航进 /gua 全部交互失效）", () => {
    const mod = readFileSync(modPath, "utf8");
    // 全站启用 <ClientRouter />：跨页导航不会重新执行 ES 模块，只派发 astro:page-load。
    // 漏挂 = Tab/筛选/搜索/卦序歌高亮全部静默失效（页面不报错）。
    expect(mod, "缺少 astro:page-load 兜底：从站内其它页点进 /gua 后交互全部失效")
      .toMatch(/document\.addEventListener\(\s*["']astro:page-load["']\s*,\s*initGuaIndexPage\s*\)/);
    // 幂等：首次加载已调用一次，page-load 还会再调；无守卫会重复绑定监听器，
    // 点一次诗句触发两遍，第二遍命中「已 active → clearSongFocus」→ 表现为「点了没反应」。
    expect(mod, "initGuaIndexPage 缺少幂等守卫：重复绑定会让单击退化为「加类后再取消」")
      .toMatch(/dataset\.guaIndexBound/);
  });

  it("交互逻辑确实存在于构建产物的可执行 JS 中（内联与外链一视同仁）", () => {
    if (!existsSync(distHtml)) {
      expect(existsSync(distHtml), "未找到 dist/gua/index.html，请先运行构建").toBe(false);
      return;
    }
    const html = readFileSync(distHtml, "utf8");
    // Astro 对小体积页面脚本会内联、大的走外链；两种形态都要合并检索
    // （教训见 2026-09-27-index-page-split.md）。
    const inlineJs = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => m[1])
      .join("\n");
    const extJs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)]
      .map((m) => m[1])
      .map((h) => join(webRoot, "..", "dist", h.replace(/^\//, "").split("?")[0]))
      .filter(existsSync)
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");
    const js = inlineJs + "\n" + extJs;

    // 四类视图 + 搜索 + 卦序歌，各取一个标志串
    const required = ["lens-tab-btn", "data-wenwang-filter", "data-palace-filter",
                      "data-matrix-filter", "song-chunk", "search-empty-state"];
    const missing = required.filter((s) => !js.includes(s));
    expect(missing, `/gua 脚本未进入产物（缺失：${missing.join(", ")}）`).toEqual([]);
  });
});
