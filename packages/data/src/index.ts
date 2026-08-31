import detailData from "../generated/hexagrams.generated.json";
import summaryData from "../generated/hexagrams.summary.generated.json";
import type { HexagramDetail, HexagramSummary } from "@hlw/core";

// 数据来自 gua/ Markdown 真源 → from-gua.ts 构建期生成的 JSON 产物。
// 请勿手工编辑 generated/*.json：改 gua/ 后运行 `bun run --cwd packages/data gen` 重新生成。

const HEXAGRAMS: HexagramDetail[] = detailData as HexagramDetail[];
const SUMMARY: HexagramSummary[] = summaryData as HexagramSummary[];

export function listHexagrams(): HexagramSummary[] {
  return SUMMARY;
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

export const DATA_MODE = "generated-from-gua";
export const DATA_MODE_NOTE =
  "数据由 from-gua.ts 从 gua/ Markdown 生成；改 gua/ 后运行生成脚本，勿手动编辑 generated JSON。";
