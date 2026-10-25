import { describe, expect, test } from "bun:test";
import {
  branchChong,
  branchOf,
  changedHexagramId,
  idToBaseLines,
  liuChongHe,
  liuQin,
  liuShen,
  naJia,
  palaceRankOf,
} from "./index";

const snake = String.fromCodePoint(0x87BB) + "蛇";

const jiaYi = ["青龙", "朱雀", "勾陈", snake, "白虎", "玄武"] as const;
const bingDing = ["朱雀", "勾陈", snake, "白虎", "玄武", "青龙"] as const;
const wu = ["勾陈", snake, "白虎", "玄武", "青龙", "朱雀"] as const;
const ji = [snake, "白虎", "玄武", "青龙", "朱雀", "勾陈"] as const;
const gengXin = ["白虎", "玄武", "青龙", "朱雀", "勾陈", snake] as const;
const renGui = ["玄武", "青龙", "朱雀", "勾陈", snake, "白虎"] as const;

describe("六神", () => {
  test("第四神首字码位是 0x87BB", () => {
    expect(snake.codePointAt(0)).toBe(0x87BB);
    expect(liuShen("甲")[3]?.codePointAt(0)).toBe(0x87BB);
    expect(liuShen("己")[0]?.codePointAt(0)).toBe(0x87BB);
  });

  test("甲和乙从青龙起，初爻到上爻", () => {
    expect(liuShen("甲")).toEqual(jiaYi);
    expect(liuShen("乙")).toEqual(jiaYi);
    expect(liuShen("甲")).toHaveLength(6);
    expect(liuShen("甲")[0]).toBe("青龙");
    expect(liuShen("甲")[5]).toBe("玄武");
  });

  test("丙和丁从朱雀起", () => {
    expect(liuShen("丙")).toEqual(bingDing);
    expect(liuShen("丁")).toEqual(bingDing);
  });

  test("戊从勾陈起", () => {
    expect(liuShen("戊")).toEqual(wu);
    expect(liuShen("戊")[0]).toBe("勾陈");
    expect(liuShen("戊")[1]).toBe(snake);
  });

  test("己从第四神起", () => {
    expect(liuShen("己")).toEqual(ji);
    expect(liuShen("己")[0]).toBe(snake);
    expect(liuShen("己")[1]).toBe("白虎");
  });

  test("庚和辛从白虎起", () => {
    expect(liuShen("庚")).toEqual(gengXin);
    expect(liuShen("辛")).toEqual(gengXin);
  });

  test("壬和癸从玄武起", () => {
    expect(liuShen("壬")).toEqual(renGui);
    expect(liuShen("癸")).toEqual(renGui);
  });

  test("未知天干沿用 stemOf 的报错，空白不裁剪", () => {
    expect(() => liuShen("午")).toThrow(/^未知天干：午$/);
    expect(() => liuShen("戌")).toThrow(/^未知天干：戌$/);
    expect(() => liuShen("巳")).toThrow(/^未知天干：巳$/);
    expect(() => liuShen(" 甲")).toThrow(/^未知天干： 甲$/);
    expect(() => liuShen("甲 ")).toThrow(/^未知天干：甲 $/);
  });
});

const PURE: readonly (readonly [number, readonly string[]])[] = [
  [1, ["甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌"]],
  [2, ["乙未", "乙巳", "乙卯", "癸丑", "癸亥", "癸酉"]],
  [51, ["庚子", "庚寅", "庚辰", "庚午", "庚申", "庚戌"]],
  [57, ["辛丑", "辛亥", "辛酉", "辛未", "辛巳", "辛卯"]],
  [29, ["戊寅", "戊辰", "戊午", "戊申", "戊戌", "戊子"]],
  [30, ["己卯", "己丑", "己亥", "己酉", "己未", "己巳"]],
  [52, ["丙辰", "丙午", "丙申", "丙戌", "丙子", "丙寅"]],
  [58, ["丁巳", "丁卯", "丁丑", "丁亥", "丁酉", "丁未"]],
];

describe("纳甲", () => {
  test("八纯卦从初爻到上爻是六柱", () => {
    for (const [id, expected] of PURE) {
      const lines = naJia(id);
      expect(lines).toHaveLength(6);
      expect(lines.map((line) => line.name)).toEqual(expected);
      expect(lines.map((line) => line.stem + line.branch)).toEqual(expected);
    }
  });

  test("坎五爻、离上爻、乾上爻用码位钉住形近字", () => {
    const stemWu = String.fromCodePoint(0x620a);
    const branchXu = String.fromCodePoint(0x620c);
    const stemJi = String.fromCodePoint(0x5df1);
    const branchSi = String.fromCodePoint(0x5df3);
    const kanFifth = naJia(29)[4]!;
    const liTop = naJia(30)[5]!;
    expect(kanFifth.stem).toBe(stemWu);
    expect(kanFifth.branch).toBe(branchXu);
    expect(kanFifth.name).toBe(stemWu + branchXu);
    expect(liTop.stem).toBe(stemJi);
    expect(liTop.branch).toBe(branchSi);
    expect(liTop.name).toBe(stemJi + branchSi);
    expect(naJia(1)[5]!.branch.codePointAt(0)).toBe(0x620c);
    expect(naJia(30).slice(0, 3).map((line) => line.stem)).toEqual([stemJi, stemJi, stemJi]);
  });

  test("坤外卦天干是癸，震内卦地支是子寅辰", () => {
    expect(naJia(2).slice(3).map((line) => line.stem)).toEqual(["癸", "癸", "癸"]);
    expect(naJia(51).slice(0, 3).map((line) => line.branch)).toEqual(["子", "寅", "辰"]);
  });

  test("卦序越界沿用 idToBits 的报错", () => {
    expect(() => naJia(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => naJia(65)).toThrow(/^卦序必须在 1..64$/);
    expect(() => naJia(1.5)).toThrow(/^卦序必须在 1..64$/);
    expect(() => liuQin(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => liuQin(65)).toThrow(/^卦序必须在 1..64$/);
  });
});

describe("六亲", () => {
  test("乾六爻是子孙妻财父母官鬼兄弟父母", () => {
    expect(palaceRankOf(1)?.palaceElement).toBe("金");
    expect(liuQin(1)).toEqual(["子孙", "妻财", "父母", "官鬼", "兄弟", "父母"]);
  });

  test("乾二爻动后仍用本宫金，该爻是父母而不是子孙", () => {
    const stemJi = String.fromCodePoint(0x5df1);
    expect(palaceRankOf(1)?.palaceElement).toBe("金");
    expect(palaceRankOf(13)?.palaceElement).toBe("火");
    expect(changedHexagramId(idToBaseLines(1), [2])).toBe(13);
    const moved = naJia(13)[1]!;
    expect(moved.stem).toBe(stemJi);
    expect(moved.branch).toBe("丑");
    expect(moved.name).toBe(stemJi + "丑");
    expect(branchOf(moved.branch).wuXing).toBe("土");
    expect(liuQin(1, [2])).toEqual(["子孙", "父母", "父母", "官鬼", "兄弟", "父母"]);
    expect(liuQin(1, [2])[1]).toBe("父母");
    expect(liuQin(1, [2])[1]).not.toBe("子孙");
  });
});

describe("六冲六合", () => {
  test("乾坤是六冲，泰否是六合，屯都不是", () => {
    const qian = naJia(1);
    expect(qian.map((line) => line.name)).toEqual(["甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌"]);
    const pairs = [
      [qian[0]!.branch, qian[3]!.branch],
      [qian[1]!.branch, qian[4]!.branch],
      [qian[2]!.branch, qian[5]!.branch],
    ];
    expect(pairs).toEqual([
      ["子", "午"],
      ["寅", "申"],
      ["辰", "戌"],
    ]);
    expect(pairs.every(([left, right]) => branchChong(left!, right!))).toBe(true);
    expect(liuChongHe(1)).toBe("六冲");
    expect(liuChongHe(1)).not.toBe("六合");
    expect(liuChongHe(2)).toBe("六冲");
    expect(liuChongHe(11)).toBe("六合");
    expect(liuChongHe(11)).not.toBe("六冲");
    expect(liuChongHe(12)).toBe("六合");
    expect(liuChongHe(3)).toBe("都不是");
  });

  test("卦序越界沿用 idToBits 的报错", () => {
    expect(() => liuChongHe(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => liuChongHe(65)).toThrow(/^卦序必须在 1..64$/);
  });
});
