import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const guaDir = join(root, "gua");
const wikiComponents = join(root, "apps", "web", "src", "components", "wiki");
const wikiPage = join(root, "apps", "web", "src", "app", "wiki", "[slug]", "page.tsx");
const mdxRendererPath = join(wikiComponents, "wiki-mdx.tsx");

/** 递归列出 `gua/` 下指定扩展名的正文（剔除作者旁注）。 */
function listGuaBodies(ext: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.includes(".教案.")) continue;
      else if (entry.name.endsWith(ext)) out.push(p);
    }
  };
  walk(guaDir);
  return out.sort();
}

/** 正文里是否用了 GFM 表格（表头行后紧跟分隔行）。 */
function hasGfmTable(text: string): boolean {
  return /^\s*\|.*\|\s*$/m.test(text) && /^\s*\|[\s:|-]+\|\s*$/m.test(text);
}

/**
 * 正文单一真源守卫。
 *
 * 背景：`.mdx` 篇目曾按 slug 硬编码渲染 React 预渲染组件（`YinYangWikiArticle` 等），
 * 与 `gua/*.mdx` 形成两份等价正文。改一处不同步另一处，站点上看不到改动。
 *
 * 终态：正文只存在于 `gua/`，`.mdx` 由服务端编译渲染（`wiki-mdx.tsx`）。
 * 本测试钉住这一点，防止"预渲染组件"以任何形式回潮。
 */
describe("Wiki 正文单一真源", () => {
  it("不存在按 slug 硬编码的正文预渲染组件", () => {
    for (const f of ["yin-yang-article.tsx", "wuxing-article.tsx", "wiki-mdx-articles.tsx"]) {
      expect(existsSync(join(wikiComponents, f)), `${f} 是正文的第二份真源，不应存在`).toBe(false);
    }
  });

  it("知识页不对 slug 做正文分支", () => {
    const src = readFileSync(wikiPage, "utf8");
    // 任何 `slug === "..."` 的分支都是硬编码正文的味道
    expect(src).not.toMatch(/slug\s*===\s*["']/);
  });

  it("不存在引用预渲染正文组件的活代码", () => {
    const offenders: string[] = [];
    const scan = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
        const p = join(dir, entry.name);
        if (entry.isDirectory()) scan(p);
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const text = readFileSync(p, "utf8");
          if (/YinYangWikiArticle|WuxingWikiArticle|MovingLinesWikiArticle/.test(text)) offenders.push(p);
        }
      }
    };
    scan(join(root, "apps", "web", "src"));
    expect(offenders, `仍在引用预渲染正文组件：\n${offenders.join("\n")}`).toEqual([]);
  });

  it(".mdx 走服务端 MDX 编译，而非轻量 markdown 渲染器", () => {
    const src = readFileSync(wikiPage, "utf8");
    expect(src).toMatch(/ext\s*===\s*["']mdx["']\s*\?\s*<WikiMdx/);
    // 免 import 组件映射表必须被真正消费
    const mdxRenderer = readFileSync(join(wikiComponents, "wiki-mdx.tsx"), "utf8");
    expect(mdxRenderer).toMatch(/wikiMdxComponents/);
  });
});

/**
 * 正文语法 ↔ 渲染器能力对账。
 *
 * 两条渲染路径能力不同，而作者看不出来：
 *   `.md`  → 自研渲染器（`web-shared/src/markdown.ts`），**自带表格分支**；
 *   `.mdx` → `next-mdx-remote`，默认只认 CommonMark，**不含 GFM 表格**。
 *
 * 缺了 `remark-gfm`，`.mdx` 里的表格会静默降级为「带字面 `|` 的段落」：
 * 构建绿、全部测试绿，只有人去看页面才现形。2026-10-14 写教学节 3.5（形态：表 + 练）
 * 时首次踩到——「表 + 练」必须用 `.mdx`（要挂答题组件），而此前**没有任何 `.mdx` 用过表格**，
 * 所以这条组合从未被任何门禁覆盖过。
 *
 * 本断言不看渲染器写了什么，只看**正文真的用了**什么：正文用到表格，渲染器就必须支持表格。
 */
describe("正文语法 ↔ 渲染器能力对账", () => {
  it("`.mdx` 正文用到的 GFM 表格，MDX 渲染器必须启用 remark-gfm", () => {
    const withTables = listGuaBodies(".mdx").filter((p) => hasGfmTable(readFileSync(p, "utf8")));
    expect(
      withTables.length,
      "`.mdx` 里没有一篇用到表格时本对账无意义（要么补样本，要么说明表格已迁回 `.md`）",
    ).toBeGreaterThan(0);

    const src = readFileSync(mdxRendererPath, "utf8");
    expect(
      src,
      "以下 `.mdx` 用了 GFM 表格，但 MDX 渲染器没有启用 remark-gfm，" +
        "表格会静默降级成带字面 `|` 的段落：\n" +
        withTables.map((p) => p.replace(root, "")).join("\n"),
    ).toMatch(/remarkPlugins\s*:\s*\[[^\]]*remarkGfm/);
  });

  it("`.mdx` 的表格与 `.md` 一样套一层 `.md-table-wrap`（窄屏横向滚动靠它）", () => {
    const withTables = listGuaBodies(".mdx").filter((p) => hasGfmTable(readFileSync(p, "utf8")));
    expect(withTables.length, "`.mdx` 里没有一篇用到表格时本对账无意义").toBeGreaterThan(0);

    const src = readFileSync(join(wikiComponents, "mdx-components.tsx"), "utf8");
    expect(
      src,
      "`.mdx` 用了表格，但 MDX 组件映射里没给 `table` 套 `.md-table-wrap`：" +
        "`.doc-body .md-table-wrap` 提供 overflow-x: auto，缺了它宽表在窄屏溢出容器而不是滚动。",
    ).toMatch(/md-table-wrap/);
  });
});
