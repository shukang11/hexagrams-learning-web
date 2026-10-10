import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, extname, relative } from "node:path";
import { describe, expect, it } from "bun:test";

/**
 * Next 静态站链接契约：扫描 `src` 内 TSX 的静态 `href` / `src`，
 * 断言指向真实 App Router 路由或 `public/` 资源。
 */

const srcDir = join(import.meta.dir);
const webRoot = join(srcDir, "..");
const appDir = join(srcDir, "app");
const publicDir = join(webRoot, "public");

function walk(dir: string): string[] {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

function collectRoutes(): { exact: Set<string>; dynamic: string[] } {
  const exact = new Set<string>();
  const dynamic: string[] = [];
  for (const file of walk(appDir)) {
    if (!file.endsWith("page.tsx")) continue;
    let route = relative(appDir, file).replace(/\\/g, "/").replace(/\/?page\.tsx$/, "");
    const isDynamic = route.includes("[");
    route = route.replace(/\/index$/, "").replace(/^index$/, "");
    const normalized = route === "" ? "/" : `/${route}`;
    if (isDynamic) dynamic.push(normalized);
    else exact.add(normalized);
  }
  return { exact, dynamic };
}

const { exact: routes, dynamic: dynamicRoutes } = collectRoutes();

function collectPublicAssets(): Set<string> {
  const assets = new Set<string>();
  if (!existsSync(publicDir)) return assets;
  for (const file of walk(publicDir)) {
    assets.add("/" + relative(publicDir, file).replace(/\\/g, "/"));
  }
  return assets;
}

const publicAssets = collectPublicAssets();

function matchesDynamic(pathname: string): boolean {
  for (const route of dynamicRoutes) {
    const parts = route.split("/");
    const target = pathname.split("/");
    if (parts.length !== target.length) continue;
    if (parts.every((seg, i) => (seg.startsWith("[") ? target[i] !== "" : seg === target[i]))) return true;
  }
  return false;
}

function resolve(pathname: string): boolean {
  if (pathname === "/") return routes.has("/");
  const clean = pathname.replace(/\/$/, "");
  if (routes.has(clean) || routes.has(pathname)) return true;
  if (matchesDynamic(clean)) return true;
  if (publicAssets.has(pathname) || publicAssets.has(clean)) return true;
  return false;
}

const sourceFiles = walk(srcDir).filter(
  (f) => extname(f) === ".tsx" && !f.endsWith(".test.tsx") && !f.includes("/components/ui/"),
);

describe("页面级链接契约（无站内死链）", () => {
  it("每个静态 href/src 都指向存在的路由或 public 资源", () => {
    const issues: { file: string; line: number; attr: string; value: string }[] = [];

    for (const file of sourceFiles) {
      const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        if (/\b(href|src)=\{/.test(line)) return;
        for (const m of line.matchAll(/\b(href|src)=["']([^"']*)["']/g)) {
          const value = m[2].trim();
          if (!value || value.includes("${") || value.startsWith("#")) continue;
          if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) continue;
          if (!value.startsWith("/")) {
            issues.push({
              file: relative(webRoot, file).replace(/\\/g, "/"),
              line: idx + 1,
              attr: m[1],
              value,
            });
            continue;
          }
          const pathname = value.split(/[?#]/)[0];
          if (resolve(pathname)) continue;
          issues.push({
            file: relative(webRoot, file).replace(/\\/g, "/"),
            line: idx + 1,
            attr: m[1],
            value,
          });
        }
      });
    }

    expect(
      issues,
      `站内死链：\n${issues.map((i) => `${i.file}:${i.line}  ${i.attr}="${i.value}"`).join("\n")}`,
    ).toEqual([]);
  });

  it("getElementById / byId 的目标在 TSX 模板中存在", () => {
    const markupFiles = walk(srcDir).filter(
      (f) => (f.endsWith(".tsx") || f.endsWith(".ts")) && !f.endsWith(".test.ts") && !f.endsWith(".test.tsx"),
    );

    const allIds = new Set<string>();
    const allIdPrefixes = new Set<string>();
    for (const file of markupFiles) {
      const raw = readFileSync(file, "utf8");
      for (const m of raw.matchAll(/\bid="([^"]+)"/g)) allIds.add(m[1]!);
      for (const m of raw.matchAll(/\bid=\{`([^`$]*)\$/g)) {
        if (m[1]) allIdPrefixes.add(m[1]);
      }
      for (const m of raw.matchAll(/\bid=\{\s*"([^"$]+)"\s*\+/g)) allIdPrefixes.add(m[1]!);
    }

    const isReachable = (id: string): boolean => {
      if (allIds.has(id)) return true;
      for (const prefix of allIdPrefixes) if (prefix && id.startsWith(prefix)) return true;
      for (const existing of allIds) if (existing.startsWith(id)) return true;
      return false;
    };

    const offenders: string[] = [];
    const ID_PATTERNS = [
      /(?:getElementById|byId)(?:<[^>]*>)?\(\s*(["`])([^"`]*)\1/g,
      /\$\(\s*(["`])([^"`]*)\1/g,
    ];
    const scriptFiles = walk(join(srcDir, "hooks"))
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));

    const checkIdRef = (js: string, relFile: string, pattern: RegExp) => {
      for (const m of js.matchAll(pattern)) {
        const quote = m[1];
        const candidate = quote === "`" ? m[2]!.split("${")[0]! : m[2]!;
        if (!candidate || candidate.includes("${")) continue;
        if (isReachable(candidate)) continue;
        const line = js.slice(0, m.index!).split("\n").length;
        const tail = js.slice(m.index!).split("\n")[0]!;
        if (/\?\./.test(tail)) continue;
        offenders.push(`${relFile}:${line}  #${candidate}（全仓库 TSX 中无此 id）`);
      }
    };

    for (const file of scriptFiles) {
      const js = readFileSync(file, "utf8");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      for (const pattern of ID_PATTERNS) checkIdRef(js, relFile, pattern);
    }

    expect(
      offenders,
      `脚本引用了不存在的 DOM id：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });
});
