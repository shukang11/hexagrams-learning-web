import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const wikiComponents = join(root, "apps", "web", "src", "components", "wiki");
const wikiPage = join(root, "apps", "web", "src", "app", "wiki", "[slug]", "page.tsx");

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
