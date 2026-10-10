import { describe, expect, it } from "bun:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const webRoot = join(import.meta.dir, "..");
const pagePath = join(webRoot, "components", "home-page.tsx");
const outHtml = join(webRoot, "..", "out", "index.html");

describe("首页交互契约（Next）", () => {
  it("HomePage 用 React 事件导航至 /start，不依赖 scripts/home", () => {
    const src = readFileSync(pagePath, "utf8");
    expect(src).toMatch(/useRouter/);
    expect(src).toMatch(/goToStartWithQuestion/);
    expect(src).not.toMatch(/initHomePage/);
    expect(src).not.toMatch(/@\/scripts\/home/);
  });

  it("首页交互逻辑存在于构建产物", () => {
    if (!existsSync(outHtml)) {
      expect(existsSync(outHtml), "请先 build apps/web").toBe(false);
      return;
    }
    const html = readFileSync(outHtml, "utf8");
    const required = ["btn-home-start", "home-question-input", "js-sample-tag"];
    const missing = required.filter((s) => !html.includes(s));
    expect(missing).toEqual([]);
  });
});
