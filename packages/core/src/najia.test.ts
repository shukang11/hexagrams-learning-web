import { describe, expect, test } from "bun:test";
import { liuShen } from "./index";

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
