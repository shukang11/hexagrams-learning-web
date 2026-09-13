import { describe, expect, test } from "bun:test";
import {
  bitsToId,
  idToBaseLines,
  idToBits,
  linesToHexagramId,
  linesToTrigrams,
  changedHexagramId
} from "./hexagram";
import { WENWANG_BITS, WENWANG_TAG_TO_ID } from "./wenwang-bits";
import { castManual } from "./casting";

describe("文王卦序编码（与 data 契约对齐）", () => {
  test("WENWANG_BITS 有 64 项且每项 6 bits", () => {
    expect(WENWANG_BITS).toHaveLength(64);
    WENWANG_BITS.forEach((bits) => expect(bits).toHaveLength(6));
  });

  test("WENWANG_TAG_TO_ID 覆盖 64 个上下卦组合", () => {
    expect(Object.keys(WENWANG_TAG_TO_ID)).toHaveLength(64);
  });

  test("id ↔ bits 往返一致（64 卦全量）", () => {
    for (let id = 1; id <= 64; id++) {
      const bits = idToBits(id);
      expect(bitsToId(bits), `id=${id} 往返失败`).toBe(id);
    }
  });

  test("关键卦抽查：乾=1 坤=2 屯=3 鼎=50 泰=11", () => {
    expect(linesToHexagramId([7, 7, 7, 7, 7, 7])).toBe(1); // 乾
    expect(linesToHexagramId([8, 8, 8, 8, 8, 8])).toBe(2); // 坤
    expect(linesToHexagramId([7, 8, 8, 8, 7, 8])).toBe(3); // 屯（震下坎上）
    expect(linesToHexagramId([8, 7, 7, 7, 8, 7])).toBe(50); // 鼎（巽下离上）
    expect(linesToHexagramId([7, 7, 7, 8, 8, 8])).toBe(11); // 泰（乾下坤上）
  });

  test("爻线 → 上下卦 → id 与文王卦序表一致", () => {
    for (let id = 1; id <= 64; id++) {
      const lines = idToBaseLines(id);
      const { lower, upper } = linesToTrigrams(lines);
      const tag = `${upper}${lower}`;
      expect(WENWANG_TAG_TO_ID[tag], `id=${id} ${tag} 不在表内`).toBe(id);
    }
  });
});

describe("变卦计算（文王卦序下）", () => {
  test("乾卦九二动 → 变同人？乾(111111) 二爻变阴 → 110111 上乾下离？→ id=13 同人", () => {
    const result = castManual([7, 9, 7, 7, 7, 7]); // 二爻为老阳(9)
    expect(result.primaryHexagramId).toBe(1); // 乾
    expect(result.changingLines).toEqual([2]);
    // 乾二爻变 → 同人（天火同人）
    expect(result.changedHexagramId).toBe(13);
  });

  test("坤卦上六动 → 变剥？坤(000000) 上爻变阳 → 100000 上艮下坤 → id=23 剥", () => {
    const result = castManual([8, 8, 8, 8, 8, 6]);
    expect(result.primaryHexagramId).toBe(2); // 坤
    expect(result.changingLines).toEqual([6]);
    expect(result.changedHexagramId).toBe(23); // 剥
  });

  test("鼎卦六五动 → 变姤（天风姤）", () => {
    // 鼎 = 巽下离上。静卦爻线：巽[8,7,7] + 离[7,8,7]；六五（pos 5）为老阴动
    const lines = [8, 7, 7, 7, 6, 7];
    expect(linesToHexagramId(lines)).toBe(50); // 鼎
    const result = castManual(lines);
    expect(result.changingLines).toEqual([5]);
    // 五爻 6(阴) 变阳 → 上卦 离→换阳？离[7,8,7] 五爻变 → [7,7,7]=乾、下卦巽 → 天风姤 id=44
    expect(result.changedHexagramId).toBe(44);
  });
});