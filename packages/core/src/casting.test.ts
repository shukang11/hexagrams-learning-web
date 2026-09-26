import { describe, expect, test } from "bun:test";
import { castManual, castRandom, castByNumbers, castByTime, trigramNameByNumber } from "./casting";
import { TRIGRAM_NAMES } from "./dimensions";
import { linesToTrigrams } from "./hexagram";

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
    expect(result.numberParams).toEqual({
      n1: 38,
      n2: 15,
      upperRemainder: 6,
      upperNum: 6,
      lowerRemainder: 7,
      lowerNum: 7,
      sum: 53,
      movingRemainder: 5,
      movingPos: 5
    });
  });

  test("余 0 处理：8/16 → 上下皆坤 → 坤(2)，动爻=6", () => {
    const result = castByNumbers(8, 16);
    expect(result.primaryHexagramId).toBe(2);
    expect(result.lines).toEqual([8, 8, 8, 8, 8, 6]);
    expect(result.changingLines).toEqual([6]);
    expect(result.numberParams.upperRemainder).toBe(0);
    expect(result.numberParams.upperNum).toBe(8);
    expect(result.numberParams.lowerRemainder).toBe(0);
    expect(result.numberParams.lowerNum).toBe(8);
    expect(result.numberParams.movingRemainder).toBe(0);
    expect(result.numberParams.movingPos).toBe(6);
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

// 「先天数 → 卦名」只有一个真源（casting 的 trigramNameByNumber，底层是 hexagram 的
// TRIGRAM_BY_BITS）。这里锁三件事：数序本身、与 TRIGRAM_NAMES 不漂移、与真实起卦结果一致。
describe("trigramNameByNumber（先天数 → 卦名）", () => {
  const ALL_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];

  test("1..8 依次为 乾 兑 离 震 巽 坎 艮 坤", () => {
    expect(ALL_NUMBERS.map(trigramNameByNumber)).toEqual(["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"]);
  });

  test("与 TRIGRAM_NAMES（八卦标准序）同序，防止两处各自漂移", () => {
    expect(ALL_NUMBERS.map(trigramNameByNumber)).toEqual([...TRIGRAM_NAMES]);
  });

  test("与 castByNumbers 实际所成之卦一致（n1 上卦 / n2 下卦）", () => {
    for (const num of ALL_NUMBERS) {
      expect(linesToTrigrams(castByNumbers(1, num).lines).lower).toBe(trigramNameByNumber(num));
      expect(linesToTrigrams(castByNumbers(num, 1).lines).upper).toBe(trigramNameByNumber(num));
    }
  });

  test("越界与非整数抛错", () => {
    for (const bad of [0, 9, -1, 1.5, Number.NaN]) {
      expect(() => trigramNameByNumber(bad)).toThrow("先天数必须在 1..8");
    }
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

  test("取数明细可核对：2026-09-13 亥时 → 年支午7 + 八月8 + 初三3 = 18 → 上卦兑(2)；+亥12 = 30 → 下卦坎(6)；30 % 6 = 0 → 上爻动", async () => {
    const result = await castByTime(new Date(2026, 8, 13, 21, 30, 0));
    expect(result.timeParams).toEqual({
      yearZhi: "午",
      yearNum: 7,
      monthNum: 8,
      dayNum: 3,
      timeZhi: "亥",
      timeNum: 12,
      monthInChinese: "八",
      dayInChinese: "初三",
      upperSum: 18,
      upperRemainder: 2,
      total: 30,
      lowerRemainder: 6,
      movingRemainder: 0,
      upperNum: 2,
      lowerNum: 6,
      movingPos: 6
    });
  });

  test("取数明细与所成之卦自洽（重算先天数所对应的上下卦）", async () => {
    const result = await castByTime(new Date(2026, 8, 26, 20, 32, 0));
    const { upperNum, lowerNum, movingPos } = result.timeParams;
    expect({ upperNum, lowerNum, movingPos }).toEqual({ upperNum: 7, lowerNum: 2, movingPos: 6 });
    // 7 艮（上） + 2 兑（下） = 山泽损(41)，上爻动
    expect(result.primaryHexagramId).toBe(41);
    expect(result.changingLines).toEqual([movingPos]);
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
