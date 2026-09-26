import { describe, expect, it } from "bun:test";
import { pairRelationOf } from "@hlw/core";
import { GUAXUGE_CHUNKS, PAIR_NOTES, WENWANG_PAIRS } from "./gua-index-data";

// 本文件只覆盖本模块仍持有的**展示层**数据：文王对偶结构、人文旁注、卦序歌文案。
// 八宫宿位/八阶/世应、十二辟卦、八卦象数已全部回归 @hlw/core，
// 其断言随之下沉到 packages/core（见 dimensions.test.ts 的「京房八宫宿位」与「十二辟卦」）。

describe("六十四卦多维索引数据", () => {
  it("文王卦序 32 对偶严格覆盖 64 卦，首尾衔接", () => {
    expect(WENWANG_PAIRS.length).toBe(32);
    const seen = new Set<number>();
    WENWANG_PAIRS.forEach((pair, idx) => {
      expect(pair.pairIdx).toBe(idx + 1);
      expect(seen.has(pair.firstId)).toBe(false);
      expect(seen.has(pair.secondId)).toBe(false);
      seen.add(pair.firstId);
      seen.add(pair.secondId);
    });
    expect(seen.size).toBe(64);
  });

  it("文王卦序 32 对偶的关系均可由 core 判定，且旁注只落在有效对号上", () => {
    const relations = WENWANG_PAIRS.map((pair) => {
      const relation = pairRelationOf(pair.firstId, pair.secondId);
      expect(relation).not.toBeNull();
      return relation;
    });
    // 覆/变两种关系都必须真实出现，避免判定退化为单一分支
    expect(new Set(relations)).toEqual(new Set(["覆", "变"]));

    for (const pairIdx of Object.keys(PAIR_NOTES).map(Number)) {
      expect(pairIdx).toBeGreaterThanOrEqual(1);
      expect(pairIdx).toBeLessThanOrEqual(32);
    }
  });

  it("卦序歌包含上经 6 句与下经 7 句，全部在 1~32 对偶范围内", () => {
    expect(GUAXUGE_CHUNKS.upper.length).toBe(6);
    expect(GUAXUGE_CHUNKS.lower.length).toBe(7);
    const allChunkPairs = [
      ...GUAXUGE_CHUNKS.upper.flatMap((c) => c.pairs),
      ...GUAXUGE_CHUNKS.lower.flatMap((c) => c.pairs)
    ];
    for (const p of allChunkPairs) {
      expect(p).toBeGreaterThanOrEqual(1);
      expect(p).toBeLessThanOrEqual(32);
    }
  });
});
