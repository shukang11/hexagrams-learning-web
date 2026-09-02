import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import detailData from "../generated/hexagrams.generated.json";
import summaryData from "../generated/hexagrams.summary.generated.json";
import trigramData from "../generated/trigrams.generated.json";
import { listHexagrams, listHexagramDetails, getHexagramBySlug, getHexagramById, DATA_MODE } from "./index";
import { getHexagramById as getHexagramByIdDetail } from "./detail";
import { listHexagrams as listHexagramsSummary } from "./summary";
import { listTrigramSymbols, getTrigramSymbols } from "./trigrams";

describe("from-gua 生成产物", () => {
  it("64 卦全量且在文王卦序内 id 连续", () => {
    expect(detailData.length).toBe(64);
    const ids = detailData.map((h: any) => h.id);
    expect(ids).toEqual([...Array(64)].map((_, i) => i + 1));
  });

  it("每卦必有 id/slug/name/上下卦/卦辞/爻辞", () => {
    for (const h of detailData as any[]) {
      expect(h.id).toBeTruthy();
      expect(h.slug).toBeTruthy();
      expect(h.name).toBeTruthy();
      expect(h.upperTrigram).toBeTruthy();
      expect(h.lowerTrigram).toBeTruthy();
      expect(h.guaci).toBeTruthy();
      expect(h.yaoci.length).toBeGreaterThan(0);
    }
  });

  it("无解析残留（--- 分隔线混入字段）", () => {
    for (const h of detailData as any[]) {
      const joined = [h.guaci, ...(h.yaoci ?? []), ...(h.essence ?? []), ...(h.misconceptions ?? [])].join("|");
      expect(joined.includes("---")).toBe(false);
    }
  });

  it("slug 全局唯一", () => {
    const slugs = new Set(detailData.map((h: any) => h.slug));
    expect(slugs.size).toBe(64);
  });

  it("API 与生成物一致：index 代理 generated", () => {
    expect(listHexagramDetails().length).toBe(64);
    expect(listHexagrams().length).toBe(64);
    expect(getHexagramBySlug("qian")?.name).toBe("乾");
    expect(getHexagramById(2)?.name).toBe("坤");
    expect(DATA_MODE).toBe("generated-from-gua");
    expect(summaryData.length).toBe(64);
  });

  it("子入口与 root 行为一致：detail/summary 拆分不改变 API", () => {
    expect(getHexagramByIdDetail(2)?.name).toBe("坤");
    expect(listHexagramsSummary().length).toBe(64);
  });

  it("生成 64 个单卦按需文件 detail/{id}.generated.json", () => {
    for (let id = 1; id <= 64; id++) {
      const filePath = join(import.meta.dir, "..", "generated", "detail", `${id}.generated.json`);
      expect(existsSync(filePath), `缺 ${id}.generated.json`).toBe(true);
    }
  });

  it("八卦象意：8 条齐全且含核心字段", () => {
    expect(trigramData.length).toBe(8);
    const names = new Set((trigramData as any[]).map((t) => t.name));
    expect(names).toEqual(new Set(["乾", "坤", "震", "巽", "坎", "离", "艮", "兑"]));
    for (const t of trigramData as any[]) {
      expect(t.nature).toBeTruthy();
      expect(t.wuxing).toBeTruthy();
      expect(t.direction).toBeTruthy();
      expect(t.symbols.length).toBeGreaterThan(0);
      expect(Object.keys(t.categories).length).toBeGreaterThan(0);
    }
    expect(getTrigramSymbols("乾")?.nature).toBe("天");
    expect(getTrigramSymbols("乾")?.wuxing).toBe("金");
    expect(listTrigramSymbols().length).toBe(8);
  });
});
