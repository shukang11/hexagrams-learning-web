import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * 根 `bun test` 扫描 Next 生产应用 `apps/web` 与共享包，不跑已删除的 Astro 树。
 */
describe("monorepo 测试范围（Next-only 门禁）", () => {
  const rootPkg = JSON.parse(readFileSync(join(import.meta.dir, "..", "package.json"), "utf8")) as {
    scripts: { test: string };
    workspaces: string[];
  };

  it("根 package.json test 脚本包含 apps/web", () => {
    const cmd = rootPkg.scripts.test;
    expect(cmd).not.toBe("bun test");
    expect(cmd).toMatch(/apps\/web\b/);
    expect(cmd).not.toMatch(/web-react/);
  });

  it("workspaces 纳入 apps/web（Next 生产应用）", () => {
    const ws = rootPkg.workspaces.join(" ");
    expect(ws).toMatch(/apps\/web\b/);
    expect(ws).not.toMatch(/web-react/);
    expect(ws).toMatch(/packages\/\*/);
  });
});
