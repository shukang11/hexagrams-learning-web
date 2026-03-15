import sample from "./hexagrams-sample.json";
import fullData from "./hexagrams.json";
import type { HexagramDetail, HexagramSummary } from "@hlw/core";

// 使用完整数据（64卦），用样本数据补充详细信息
const sampleMap = new Map(sample.map((h: HexagramDetail) => [h.id, h]));

// 合并数据：用样本的详细信息补充基础数据
const HEXAGRAMS: HexagramDetail[] = fullData.map((hex: any) => {
  const detailed = sampleMap.get(hex.id);
  if (detailed) {
    return {
      ...hex,
      keywords: detailed.keywords || hex.keywords,
      guaci: detailed.guaci || hex.guaci,
      yaoci: detailed.yaoci || hex.yaoci,
    };
  }
  return hex;
});

export function listHexagrams(): HexagramSummary[] {
  return HEXAGRAMS.map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    upperTrigram: item.upperTrigram,
    lowerTrigram: item.lowerTrigram,
    keywords: item.keywords
  }));
}

export function listHexagramDetails(): HexagramDetail[] {
  return HEXAGRAMS;
}

export function getHexagramById(id: number): HexagramDetail | null {
  return HEXAGRAMS.find((item) => item.id === id) ?? null;
}

export function getHexagramBySlug(slug: string): HexagramDetail | null {
  return HEXAGRAMS.find((item) => item.slug === slug) ?? null;
}

export const DATA_MODE = "sample-json";
export const DATA_MODE_NOTE = "TODO: 后续替换为 gua/02_八卦详解/64卦/*.md 的全量解析。";
