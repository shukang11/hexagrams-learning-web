import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { matrixAxisFocused, pairMatchesWenwangFilter, palaceBlockVisible } from "./gua-index-filters";

const webRoot = join(import.meta.dir, "..");
const pagePath = join(webRoot, "app", "gua", "page.tsx");
const clientPath = join(webRoot, "components", "gua", "gua-index-client.tsx");

describe("/gua 页交互契约（Next）", () => {
  it("页面使用 GuaIndexClient 并构建静态数据", () => {
    const src = readFileSync(pagePath, "utf8");
    expect(src).toMatch(/GuaIndexClient/);
    expect(src).toMatch(/buildGuaIndexModel/);
  });

  it("客户端壳含关键 DOM 标记与 data 属性（样式/契约）", () => {
    const html = readFileSync(clientPath, "utf8");
    const required = ["lens-tab-btn", "data-wenwang-filter", "search-empty-state", "gua-search-input"];
    const missing = required.filter((s) => !html.includes(s));
    expect(missing).toEqual([]);
  });

  it("GuaIndexClient 视图 Tab、搜索与二级筛选均为 React 受控", () => {
    const client = readFileSync(clientPath, "utf8");
    expect(client).not.toMatch(/scripts\/gua-index/);
    expect(client).not.toMatch(/useGuaIndexPage/);
    expect(client).not.toMatch(/initGuaIndexPage/);
    expect(client).toMatch(/setLens/);
    expect(client).toMatch(/searchQuery/);
    expect(client).toMatch(/setWenwangFilter/);
    expect(client).toMatch(/setSongFocus/);
    expect(client).not.toMatch(/dataset\.guaIndexBound/);
  });

  it("卦象宿主容器在视图组件中均有宽度契约（防 flex 列内爻画 0 宽）", () => {
    const hosts = [
      join(webRoot, "components", "gua", "matrix-coord-view.tsx"),
      join(webRoot, "components", "gua", "palace-ladder-view.tsx"),
      join(webRoot, "components", "gua", "gua-index-client.tsx"),
    ];
    const patterns: Record<string, RegExp> = {
      "matrix-coord-view.tsx": /cell-fig-wrap/,
      "palace-ladder-view.tsx": /step-figure-center/,
      "gua-index-client.tsx": /flat-card-figure/,
    };
    for (const file of hosts) {
      const name = file.split(/[/\\]/).pop()!;
      const src = readFileSync(file, "utf8");
      expect(src).toMatch(patterns[name]!);
      expect(src).toMatch(/HexagramFigure/);
    }
  });

  it("透镜筛选纯函数与历史 DOM 行为一致", () => {
    expect(pairMatchesWenwangFilter(15, 1, 2, "upper")).toBe(true);
    expect(pairMatchesWenwangFilter(16, 1, 2, "lower")).toBe(true);
    expect(palaceBlockVisible(2, 1)).toBe(false);
    expect(matrixAxisFocused("乾", "坤", "坤")).toBe(true);
  });
});
