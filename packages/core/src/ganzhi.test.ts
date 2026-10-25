import { describe, expect, test } from "bun:test";
import {
  BRANCH_NAMES,
  STEM_NAMES,
  branchOf,
  sexagenaryAt,
  sexagenaryOf,
  stemOf,
  xunKong,
  type BranchRecord,
  type StemRecord,
} from "./index";

const STEM_ROWS: readonly StemRecord[] = [
  { name: "甲", yinYang: "阳", wuXing: "木" },
  { name: "乙", yinYang: "阴", wuXing: "木" },
  { name: "丙", yinYang: "阳", wuXing: "火" },
  { name: "丁", yinYang: "阴", wuXing: "火" },
  { name: "戊", yinYang: "阳", wuXing: "土" },
  { name: "己", yinYang: "阴", wuXing: "土" },
  { name: "庚", yinYang: "阳", wuXing: "金" },
  { name: "辛", yinYang: "阴", wuXing: "金" },
  { name: "壬", yinYang: "阳", wuXing: "水" },
  { name: "癸", yinYang: "阴", wuXing: "水" },
];

const BRANCH_ROWS: readonly BranchRecord[] = [
  { name: "子", yinYang: "阳", wuXing: "水", direction: "北", season: "冬" },
  { name: "丑", yinYang: "阴", wuXing: "土", direction: "东北", season: "冬" },
  { name: "寅", yinYang: "阳", wuXing: "木", direction: "东北", season: "春" },
  { name: "卯", yinYang: "阴", wuXing: "木", direction: "东", season: "春" },
  { name: "辰", yinYang: "阳", wuXing: "土", direction: "东南", season: "春" },
  { name: "巳", yinYang: "阴", wuXing: "火", direction: "东南", season: "夏" },
  { name: "午", yinYang: "阳", wuXing: "火", direction: "南", season: "夏" },
  { name: "未", yinYang: "阴", wuXing: "土", direction: "西南", season: "夏" },
  { name: "申", yinYang: "阳", wuXing: "金", direction: "西南", season: "秋" },
  { name: "酉", yinYang: "阴", wuXing: "金", direction: "西", season: "秋" },
  { name: "戌", yinYang: "阳", wuXing: "土", direction: "西北", season: "秋" },
  { name: "亥", yinYang: "阴", wuXing: "水", direction: "西北", season: "冬" },
];

describe("天干", () => {
  test("名字顺序", () => {
    expect(STEM_NAMES).toEqual(["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"]);
  });

  test("对照表逐行等于 stemOf", () => {
    expect(STEM_ROWS.map((row) => row.name)).toEqual([
      "甲",
      "乙",
      "丙",
      "丁",
      "戊",
      "己",
      "庚",
      "辛",
      "壬",
      "癸",
    ]);
    for (const row of STEM_ROWS) {
      expect(stemOf(row.name)).toEqual(row);
    }
    expect(Object.keys(stemOf("甲")).sort()).toEqual(["name", "wuXing", "yinYang"]);
  });

  test("甲是阳木", () => {
    expect(stemOf("甲")).toEqual({ name: "甲", yinYang: "阳", wuXing: "木" });
  });

  test("未知天干抛错，空白不裁剪", () => {
    expect(() => stemOf("午")).toThrow(/^未知天干：午$/);
    expect(() => stemOf("甲子")).toThrow(/^未知天干：甲子$/);
    expect(() => stemOf("乾")).toThrow(/^未知天干：乾$/);
    expect(() => stemOf("")).toThrow(/^未知天干：$/);
    expect(() => stemOf(" 甲")).toThrow(/^未知天干： 甲$/);
    expect(() => stemOf("甲 ")).toThrow(/^未知天干：甲 $/);
  });
});

describe("地支", () => {
  test("名字顺序", () => {
    expect(BRANCH_NAMES).toEqual(["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]);
  });

  test("对照表逐行等于 branchOf", () => {
    expect(BRANCH_ROWS.map((row) => row.name)).toEqual([
      "子",
      "丑",
      "寅",
      "卯",
      "辰",
      "巳",
      "午",
      "未",
      "申",
      "酉",
      "戌",
      "亥",
    ]);
    for (const row of BRANCH_ROWS) {
      expect(branchOf(row.name)).toEqual(row);
    }
    expect(Object.keys(branchOf("子")).sort()).toEqual([
      "direction",
      "name",
      "season",
      "wuXing",
      "yinYang",
    ]);
  });

  test("寅与丑同为东北，寅是春，丑是冬", () => {
    expect(branchOf("寅").direction).toBe(branchOf("丑").direction);
    expect(branchOf("寅").direction).toBe("东北");
    expect(branchOf("丑").direction).toBe("东北");
    expect(branchOf("寅").season).toBe("春");
    expect(branchOf("丑").season).toBe("冬");
  });

  test("子是阳水北冬", () => {
    expect(branchOf("子")).toEqual({
      name: "子",
      yinYang: "阳",
      wuXing: "水",
      direction: "北",
      season: "冬",
    });
  });

  test("未知地支抛错，空白不裁剪", () => {
    expect(() => branchOf("甲")).toThrow(/^未知地支：甲$/);
    expect(() => branchOf("甲子")).toThrow(/^未知地支：甲子$/);
    expect(() => branchOf("乾")).toThrow(/^未知地支：乾$/);
    expect(() => branchOf("")).toThrow(/^未知地支：$/);
    expect(() => branchOf(" 子")).toThrow(/^未知地支： 子$/);
    expect(() => branchOf("子 ")).toThrow(/^未知地支：子 $/);
  });
});

describe("六十甲子", () => {
  test("第 0 位是甲子，第 59 位是癸亥", () => {
    expect(sexagenaryAt(0)).toEqual({ index: 0, stem: "甲", branch: "子", name: "甲子" });
    expect(sexagenaryAt(59)).toEqual({ index: 59, stem: "癸", branch: "亥", name: "癸亥" });
  });

  test("干支反查与序位是同一对", () => {
    expect(sexagenaryOf("甲", "子")).toEqual(sexagenaryAt(0));
  });

  test("甲丑不是一甲子，空白不裁剪", () => {
    expect(() => sexagenaryOf("甲", "丑")).toThrow("不是一甲子：甲丑");
    expect(() => sexagenaryOf(" 甲", "子")).toThrow("不是一甲子： 甲子");
  });

  test("序不在 0..59 抛错", () => {
    expect(() => sexagenaryAt(-1)).toThrow("甲子序必须在 0..59，收到 -1");
    expect(() => sexagenaryAt(1.5)).toThrow("甲子序必须在 0..59，收到 1.5");
    expect(() => sexagenaryAt(60)).toThrow("甲子序必须在 0..59，收到 60");
  });

  test("六十个名字互不重复", () => {
    const names = Array.from({ length: 60 }, (_, index) => sexagenaryAt(index).name);
    expect(new Set(names).size).toBe(60);
  });

  test("旬空按地支顺序给出旬内没有的两支", () => {
    expect(xunKong("甲", "子")).toEqual(["戌", "亥"]);
    expect(xunKong("乙", "丑")).toEqual(["戌", "亥"]);
    expect(xunKong("癸", "酉")).toEqual(["戌", "亥"]);
    expect(xunKong("甲", "戌")).toEqual(["申", "酉"]);
    expect(xunKong("甲", "申")).toEqual(["午", "未"]);
    expect(xunKong("甲", "午")).toEqual(["辰", "巳"]);
    expect(xunKong("甲", "辰")).toEqual(["寅", "卯"]);
    expect(xunKong("甲", "寅")).toEqual(["子", "丑"]);
  });

  test("不是一甲子的组合不能取旬空", () => {
    expect(() => xunKong("甲", "丑")).toThrow("不是一甲子：甲丑");
  });
});
