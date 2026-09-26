import { describe, expect, it } from "bun:test";
import { cuoGuaId, huGuaId, pairRelationOf, PAIR_RELATION_META, zongGuaId } from "./pair-relations";
import { idToBits } from "./hexagram";

/**
 * 文王卦序 32 对偶的期望关系，取自 2026-09 之前 Web 端手写的 WENWANG_PAIRS 表。
 * 作为行为基线，锁死算法下沉 core 时不得改变既有判定。
 */
const EXPECTED_PAIR_RELATIONS: ReadonlyArray<"覆" | "变"> = [
  "变", // 1  乾坤
  "覆", // 2  屯蒙
  "覆", // 3  需讼
  "覆", // 4  师比
  "覆", // 5  小畜履
  "覆", // 6  泰否
  "覆", // 7  同人大有
  "覆", // 8  谦豫
  "覆", // 9  随蛊
  "覆", // 10 临观
  "覆", // 11 噬嗑贲
  "覆", // 12 剥复
  "覆", // 13 无妄大畜
  "变", // 14 颐大过
  "变", // 15 坎离
  "覆", // 16 咸恒
  "覆", // 17 遁大壮
  "覆", // 18 晋明夷
  "覆", // 19 家人睽
  "覆", // 20 蹇解
  "覆", // 21 损益
  "覆", // 22 夬姤
  "覆", // 23 萃升
  "覆", // 24 困井
  "覆", // 25 革鼎
  "覆", // 26 震艮
  "覆", // 27 渐归妹
  "覆", // 28 丰旅
  "覆", // 29 巽兑
  "覆", // 30 涣节
  "变", // 31 中孚小过
  "覆" // 32 既济未济
];

describe("对偶关系（覆 / 变）", () => {
  it("综卦：六爻整体倒转，且两次倒转回到自身", () => {
    expect(zongGuaId(3)).toBe(4); // 屯 ↔ 蒙
    expect(zongGuaId(4)).toBe(3);
    expect(zongGuaId(11)).toBe(12); // 泰 ↔ 否
    for (const id of [1, 2, 29, 30, 27, 61]) {
      expect(zongGuaId(id)).toBe(id); // 上下对称卦的综卦是自身
    }
    for (let id = 1; id <= 64; id++) {
      expect(zongGuaId(zongGuaId(id))).toBe(id);
    }
  });

  it("错卦：六爻阴阳全反，且两次取反回到自身", () => {
    expect(cuoGuaId(1)).toBe(2); // 乾 ↔ 坤
    expect(cuoGuaId(63)).toBe(64); // 既济 ↔ 未济
    for (let id = 1; id <= 64; id++) {
      expect(cuoGuaId(cuoGuaId(id))).toBe(id);
    }
  });

  it("既济/未济 同时互为综卦与错卦，按「非覆即变」取覆", () => {
    expect(zongGuaId(63)).toBe(64);
    expect(cuoGuaId(63)).toBe(64);
    expect(pairRelationOf(63, 64)).toBe("覆");

    // 泰/否 同理
    expect(zongGuaId(11)).toBe(12);
    expect(cuoGuaId(11)).toBe(12);
    expect(pairRelationOf(11, 12)).toBe("覆");
  });

  it("文王卦序 32 对偶的判定与既有基线完全一致", () => {
    expect(EXPECTED_PAIR_RELATIONS.length).toBe(32);
    const mismatches: string[] = [];
    EXPECTED_PAIR_RELATIONS.forEach((expected, idx) => {
      const firstId = idx * 2 + 1;
      const secondId = idx * 2 + 2;
      const actual = pairRelationOf(firstId, secondId);
      if (actual !== expected) {
        mismatches.push(`第 ${idx + 1} 对 (#${firstId}/#${secondId}): ${actual} ≠ ${expected}`);
      }
    });
    expect(mismatches).toEqual([]);
  });

  it("32 对偶恰好覆盖 1..64，且每对都判定出关系", () => {
    const covered: number[] = [];
    for (let idx = 0; idx < 32; idx++) {
      const firstId = idx * 2 + 1;
      const secondId = idx * 2 + 2;
      expect(pairRelationOf(firstId, secondId)).not.toBeNull();
      covered.push(firstId, secondId);
    }
    expect(covered.length).toBe(64);
    expect(new Set(covered).size).toBe(64);
    expect(Math.min(...covered)).toBe(1);
    expect(Math.max(...covered)).toBe(64);
  });

  it("非对偶组合返回 null，非法卦序不抛异常", () => {
    expect(pairRelationOf(1, 3)).toBeNull();
    expect(pairRelationOf(1, 64)).toBeNull();
    expect(pairRelationOf(0, 1)).toBeNull();
    expect(pairRelationOf(1, 65)).toBeNull();
    expect(pairRelationOf(1.5, 2)).toBeNull();
    expect(pairRelationOf(Number.NaN, 2)).toBeNull();
  });

  it("非法卦序传给 zongGuaId / cuoGuaId 时抛异常", () => {
    expect(() => zongGuaId(0)).toThrow();
    expect(() => cuoGuaId(65)).toThrow();
  });

  it("互卦：二三四爻为下互、三四五爻为上互", () => {
    expect(huGuaId(1)).toBe(1); // 乾：六爻纯阳，互卦仍为乾
    expect(huGuaId(2)).toBe(2); // 坤：六爻纯阴，互卦仍为坤
    expect(huGuaId(3)).toBe(23); // 水雷屯 → 山地剥
    expect(huGuaId(11)).toBe(54); // 地天泰 → 雷泽归妹
    expect(huGuaId(63)).toBe(64); // 水火既济 → 火水未济（下互坎、上互离）
    expect(huGuaId(64)).toBe(63);
  });

  it("互卦与爻画自洽：下互取 bits[1..3]、上互取 bits[2..4]", () => {
    for (let id = 1; id <= 64; id++) {
      const bits = idToBits(id);
      const expected = [bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]];
      expect(idToBits(huGuaId(id))).toEqual(expected);
    }
  });

  it("非法卦序传给 huGuaId 时抛异常", () => {
    expect(() => huGuaId(0)).toThrow();
    expect(() => huGuaId(65)).toThrow();
  });

  it("每种关系都有展示文案与释义", () => {
    for (const relation of ["覆", "变"] as const) {
      expect(PAIR_RELATION_META[relation].label.length).toBeGreaterThan(0);
      expect(PAIR_RELATION_META[relation].hint.length).toBeGreaterThan(0);
    }
  });

  it("与既有爻画数据自洽：覆卦的六爻互为反转，错卦的六爻互为取反", () => {
    for (let id = 1; id <= 64; id++) {
      const bits = idToBits(id);
      expect(idToBits(zongGuaId(id))).toEqual([...bits].reverse());
      expect(idToBits(cuoGuaId(id))).toEqual(bits.map((b) => (b ? 0 : 1)));
    }
  });
});
