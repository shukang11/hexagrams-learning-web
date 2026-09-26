import { describe, expect, it } from "bun:test";
import { castManual, linesToHexagramId, changingLinesFromValues } from "@hlw/core";
import { buildResultHref, getQuestionFromSearch, parseShareFromLocation, startHrefForSource } from "./url";

// 回归守护：2026-09-13 修复「buildResultHref 收到 {lines, question} 被 Rollup 树摇剪成 {}，
// 导致 /start → /result 主链路崩溃」的 P0。
// 约定：buildResultHref 只接受 SharePayload（h/m/src），多余字段会被构建器剪掉；
// 问事走 URL q 参数，不入复现负载。

describe("buildResultHref（分享链路）", () => {
  it("正确序列化 h/m/src/v（与 castManual 结果一致）", () => {
    const lines = [7, 8, 9, 6, 7, 8] as const;
    const result = castManual([...lines]);

    const href = buildResultHref({
      h: result.primaryHexagramId,
      m: result.changingLines,
      src: result.source
    });

    expect(href).toMatch(/^\/result\?h=\d+&m=[\d,]*(&|\?|$)/);
    expect(href).toContain("src=manual");

    // 往返：链接 → payload → 可还原同一卦象
    const search = href.slice("/result".length);
    const payload = parseShareFromLocation(search);
    expect(payload).not.toBeNull();
    expect(payload!.h).toBe(result.primaryHexagramId);
    expect(payload!.m).toEqual(result.changingLines);
    expect(payload!.src).toBe("manual");

    // 卦象级还原回归（对齐 packages/core 的 share 契约）
    const rawLines = [7, 8, 9, 6, 7, 8];
    expect(linesToHexagramId(rawLines)).toBe(result.primaryHexagramId);
    expect(changingLinesFromValues(rawLines)).toEqual(result.changingLines);
  });

  it("携带问事 q 参数；无问事时不追加", () => {
    const payload = { h: 1, m: [] as number[], src: "manual" as const };
    const withQ = buildResultHref(payload, " 今年换工作顺利吗？ ");
    expect(withQ).toContain("&q=");
    expect(withQ).toContain(encodeURIComponent("今年换工作顺利吗？"));

    const withoutQ = buildResultHref(payload);
    expect(withoutQ).not.toContain("&q=");
  });

  it("getQuestionFromSearch 读取并 trim；无 q 时返回 undefined", () => {
    expect(getQuestionFromSearch("?h=1&m=&src=manual&q=%E6%B5%8B%E8%AF%95")).toBe("测试");
    expect(getQuestionFromSearch("?h=1&m=&src=manual")).toBeUndefined();
    expect(getQuestionFromSearch("")).toBeUndefined();
  });
});

// 「重新起卦」保留原模式：结果页把 src 回填成 /start?mode=... 深链。
// 契约：映射值域必须落在 start.astro 的 ALL_MODES 内（那边 modeFromUrl 对非法值回落 coin），
//       且 random（领域词汇）对应 coin（UI 词汇），不得回落到裸 /start 丢掉模式。
describe("startHrefForSource（重新起卦回填模式）", () => {
  const ALL_START_MODES = ["coin", "manual", "number", "time"];

  it("每种来源都映射到合法的 /start?mode=...（无裸 /start）", () => {
    for (const source of ["random", "manual", "number", "time"] as const) {
      const href = startHrefForSource(source);
      expect(href).toMatch(/^\/start\?mode=[a-z]+$/);
      const mode = new URLSearchParams(href.slice("/start".length)).get("mode");
      expect(ALL_START_MODES).toContain(mode!);
    }
  });

  it("random → coin（与 /start 的铜钱模式词汇对齐）", () => {
    expect(startHrefForSource("random")).toBe("/start?mode=coin");
  });

  it("manual / number / time 原样保留", () => {
    expect(startHrefForSource("manual")).toBe("/start?mode=manual");
    expect(startHrefForSource("number")).toBe("/start?mode=number");
    expect(startHrefForSource("time")).toBe("/start?mode=time");
  });
});