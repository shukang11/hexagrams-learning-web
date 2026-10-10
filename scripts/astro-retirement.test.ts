import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const webRoot = join(root, "apps", "web");

describe("Astro 应用退场（仓库卫生）", () => {
  it("apps/web 为 Next 生产站，不含 Astro 配置或依赖", () => {
    expect(existsSync(webRoot)).toBe(true);
    expect(existsSync(join(webRoot, "astro.config.mjs"))).toBe(false);
    const pkg = JSON.parse(readFileSync(join(webRoot, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps.next).toBeTruthy();
    expect(deps.astro).toBeUndefined();
    expect(deps["@astrojs/mdx"]).toBeUndefined();
  });

  it("不再存在从 Astro 同步到 React 的生成脚本", () => {
    for (const f of ["emit-start-page-tsx.ts", "extract-gua-view-css.ts", "extract-astro-inner.ts"]) {
      expect(existsSync(join(import.meta.dir, f)), f).toBe(false);
    }
  });
});
