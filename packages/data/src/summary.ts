import summaryData from "../generated/hexagrams.summary.generated.json";
import type { HexagramSummary } from "@hlw/core";

// summary 薄索引（~12KB）：可安全进浏览器 bundle，支撑 /gua 前端过滤等场景。
// 浏览器侧如需完整单卦详情，请走 /data/hexagrams/{id}.json，勿 import detail 入口。

const SUMMARY: HexagramSummary[] = summaryData as HexagramSummary[];

export function listHexagrams(): HexagramSummary[] {
  return SUMMARY;
}