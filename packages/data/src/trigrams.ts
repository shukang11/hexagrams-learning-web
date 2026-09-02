import trigramData from "../generated/trigrams.generated.json";
import type { TrigramSymbol } from "@hlw/core";

// 八卦象意（8 条，~4KB）：薄数据，客户端 bundle 可安全 import。
// 源 gua/02_八卦/*.md → from-gua.ts 生成；勿手工编辑 generated json。

const SYMBOLS: TrigramSymbol[] = trigramData as TrigramSymbol[];

export function listTrigramSymbols(): TrigramSymbol[] {
  return SYMBOLS;
}

export function getTrigramSymbols(name: string): TrigramSymbol | null {
  return SYMBOLS.find((t) => t.name === name) ?? null;
}