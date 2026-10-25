import { describe, expect, test } from "bun:test";
import { heTuOf, HE_TU, luoShuOf, LUO_SHU } from "./index";

describe("河图", () => {
  test("五对生成相生", () => {
    expect(HE_TU).toEqual([
      { numbers: [1, 6], wuXing: "水" },
      { numbers: [2, 7], wuXing: "火" },
      { numbers: [3, 8], wuXing: "木" },
      { numbers: [4, 9], wuXing: "金" },
      { numbers: [5, 10], wuXing: "土" },
    ]);
  });

  test("同一个对里的两个数查到同一行", () => {
    expect(heTuOf(1)).toEqual(heTuOf(6));
    expect(heTuOf(5).wuXing).toBe("土");
    expect(heTuOf(10).numbers).toEqual([5, 10]);
  });

  test("越界和非整数抛错", () => {
    expect(() => heTuOf(0)).toThrow(/^河图数必须在 1\.\.10，收到 0$/);
    expect(() => heTuOf(11)).toThrow(/^河图数必须在 1\.\.10，收到 11$/);
    expect(() => heTuOf(1.5)).toThrow(/^河图数必须在 1\.\.10，收到 1\.5$/);
  });
});

describe("洛书", () => {
  test("九宫方位和卦", () => {
    expect(LUO_SHU).toEqual([
      { number: 1, direction: "北", trigram: "坎" },
      { number: 2, direction: "西南", trigram: "坤" },
      { number: 3, direction: "东", trigram: "震" },
      { number: 4, direction: "东南", trigram: "巽" },
      { number: 5, direction: "中", trigram: null },
      { number: 6, direction: "西北", trigram: "乾" },
      { number: 7, direction: "西", trigram: "兑" },
      { number: 8, direction: "东北", trigram: "艮" },
      { number: 9, direction: "南", trigram: "离" },
    ]);
  });

  test("按数查宫，中宫没有卦", () => {
    expect(luoShuOf(1)).toEqual({ number: 1, direction: "北", trigram: "坎" });
    expect(luoShuOf(5).trigram).toBeNull();
  });

  test("越界和非整数抛错", () => {
    expect(() => luoShuOf(0)).toThrow(/^洛书数必须在 1\.\.9，收到 0$/);
    expect(() => luoShuOf(10)).toThrow(/^洛书数必须在 1\.\.9，收到 10$/);
    expect(() => luoShuOf(1.5)).toThrow(/^洛书数必须在 1\.\.9，收到 1\.5$/);
  });
});
