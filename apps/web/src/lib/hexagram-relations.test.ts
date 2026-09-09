import { expect, test } from "bun:test";
import { getHexagramById } from "@hlw/data/detail";
import {
  getCuoGua,
  getZongGua,
  getHuGua,
  getHexagramUnicode,
  getHexagramBitsFromDetail
} from "./hexagram-relations";

test("getHexagramUnicode calculates correct symbols", () => {
  expect(getHexagramUnicode(1)).toBe("䷀"); // 乾
  expect(getHexagramUnicode(2)).toBe("䷁"); // 坤
  expect(getHexagramUnicode(50)).toBe("䷱"); // 鼎
  expect(getHexagramUnicode(64)).toBe("䷿"); // 未济
});

test("qian (id: 1) cuo is kun, zong is qian, hu is qian", () => {
  const qian = getHexagramById(1)!;
  expect(qian).toBeDefined();

  const bits = getHexagramBitsFromDetail(qian);
  expect(bits).toEqual([true, true, true, true, true, true]);

  const cuo = getCuoGua(qian);
  const zong = getZongGua(qian);
  const hu = getHuGua(qian);

  expect(cuo?.name).toBe("坤");
  expect(zong?.name).toBe("乾");
  expect(hu?.name).toBe("乾");
});

test("zhun (id: 3) cuo/zong/hu calculations", () => {
  const zhun = getHexagramById(3)!; // 水雷屯
  expect(zhun).toBeDefined();

  // 屯卦综卦为蒙卦 (山水蒙)
  const zong = getZongGua(zhun);
  expect(zong?.name).toBe("蒙");

  // 屯卦错卦为鼎卦 (火风鼎)
  const cuo = getCuoGua(zhun);
  expect(cuo?.name).toBe("鼎");

  // 屯卦互卦为剥卦/坤艮等验证
  const hu = getHuGua(zhun);
  expect(hu).toBeDefined();
});
