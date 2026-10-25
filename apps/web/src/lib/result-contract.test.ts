import { describe, expect, it } from "bun:test";
import { decodeShare, sharePayloadToCastingResult, linesToHexagramId, idToBaseLines, changedLineValue } from "@hlw/core";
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
    const flipped = result.lines.map(changedLineValue);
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

  it("页面脚本不存在 alert / 内联 handler / 原型死链，且本地留档状态符合契约", () => {
    const pageSrc = readFileSync(join(import.meta.dir, "..", "components", "result", "result-page.tsx"), "utf8");
    const scriptSrc = readFileSync(join(import.meta.dir, "..", "hooks", "use-result-page.ts"), "utf8");
    expect(pageSrc).not.toMatch(/initResultPage/);
    expect(pageSrc).toMatch(/useResultPage/);
    expect(pageSrc).toMatch(/CompareYaoList/);
    expect(scriptSrc).not.toMatch(/getElementById/);

    // 结果页控制器在 hooks/use-result-page.ts（自 scripts/result 迁入）。
    // 扫描页面模板与 hook 模块（alert / saveHistory 契约的真实所在）。
    // 2026-09-27（第二批）：showToast 已上移到 lib/toast.ts，本条断言必须一并扫它。
    // 否则「把 alert 写进 showToast」这个原本被拦下的注入点，会因为搬家而脱离扫描面
    // ——正是本仓库反复记过的「真空绿灯」。
    const toastSrc = readFileSync(join(import.meta.dir, "toast.ts"), "utf8");
    // 抠掉注释与文档头部再判，避免说明文字误报。
    // 注意：行注释（//）**故意不在此处剥除** —— saveHistory 契约正依赖「行注释中的代码仍保留」
    // 来区分「暂停态」与「启用态」，见下方。
    const strip = (s: string) => s.replace(/^---[\s\S]*?---/m, "").replace(/\/[\*][\s\S]*?\*\//g, "");
    const pageCode = strip(pageSrc);
    const scriptCode = strip(scriptSrc);
    const toastCode = strip(toastSrc);

    // alert / 内联 handler：三处都不得出现
    expect(pageCode).not.toContain("alert(");
    expect(scriptCode).not.toContain("alert(");
    expect(toastCode).not.toContain("alert(");
    expect(pageCode).not.toMatch(/\son(?:click|change)=/);
    expect(scriptCode).not.toMatch(/\son(?:click|change)=/);
    expect(toastCode).not.toMatch(/\son(?:click|change)=/);
    // 原型死链只可能出现在模板 markup 上
    expect(pageCode).not.toMatch(/href="[^"]*\.html"/);

    // ---- 本地留档契约 ----
    // 历史上这里只能接受“传 CastingResult 而非对象字面量”一种形态：
    //   expect(code).toMatch(/saveHistory\(result\)/);
    // 但 /history 屏蔽后留档已暂停（见 .agents/notes/implemented/2026-09-27-history-page-shelved.md），
    // 而**行注释中的代码仍会被上面的改写保留**——若继续用 toMatch，
    // 上面那条断言会因匹配到注释里的 `saveHistory(result)` 而假绿，变成陈货。
    // 故改为断言「两种合法状态互斥且必然居其一」：
    //   ⏸️ 暂停态：调用被行注释封存，且必须带暂停标记（防静默恢复）
    //   ✅ 启用态：调用真实生效，且必须是 CastingResult 形态
    const code = scriptCode;
    const paused = code.includes("本地留档：⏸️ 暂停中");
    // 剥掉行注释后再看调用是否真的生效
    const codeNoLineComments = code.replace(/^\s*\/\/.*$/gm, "");
    const liveCalls = [...codeNoLineComments.matchAll(/saveHistory\(([^)]*)/g)].map((m) => m[1].trim());

    if (paused) {
      expect(liveCalls, "留档标记为暂停，但代码中存在生效的 saveHistory 调用——二者必须一致").toEqual([]);
    } else {
      expect(liveCalls, "留档未暂停时必须恰好有一处生效的 saveHistory 调用").toHaveLength(1);
      expect(liveCalls[0], "saveHistory 必须传 CastingResult，而非对象字面量").toBe("result");
    }
    expect(code).not.toMatch(/saveHistory\(\{/);
  });

  it("use-result-page 不调用 saveHistory", () => {
    const scriptSrc = readFileSync(join(import.meta.dir, "..", "hooks", "use-result-page.ts"), "utf8");
    const codeNoLineComments = scriptSrc.replace(/^\s*\/\/.*$/gm, "");
    expect(codeNoLineComments).not.toMatch(/saveHistory\(/);
  });
});
