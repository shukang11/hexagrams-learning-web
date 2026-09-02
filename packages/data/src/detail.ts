import detailData from "../generated/hexagrams.generated.json";
import type { HexagramDetail } from "@hlw/core";

// detail 入口仅供「非浏览器」消费（Astro SSG 构建期、CLI、测试）：
// 浏览器侧请通过 /data/hexagrams/{id}.json 公开静态资产按需获取，
// 禁止 import 本入口进客户端 bundle（否则 114KB 全量 detail 会进 chunk）。
// 数据来自 gua/ Markdown 真源 → from-gua.ts 构建期生成的 JSON 产物，勿手工编辑。

const HEXAGRAMS: HexagramDetail[] = detailData as HexagramDetail[];

export function listHexagramDetails(): HexagramDetail[] {
  return HEXAGRAMS;
}

export function getHexagramById(id: number): HexagramDetail | null {
  return HEXAGRAMS.find((item) => item.id === id) ?? null;
}

export function getHexagramBySlug(slug: string): HexagramDetail | null {
  return HEXAGRAMS.find((item) => item.slug === slug) ?? null;
}