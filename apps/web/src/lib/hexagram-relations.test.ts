import { expect, test } from "bun:test";
import { getCuoGua, getHexagramBits, getHuGua, getZongGua } from "./hexagram-relations";

// 本文件只测「适配层自己的职责」：把 core 的卦序结果解析成 data 层的 HexagramDetail。
// 关系判定（错/综/互）、六爻阴阳、卦符本身一律由 @hlw/core 负责，在 packages/core 里测。
// 详见 docs/topics/knowledge-model/hexagram-dimensions.md「严禁手工重复搬运八卦象数」。

test("getHexagramBits：由卦序给出六爻阴阳（true = 阳，初爻在前）", () => {
  expect(getHexagramBits(1)).toEqual([true, true, true, true, true, true]); // 乾
  expect(getHexagramBits(2)).toEqual([false, false, false, false, false, false]); // 坤
  expect(getHexagramBits(3)).toEqual([true, false, false, false, true, false]); // 水雷屯（下震上坎）
});

test("错/综/互解析为 data 层的卦：乾三关系皆同体", () => {
  expect(getCuoGua(1)?.name).toBe("坤");
  expect(getZongGua(1)?.name).toBe("乾");
  expect(getHuGua(1)?.name).toBe("乾");
});

test("屯(3)：综为蒙、错为鼎、互为剥", () => {
  expect(getZongGua(3)?.name).toBe("蒙"); // 山水蒙
  expect(getCuoGua(3)?.name).toBe("鼎"); // 火风鼎
  expect(getHuGua(3)?.name).toBe("剥"); // 山地剥
});
