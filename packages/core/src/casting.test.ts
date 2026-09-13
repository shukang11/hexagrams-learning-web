import { describe, expect, test } from "bun:test";
import { castManual, castRandom, castByNumbers, castByTime } from "./casting";

describe("castManual", () => {
  test("throws when lines length is not 6", () => {
    expect(() => castManual([6, 7, 8] as never)).toThrow("六爻必须恰好 6 条");
  });

  test("detects changing lines correctly", () => {
    const result = castManual([6, 7, 8, 9, 7, 8]);
    expect(result.changingLines).toEqual([1, 4]);
  });
});

describe("castByNumbers（数字起卦）", () => {
  test("38/15 → 上坎(6) 下艮(7) = 蹇(39)，五爻动 → 变谦(15)", () => {
    const result = castByNumbers(38, 15);
    expect(result.primaryHexagramId).toBe(39);
    expect(result.lines).toEqual([8, 8, 7, 8, 9, 8]);
    expect(result.changingLines).toEqual([5]);
    expect(result.changedHexagramId).toBe(15);
    expect(result.source).toBe("number");
  });

  test("余 0 处理：8/16 → 上下皆坤 → 坤(2)，动爻=6", () => {
    const result = castByNumbers(8, 16);
    expect(result.primaryHexagramId).toBe(2);
    expect(result.lines).toEqual([8, 8, 8, 8, 8, 6]);
    expect(result.changingLines).toEqual([6]);
  });

  test("两数和大余 6：动爻 = (n1+n2) % 6，余 0 → 6", () => {
    const r1 = castByNumbers(1, 1); // 总和 2 → 动爻 2
    expect(r1.changingLines).toEqual([2]);
    const r6 = castByNumbers(3, 3); // 总和 6 → 动爻 6
    expect(r6.changingLines).toEqual([6]);
  });

  test("拒绝非正整数", () => {
    expect(() => castByNumbers(0, 1)).toThrow("正整数");
    expect(() => castByNumbers(1.5, 2)).toThrow("正整数");
  });
});

describe("castByTime（时间起卦）", () => {
  test("2026-09-13 亥时 → 上兑下坎 = 困(47)，上爻动 → 变讼(6)", async () => {
    const d = new Date(2026, 8, 13, 21, 30, 0);
    const result = await castByTime(d);
    expect(result.primaryHexagramId).toBe(47); // 困
    expect(result.lines).toEqual([8, 7, 8, 7, 7, 6]);
    expect(result.changingLines).toEqual([6]);
    expect(result.changedHexagramId).toBe(6); // 讼
    expect(result.source).toBe("time");
  });

  test("无参时使用当前时间（确定性：固定 Date 输入）", async () => {
    const before = await castByTime(new Date(2000, 0, 1, 0, 0, 0));
    const again = await castByTime(new Date(2000, 0, 1, 0, 0, 0));
    expect(before).toEqual(again);
  });
});

describe("castRandom", () => {
  test("uses 3-coin mapping and returns stable shape", () => {
    const fixed = [0.1, 0.1, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9];
    let idx = 0;
    const randomFn = () => fixed[idx++ % fixed.length]!;
    const result = castRandom(randomFn);
    expect(result.lines).toHaveLength(6);
    expect(result.primaryHexagramId).toBeGreaterThanOrEqual(1);
    expect(result.primaryHexagramId).toBeLessThanOrEqual(64);
  });
});
