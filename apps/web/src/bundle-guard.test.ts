import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

const OUT = join(import.meta.dir, "..", "out");
const DETAIL_ONLY_FIELDS = ["divinationNote", "misconceptions", "essence", "symbolism", "examples"];

describe("Next 构建产物守护（需先 bun run --cwd apps/web build）", () => {
  const built = existsSync(join(OUT, "result", "index.html"));

  it("result 页 HTML 不含裸 @hlw 导入", () => {
    if (!built) return;
    const html = readFileSync(join(OUT, "result", "index.html"), "utf8");
    expect(html).not.toMatch(/from\s+["']@hlw\//);
  });

  it("客户端 JS chunk 不含 detail 独有字段", () => {
    if (!built) return;
    const chunksRoot = join(OUT, "_next", "static", "chunks");
    if (!existsSync(chunksRoot)) return;
    const files = readdirSync(chunksRoot).filter((f) => f.endsWith(".js"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const code = readFileSync(join(chunksRoot, f), "utf8");
      for (const key of DETAIL_ONLY_FIELDS) {
        expect(code, `${f} 不应包含 "${key}"`).not.toContain(`"${key}"`);
      }
    }
  });

  it("out 存在 64 个按需单卦 json", () => {
    if (!built) return;
    for (let id = 1; id <= 64; id++) {
      expect(existsSync(join(OUT, "data", "hexagrams", `${id}.json`)), `缺 ${id}.json`).toBe(true);
    }
  });
});
