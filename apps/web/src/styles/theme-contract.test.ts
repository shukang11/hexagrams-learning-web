import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

// 主题契约守护测试：把「双主题唯一性」从 DESIGN.md 的散文约定，固化为机器可校验的门禁。
//
// 契约真源：DESIGN.md §1.3 双主题（只有两种）与 §1.4 原型页面清单与收敛要求。
// 决策记录：.agents/notes/proposed/ 与 prototypes/styles/tokens-themes.css。
//
// 为什么需要它：cyber-zen（赛博玉律/青碧）已于原型层彻底废弃，但 apps/web 是
// 生产端，页内 <style> 块各处复制过主题变量。没有测试兜底时，清理会漏掉某处，
// 或日后无声回潮出第三种主题。本测试即为该清理的验收标准。

const webSrc = join(import.meta.dir, "..");
const stylesDir = join(webSrc, "styles");
const tokensCss = readFileSync(join(stylesDir, "tokens.css"), "utf8");
const layoutAstro = readFileSync(join(webSrc, "components", "Layout.astro"), "utf8");

/** 递归收集 .astro / .css 源码（跳过测试自身与 node_modules）。 */
function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...sourceFiles(path));
    else if (/\.(?:astro|css)$/i.test(entry.name)) found.push(path);
  }
  return found;
}

const sourceFilePaths = sourceFiles(webSrc);

describe("生产端主题契约", () => {
  it("只存在 light 与 zen-dark 两套主题，绝不出现 cyber-zen", () => {
    // 唯一允许出现 cyber-zen 字面量的地方是 Layout.astro 的历史别名收敛
    // 代码行/注释，以及 tokens.css 中记录厂商决策的注释。任何其它位置
    // （尤其是 data-theme 选择器、变量块）都是残留。
    const offenders: string[] = [];

    for (const path of sourceFilePaths) {
      const raw = readFileSync(path, "utf8");
      // 先剥离 CSS 块注释 /* ... */，避免把解释废弃历史的注释误判为残留。
      const withoutCssComments = raw.replace(/\/\*[\s\S]*?\*\//g, "");
      const lines = withoutCssComments.split(/\r?\n/);
      lines.forEach((line, i) => {
        if (!/\bcyber-zen\b/.test(line)) return;
        const at = `${path.replace(webSrc, "src")}:${i + 1}: ${line.trim()}`;

        // JS 单行注释不参与断言（注释可以解释废弃历史）。
        const trimmed = line.trim();
        if (trimmed.startsWith("//")) return;

        // 允许的别名收敛：同一行同时出现 'cyber-zen' 与 'zen-dark' 的判定。
        const isAliasNormalization = line.includes("'cyber-zen'") && line.includes("zen-dark");
        if (!isAliasNormalization) offenders.push(at);
      });
    }

    expect(offenders, `cyber-zen 残留（应已废弃）:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("不存在 data-theme=\"cyber-zen\" 选择器或变量块", () => {
    for (const path of sourceFilePaths) {
      const source = readFileSync(path, "utf8");
      const sel = path.replace(webSrc, "src");
      expect(source, `${sel} 不应定义 cyber-zen 主题`).not.toContain('data-theme="cyber-zen"');
      expect(source, `${sel} 不应定义 cyber-zen 主题`).not.toContain("data-theme='cyber-zen'");
    }
  });

  it("tokens.css 不再定义 cyber-zen 主题块", () => {
    // 注释可以记录废弃历史，但绝不能有真正的选择器或主题变量定义。
    expect(tokensCss).not.toContain('data-theme="cyber-zen"');
    expect(tokensCss).not.toContain("Cyber-Zen (");
    expect(tokensCss).not.toContain("玉律");
    // 不应残留 cyber-zen 专有的青碧色值。
    expect(tokensCss).not.toContain("#00ffa3");
    expect(tokensCss).not.toContain("#06080d");
  });

  it("默认主题为 light，且 html 不再硬编码 zen-dark", () => {
    // 顶层 <html> 标签的 data-theme 必须是 light（DESIGN.md §1.3）。
    expect(layoutAstro).toMatch(/<html[^>]*data-theme="light"/);
  });

  it("Layout.astro 提供 light / zen-dark 两个主题按钮", () => {
    expect(layoutAstro).toContain('id="btn-theme-light"');
    expect(layoutAstro).toContain('id="btn-theme-dark"');
    expect(layoutAstro).not.toContain('id="btn-theme-zen"');
    expect(layoutAstro).not.toContain('id="btn-theme-cyber"');
  });

  it("Layout.astro 的主题初始化回退值为 light（防旧 localStorage 造成闪错）", () => {
    // 初始化读取失败或键缺失时，回退必须是 light，与 DESIGN.md 默认一致。
    expect(layoutAstro).toMatch(/getAttribute\('data-theme'\)\s*\|\|\s*'light'/);
  });

  it("Layout.astro 收敛历史别名为 zen-dark", () => {
    // 旧 localStorage 可能存有 'dark' 或 'cyber-zen'，必须收敛到 zen-dark。
    expect(layoutAstro).toContain("'cyber-zen'");
    expect(layoutAstro).toContain("=== 'dark'");
    expect(layoutAstro).toMatch(/\?\s*'zen-dark'/);
  });

  it("每个消费的 --theme-* 变量都在 tokens.css 有定义或默认值回退", () => {
    const defined = new Set(
      Array.from(tokensCss.matchAll(/(^|[;{\s])(--theme-[\w-]+)\s*:/gm), (m) => m[2]),
    );
    // tokens.css 内的 --sa-* 基础令牌也可能是 --theme-* 的取值来源，不参与本断言。
    const missing: string[] = [];

    for (const path of sourceFilePaths) {
      if (path.endsWith("theme-contract.test.ts")) continue;
      const source = readFileSync(path, "utf8");
      const localDefs = new Set(
        Array.from(source.matchAll(/(^|[;{\s])(--theme-[\w-]+)\s*:/gm), (m) => m[2]),
      );
      if (path.includes("theme-contract")) continue;

      for (const match of source.matchAll(/var\(\s*(--theme-[\w-]+)\s*(,)?/g)) {
        const token = match[1];
        const hasFallback = Boolean(match[2]);
        if (defined.has(token) || localDefs.has(token) || hasFallback) continue;
        missing.push(`${token} (used by ${path.replace(webSrc, "src")})`);
      }
    }

    expect(missing, `未定义且无回退的 --theme-* 变量:\n${missing.join("\n")}`).toEqual([]);
  });
});
