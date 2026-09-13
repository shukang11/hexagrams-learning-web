import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";

// 构建产物守护测试：防止「detail 全量进浏览器 bundle」契约违例无声回潮。
// 需先执行 bun run build（dist 存在）；未构建时跳过。
// 契约见 docs/topics/knowledge-model/data-pipeline.md。

const DIST = join(import.meta.dir, "..", "..", "dist");
const DETAIL_ONLY_FIELDS = ["divinationNote", "misconceptions", "essence", "symbolism", "examples"];

describe("构建产物守护（需先 bun run build）", () => {
  const built = existsSync(join(DIST, "result", "index.html"));

  it("result 页 HTML 不含裸 @hlw 导入（未打包的遗留）", () => {
    if (!built) return;
    const html = readFileSync(join(DIST, "result", "index.html"), "utf8");
    expect(html).not.toMatch(/from\s+["']@hlw\//);
  });

  it("客户端 JS chunk 不含 detail 独有字段", () => {
    if (!built) return;
    const jsDir = join(DIST, "_astro");
    if (!existsSync(jsDir)) return;
    const files = readdirSync(jsDir).filter((f) => f.endsWith(".js"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const code = readFileSync(join(jsDir, f), "utf8");
      for (const key of DETAIL_ONLY_FIELDS) {
        expect(code, `${f} 不应包含 "${key}"`).not.toContain(`"${key}"`);
      }
    }
  });

  it("dist 存在 64 个按需单卦 json（/data/hexagrams/{id}.json）", () => {
    if (!built) return;
    for (let id = 1; id <= 64; id++) {
      expect(existsSync(join(DIST, "data", "hexagrams", `${id}.json`)), `缺 ${id}.json`).toBe(true);
    }
  });

  it("start 页客户端 JS 中 buildResultHref 调用携带 {h,m,src}（防树摇剪参 → 空对象崩溃）", () => {
    if (!built) return;
    const jsDir = join(DIST, "_astro");
    if (!existsSync(jsDir)) return;
    const f = readdirSync(jsDir).find((x) => x.startsWith("start.astro_astro_type_script"));
    if (!f) return;
    const code = readFileSync(join(jsDir, f), "utf8");
    // src 属性必须出现（encodeShare 用它路由）；h/m/src 是复现负载三要素
    expect(code).toContain("src:");
    // 禁止空对象调用 buildResultHref 的形态：{}/ 后紧跟 )
    expect(code).not.toMatch(/\(\{\}\)/);
  });
});