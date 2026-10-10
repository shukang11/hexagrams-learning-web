import { describe, expect, it } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const scriptsRoot = join(import.meta.dir, "..", "apps", "web", "src", "scripts");
describe("已 React 化的页不再保留独立 DOM 脚本目录", () => {
  it("src/scripts 目录已清空（逻辑均在 hooks/）", () => {
    if (!existsSync(scriptsRoot)) return;
    const entries = readdirSync(scriptsRoot, { withFileTypes: true }).filter((e) => e.isFile() || e.isDirectory());
    expect(entries.map((e) => e.name)).toEqual([]);
  });

  it("首页不再使用 scripts/home", () => {
    expect(existsSync(join(scriptsRoot, "home", "index.ts"))).toBe(false);
  });

  it("结果页逻辑已迁至 hooks/use-result-page.ts", () => {
    expect(existsSync(join(scriptsRoot, "result", "index.ts"))).toBe(false);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "use-result-page.ts"))).toBe(true);
  });

  it("起卦台四模式为 React 面板；hooks/start 仅 cast-mode", () => {
    expect(existsSync(join(scriptsRoot, "start", "index.ts"))).toBe(false);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "use-start-page.ts"))).toBe(true);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "start", "cast-mode.ts"))).toBe(true);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "start", "manual-cast.ts"))).toBe(false);
    expect(existsSync(join(scriptsRoot, "..", "components", "start", "coin-cast-panel.tsx"))).toBe(true);
  });

  it("卦索引已无 initGuaIndexPage DOM 控制器；卦详已无 gua-detail-client", () => {
    expect(existsSync(join(scriptsRoot, "gua-index", "index.ts"))).toBe(false);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "gua-index", "index.ts"))).toBe(false);
    expect(existsSync(join(scriptsRoot, "..", "lib", "gua-index-filters.ts"))).toBe(true);
    expect(existsSync(join(scriptsRoot, "..", "hooks", "gua-detail-client.ts"))).toBe(false);
  });
});
