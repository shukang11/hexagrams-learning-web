import { describe, expect, test } from "bun:test";
import { castManual } from "./casting";
import { decodeShare, encodeShare, sharePayloadToCastingResult } from "./share";
import type { CastingResult } from "./types";

describe("share encoding", () => {
  test("roundtrips payload（含版本位 v）", () => {
    const encoded = encodeShare({ h: 1, m: [2, 5], src: "random" });
    expect(encoded).toBe("?h=1&m=2,5&src=random&v=1");
    const decoded = decodeShare(new URLSearchParams(encoded));
    expect(decoded).toEqual({ h: 1, m: [2, 5], src: "random", v: 1 });
  });

  test("缺省版本按 v1 解读（兼容历史链接）", () => {
    const decoded = decodeShare(new URLSearchParams("h=1&m=2,5&src=random"));
    expect(decoded?.v).toBe(1);
  });

  test("未知/非法版本拒绝，防还原错误", () => {
    expect(decodeShare(new URLSearchParams("h=1&m=2,5&src=random&v=2"))).toBeNull();
    expect(decodeShare(new URLSearchParams("h=1&m=2,5&src=random&v=abc"))).toBeNull();
    expect(decodeShare(new URLSearchParams("h=1&m=2,5&src=random&v=0"))).toBeNull();
  });

  test("encode 拒绝未知版本", () => {
    expect(() => encodeShare({ h: 1, m: [1], src: "random", v: 2 } as never)).toThrow("暂不支持复现协议版本");
  });

  test("rejects malformed params", () => {
    const bad = decodeShare(new URLSearchParams("h=0&m=1,7&src=oops"));
    expect(bad).toBeNull();
  });
});

describe("share 卦象级还原（复现回归）", () => {
  function roundtrip(result: CastingResult): CastingResult {
    const encoded = encodeShare({
      h: result.primaryHexagramId,
      m: result.changingLines,
      src: result.source
    });
    const payload = decodeShare(new URLSearchParams(encoded));
    expect(payload).not.toBeNull();
    return sharePayloadToCastingResult(payload!);
  }

  test("带动爻：本卦/动爻/变卦/爻值全还原一致", () => {
    const original = castManual([6, 7, 8, 9, 7, 8]);
    const restored = roundtrip(original);
    expect(restored.primaryHexagramId).toBe(original.primaryHexagramId);
    expect(restored.changingLines).toEqual(original.changingLines);
    expect(restored.changedHexagramId).toBe(original.changedHexagramId);
    expect(restored.lines).toEqual(original.lines);
    expect(restored.source).toBe(original.source);
  });

  test("无动爻：还原为空动爻且变卦等于本卦", () => {
    const original = castManual([7, 7, 7, 7, 7, 7]);
    const restored = roundtrip(original);
    expect(restored.changingLines).toEqual([]);
    expect(restored.changedHexagramId).toBe(original.changedHexagramId);
    expect(restored.changedHexagramId).toBe(original.primaryHexagramId);
    expect(restored.lines).toEqual(original.lines);
  });

  test("全部六爻皆动：动爻集合完整还原", () => {
    const original = castManual([6, 9, 6, 9, 6, 9]);
    const restored = roundtrip(original);
    expect(restored.changingLines).toEqual([1, 2, 3, 4, 5, 6]);
    expect(restored.changedHexagramId).toBe(original.changedHexagramId);
    expect(restored.lines).toEqual(original.lines);
  });

  test("同一动爻场景不同来源：source 透传", () => {
    const a = castManual([6, 9, 6, 9, 6, 9]);
    const encodedManual = encodeShare({ h: a.primaryHexagramId, m: a.changingLines, src: "manual" });
    const restored = sharePayloadToCastingResult(decodeShare(new URLSearchParams(encodedManual))!);
    expect(restored.source).toBe("manual");
  });
});