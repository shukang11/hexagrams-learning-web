import { describe, expect, it } from "bun:test";
import { decodeShare, sharePayloadToCastingResult, linesToHexagramId, idToBaseLines } from "@hlw/core";
import { extractDaxiang } from "./hexagram-detail";
import { makeHistorySignature } from "./storage";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * `/result` 页数据契约 —— 守护「重建后的结果页确实随所起之卦变化」。
 *
 * 背景：重建前该页模板与 `<script>` 对不上（硬编码火风鼎/天风姤，`getElementById` 目标缺失），
 * 六爻排盘与卦辞永不更新，而 `bun test` 与构建全绿。
 * 详见 .agents/notes/proposed/2026-09-25-web-style-contract-gap.md。
 *
 * 这里用**真实起卦参数**重算一遍页面脚本赖以渲染的每一步，任何一步退化成硬编码都会失败。
 */
describe("/result 数据契约", () => {
  it("六爻与本变卦 id 全部由所起之卦决定（非硬编码）", () => {
    const payload = decodeShare(new URLSearchParams("h=50&m=5&src=random&v=1"));
    expect(payload).not.toBeNull();
    const result = sharePayloadToCastingResult(payload!);

    // 本卦：六爻回算必须等于分享链接里的 h
    expect(linesToHexagramId(result.lines)).toBe(50);
    expect(result.primaryHexagramId).toBe(50);
    expect(result.changingLines).toEqual([5]);

    // 变卦：动爻翻转后必须等于核心算出的 changedHexagramId
    const flipped = result.lines.map((v) => (v === 6 ? 7 : v === 9 ? 8 : v));
    const flippedId = linesToHexagramId(flipped as never);
    expect(flippedId).toBe(result.changedHexagramId);
    // 并与数据包里的静卦爻值逐位一致（页面用它渲染变卦排盘）
    expect(flipped).toEqual(idToBaseLines(result.changedHexagramId));
  });

  it("换一个起卦参数会得到不同的卦与不同的爻（防退化为写死）", () => {
    const a = sharePayloadToCastingResult(decodeShare(new URLSearchParams("h=50&m=5&src=random&v=1"))!);
    const b = sharePayloadToCastingResult(decodeShare(new URLSearchParams("h=1&m=1&src=random&v=1"))!);

    expect(a.lines).not.toEqual(b.lines);
    expect(a.primaryHexagramId).not.toBe(b.primaryHexagramId);
    expect(makeHistorySignature(a)).not.toBe(makeHistorySignature(b));
  });

  it("静卦（无动爻）时 changedHexagramId 等于本卦，页面按静卦分支渲染", () => {
    const result = sharePayloadToCastingResult(decodeShare(new URLSearchParams("h=1&m=&src=manual&v=1"))!);
    expect(result.changingLines).toEqual([]);
    expect(result.changedHexagramId).toBe(result.primaryHexagramId);
  });

  it("extractDaxiang 从带 Markdown 的 xiang 中取出纯大象文本", () => {
    const raw = [
      "**大象**：木上有火，鼎；君子以正位凝命。",
      "",
      "**小象**：",
      "- 初六：鼎颠趾，未悖也；利出否，以从贵也。",
    ].join("\n");
    expect(extractDaxiang(raw)).toBe("木上有火，鼎；君子以正位凝命。");
    // 不得残留 Markdown 标记（否则会原样显示给用户）
    expect(extractDaxiang(raw)).not.toContain("**");
    expect(extractDaxiang(undefined)).toBe("");
    expect(extractDaxiang("")).toBe("");
  });

  it("页面脚本不存在 alert / 内联 handler / 原型死链，且 saveHistory 传 CastingResult", () => {
    const src = readFileSync(join(import.meta.dir, "..", "pages", "result.astro"), "utf8");
    // 抠掉注释与文档头部再判，避免说明文字误报
    const code = src.replace(/^---[\s\S]*?---/m, "").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toContain("alert(");
    expect(code).not.toMatch(/\son(?:click|change)=/);
    expect(code).not.toMatch(/href="[^"]*\.html"/);
    // saveHistory 契约：必须是 CastingResult，而不是历史上那个不存在的对象字面量
    expect(code).toMatch(/saveHistory\(result\)/);
    expect(code).not.toMatch(/saveHistory\(\{/);
  });
});
