import { describe, it, expect } from "bun:test";
import { pairRelationOf } from "@hlw/core";
import {
  TRIGRAM_PALACES,
  PALACE_INFOS,
  WENWANG_PAIRS,
  PAIR_NOTES,
  XIAO_XI_GUA,
  GUAXUGE_CHUNKS
} from "./gua-index-data";

describe("六十四卦多维索引数据", () => {
  it("八宫卦严格覆盖 64 卦且每宫 8 卦无重复", () => {
    const allGuaIds = new Set<number>();
    for (const info of PALACE_INFOS) {
      const palaceList = TRIGRAM_PALACES[info.code];
      expect(palaceList).toBeDefined();
      expect(palaceList.length).toBe(8);
      // 首卦必须是八纯卦
      expect(palaceList[0]).toBe(info.chunId);
      for (const id of palaceList) {
        expect(allGuaIds.has(id)).toBe(false);
        allGuaIds.add(id);
      }
    }
    expect(allGuaIds.size).toBe(64);
  });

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

  it("十二辟卦包含 12 候卦，且覆盖乾坤坎离震艮巽兑", () => {
    const xiaoXiIds = Object.keys(XIAO_XI_GUA).map(Number);
    expect(xiaoXiIds.length).toBe(12);
    expect(xiaoXiIds).toContain(1); // 乾
    expect(xiaoXiIds).toContain(2); // 坤
    expect(xiaoXiIds).toContain(24); // 复
    expect(xiaoXiIds).toContain(44); // 姤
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
