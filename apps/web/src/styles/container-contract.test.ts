import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, extname, relative, resolve } from "node:path";
import { describe, expect, it } from "bun:test";

/**
 * 版心契约门禁 —— 守护 DESIGN.md §2.2 的「两档封闭枚举」。
 *
 * 背景：重建期间每页各自发明了一个容器宽度，生产端实际存在
 * 1280 / 1180 / 1100 / 1040 / 1000 / 960 / 无容器 七种形态，而 DESIGN.md 当时
 * 只给了一句「1040px~1120px」的**范围**——范围不是规范，是漂移许可证：
 * 1040 / 1100 / 1000 全都自称合规。同时水平留白被页面各自发明成 20 / 16 / 0px，
 * 其中 /start 与 /result 在窄视口下内容直接贴屏幕边。
 * 详见 .agents/notes/ 版心收敛记录。
 *
 * 现行契约（DESIGN.md §2.2）：
 *   - 只有两档：wide 1280（`.sa-container`）/ prose 1040（`.sa-container--prose`）；
 *   - 水平留白唯一值 20px，与宽度一起由 `.sa-container` 提供；
 *   - 页面不得自带容器宽度或水平留白，必须显式消费 `.sa-container`。
 *
 * 断言对象特意选「页面不得声明宽度」而不是「宽度必须是 1280/1040」：
 * 前者连带挡住未来出现的第七种宽度，且不会把 token 的数值焊死在测试里。
 */

const srcDir = join(import.meta.dir, "..");
const webRoot = join(srcDir, "..");
const pagesDir = join(srcDir, "app");
const stylesDir = join(srcDir, "styles");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

const rel = (file: string) => relative(webRoot, file).replace(/\\/g, "/");
const pageFiles = walk(pagesDir).filter((f) => f.endsWith("page.tsx") && !f.endsWith(".test.ts"));
const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");

/**
 * 页面里允许出现的 max-width 上限。
 * 页面仍可为「小元素」声明宽度（提示框 520px、副标题 660px、正文 78ch…），
 * 但一旦 ≥ 900px 就只可能是主容器，必须走 `.sa-container`。
 */
const SMALL_ELEMENT_MAX_WIDTH = 900;

describe("版心契约（DESIGN.md §2.2）", () => {
  it("页面不得自带容器宽度：pages/** 不存在 ≥900px 的 max-width", () => {
    const offenders: string[] = [];
    for (const file of pageFiles) {
      read(file)
        .split("\n")
        .forEach((line, idx) => {
          // 跳过断点：`@media (max-width: 900px)` 不是宽度声明
          if (/@media/.test(line)) return;
          for (const m of line.matchAll(/max-width:\s*(\d+(?:\.\d+)?)px/g)) {
            if (Number(m[1]) >= SMALL_ELEMENT_MAX_WIDTH) {
              offenders.push(`${rel(file)}:${idx + 1}  ${line.trim()}  ← 容器宽度必须来自 .sa-container`);
            }
          }
        });
    }
    expect(
      offenders,
      `页面自行声明了容器级宽度（DESIGN.md §2.2 只允许 wide 1280 / prose 1040，且必须由 .sa-container 提供）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("每个页面都显式消费 .sa-container，或由其布局骨架组件提供（新页面不得漏掉版心容器）", () => {
    // 壳层自身的 sa-container 属于导航/页脚，不能算作页面内容的版心 ——
    // 否则「所有页面都 import Layout」会让本条断言退化为恒定通过。
    const SHELL_ONLY_PROVIDER = "apps/web/src/app/layout.tsx";

    const resolveImport = (fromFile: string, spec: string): string | null => {
      if (spec.startsWith("@/")) {
        const base = join(srcDir, spec.slice(2));
        for (const cand of [`${base}.tsx`, join(base, "index.tsx")]) {
          if (existsSync(cand)) return cand;
        }
        return null;
      }
      const relPath = resolve(join(fromFile, ".."), spec);
      for (const cand of [`${relPath}.tsx`, relPath, join(relPath, "index.tsx")]) {
        if (existsSync(cand)) return cand;
      }
      return null;
    };

    const providersOf = (file: string): string[] =>
      [...read(file).matchAll(/import\s+[\w{},\s*]+\s+from\s+["']([^"']+)["']/g)]
        .map((m) => resolveImport(file, m[1]!))
        .filter((f): f is string => Boolean(f))
        .filter((f) => rel(f) !== SHELL_ONLY_PROVIDER && /\bsa-container\b/.test(read(f)));

    const offenders = pageFiles
      .filter((f) => !/\bsa-container\b/.test(read(f)))
      .filter((f) => providersOf(f).length === 0)
      .map(rel);
    expect(
      offenders,
      `以下页面既不自带 sa-container，也没有引入提供版心的骨架组件（如 WikiShell）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("宽度与水平留白只有一份真源：.sa-container 定义在 global 样式且只引用 token", () => {
    // 2026-09-27：global.css 已按分片拆为 styles/global/*（见
    // .agents/notes/implemented/2026-09-27-global-start-css-split.md）。
    // `.sa-container` 现住在 styles/global/03-container.css。
    // 本断言不改为“扫整个 styles/”——那会退化为“任何地方定义都算数”，
    // 失去“唯一定义处”的约束力。故精确指向版心所在分片，并额外断言：
    // (a) 该分片仍是唯一声明处；(b) 分片内容确实被入口引入。
    const containerFile = join(stylesDir, "global", "03-container.css");
    const containerCss = read(containerFile);

    expect(containerCss).toMatch(/\.sa-container\s*\{/);
    expect(containerCss).toMatch(/\.sa-container--prose\s*\{/);

    // .sa-container 块内不得出现裸 px 数值（否则 token 就不是真源了）
    const block = containerCss.slice(containerCss.indexOf(".sa-container {"), containerCss.indexOf(".sa-container--prose {"));
    expect(block, `.sa-container 内出现裸数值，应改用 token：\n${block}`).not.toMatch(/\d+px/);
    expect(block).toContain("max-width: var(--sa-container-max-width)");
    expect(block).toContain("padding-inline: var(--sa-container-gutter)");

    // 该分片必须真的被聚合入口引入（防“分片存在但没人引用”的静默失效）
    const globalEntry = read(join(srcDir, "app", "globals.css"));
    expect(
      globalEntry,
      "app/globals.css 应定义 .sa-container 或引入版心分片",
    ).toMatch(/\.sa-container\s*\{|@import.*03-container\.css/);

    // 唯一定义处：页面与其它样式文件不得再定义 .sa-container
    const otherDefs = [join(srcDir, "components"), pagesDir]
      .flatMap(walk)
      .filter((f) => [".astro", ".css", ".tsx"].includes(extname(f)))
      .filter((f) => /\.[^\w]*sa-container\s*(,|\{)/.test(read(f).replace(/\/\*[\s\S]*?\*\//g, "")))
      .filter((f) => resolve(f) !== resolve(containerFile))
      .map(rel);
    expect(otherDefs, `以下文件重复定义了 .sa-container（真源应仅在 styles/global/03-container.css）：\n${otherDefs.join("\n")}`).toEqual([]);
  });

  it("tokens.css 声明的两档宽度与唯一 gutter 都存在", () => {
    const tokens = read(join(stylesDir, "tokens.css"));
    expect(tokens).toMatch(/--sa-container-max-width:\s*1280px;/);
    expect(tokens).toMatch(/--sa-container-max-width-prose:\s*1040px;/);
    expect(tokens).toMatch(/--sa-container-gutter:\s*20px;/);
  });

  it("壳层（Layout）与知识库骨架复用同一容器类，不另写宽度", () => {
    for (const file of [join(srcDir, "components", "site-header.tsx"), join(srcDir, "app", "wiki", "page.tsx")]) {
      const src = read(file);
      expect(src, `${rel(file)} 未复用 .sa-container`).toMatch(/\bsa-container\b/);
      // 壳层允许有 max-width 吗？不允许——否则又是第二份真源。
      expect(src, `${rel(file)} 自带 max-width，应交给 .sa-container`).not.toMatch(/max-width:\s*var\(--sa-container-max-width/);
    }
  });
});
