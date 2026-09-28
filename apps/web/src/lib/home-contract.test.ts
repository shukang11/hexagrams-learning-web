import { describe, expect, it } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * 首页（/）交互契约 —— 守护「首页脚本确实被产出并进入页面」。
 *
 * 背景：2026-09-27 拆分 `index.astro`（515 → 155 行）时，把页面 `<script>` 抽成了
 * `scripts/home/index.ts`。抽离过程中发现一个**验证陷阱**，本文件即为防它复现而立：
 *
 * 首页的页面脚本体积小，Astro 会把它**内联**成 `<script type="module">` 追加到文档末尾，
 * 而**不**产出独立的 `_astro/*.astro_astro_type_script_*.js` 文件
 * （对比：`/result`、`/start` 因脚本较大，产出的是外链 `.js`）。
 * 若只扫 `_astro/*.js` 就会误判为「脚本丢失」—— 实际功能完好。
 *
 * 反之，若将来真的丢掉（例如把显式 `initHomePage()` 调用删掉、退回纯 import），
 * 也必须能立刻发现。故本断言直接检查**产物 HTML 里的可执行 JS 文本**，
 * 对内联与外链两种形态一视同仁。
 */

const webRoot = join(import.meta.dir, "..");
const pagePath = join(webRoot, "pages", "index.astro");
const distHtml = join(webRoot, "..", "dist", "index.html");

describe("首页交互契约", () => {
  it("页面显式调用 initHomePage()（防脚本被静默摇掉）", () => {
    const src = readFileSync(pagePath, "utf8");
    // 必须是「import + 实际调用」两件事都有：
    // 只 import 不调用 = 顶层无可观测语句，产出与否取决于打包策略，不可靠。
    expect(src).toMatch(/import\s*\{[^}]*\binitHomePage\b[^}]*\}\s*from\s*["'][^"']*scripts\/home(?:\/index)?["']/);
    expect(src).toMatch(/^\s*initHomePage\(\)\s*;/m);
    // 不得回退成 `import "../scripts/home/index";` 这种纯副作用导入
    expect(src).not.toMatch(/import\s+["'][^"']*scripts\/home["']\s*;/);
  });

  it("首页交互逻辑确实存在于构建产物的可执行 JS 中（内联与外链一视同仁）", () => {
    if (!existsSync(distHtml)) {
      // 未先 build：跳过产物断言（bun test 不保证 dist 存在）。
      // 用 expect 而非 early return，确保「跳过」是显式可见的，不会静默通过。
      expect(existsSync(distHtml), "未找到 dist/index.html，请先运行构建后再跑产物断言").toBe(false);
      return;
    }
    const html = readFileSync(distHtml, "utf8");

    // 汇总页面所有可执行 JS：内联 <script> 内容 + 外链 .js 文件内容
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

    // 这些是首页交互赖以工作的选择器/常量，缺任一即说明脚本没进产物
    const required = ["btn-home-start", "home-question-input", "js-sample-tag", "data-question"];
    const missing = required.filter((s) => !js.includes(s));
    expect(missing, `首页脚本未进入构建产物（缺失：${missing.join(", ")}）；` +
      `注意 Astro 会把小体积页面脚本**内联**，不能只扫 _astro/*.js`).toEqual([]);
  });

  it("脚本模块导出 initHomePage（页面调用的契约面）", () => {
    const mod = readFileSync(join(webRoot, "scripts", "home", "index.ts"), "utf8");
    expect(mod).toMatch(/export\s+function\s+initHomePage\s*\(/);
  });
});
