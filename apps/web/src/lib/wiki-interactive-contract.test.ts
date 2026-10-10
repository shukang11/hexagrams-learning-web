import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const sandboxSrc = readFileSync(
  join(import.meta.dir, "..", "components", "wiki", "interactive", "yao-sandbox-view.tsx"),
  "utf8",
);

describe("Wiki 六爻沙盒（YaoSandboxView）", () => {
  it("输出与 wiki-interactive.css 对齐的 DOM 契约，并用 HexagramFigure 作右侧主卦画", () => {
    const required = [
      "line-visual",
      "bar-yang",
      "bar-yin",
      "is-changed",
      "result-top",
      "status-indicator",
      "result-card",
      "view-detail-link",
      "HexagramFigure",
      "ladder-items",
      "action-tip",
    ];
    const missing = required.filter((s) => !sandboxSrc.includes(s));
    expect(missing).toEqual([]);
    expect(sandboxSrc).toContain("sandbox-result-figure");
    expect(sandboxSrc).not.toMatch(/hexagram-figure-slot/);
  });
});
