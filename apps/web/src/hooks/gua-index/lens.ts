export const GUA_INDEX_LENSES = ["wenwang", "palace", "matrix"] as const;
export type GuaIndexLens = (typeof GUA_INDEX_LENSES)[number];

export const GUA_INDEX_LENS_LABELS: Record<
  GuaIndexLens,
  { icon: string; title: string; badge: string }
> = {
  wenwang: { icon: "☰", title: "文王卦序", badge: "32 对偶流" },
  palace: { icon: "🏛️", title: "京房八宫", badge: "八阶演化" },
  matrix: { icon: "▦", title: "经纬方阵", badge: "8×8 罗盘" },
};
