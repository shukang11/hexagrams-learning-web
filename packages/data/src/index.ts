import sample from "./hexagrams-sample.json";
import type { HexagramDetail, HexagramSummary } from "@hlw/core";

const HEXAGRAMS = sample as HexagramDetail[];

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
