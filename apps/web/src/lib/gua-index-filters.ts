/** 十二辟卦卦序（与文王透镜筛选 chip 一致） */
export const XIAOXI_HEXAGRAM_IDS = [24, 19, 11, 34, 43, 1, 44, 33, 12, 20, 23, 2] as const;

export type WenwangFilter = "all" | "upper" | "lower" | "xiaoxi";
export type PalaceFilter = "all" | number;
export type MatrixTrigramFilter = "all" | string;

export function pairMatchesWenwangFilter(
  pairIdx: number,
  g1Id: number,
  g2Id: number,
  filter: WenwangFilter,
): boolean {
  if (filter === "all") return true;
  if (filter === "upper") return pairIdx <= 15;
  if (filter === "lower") return pairIdx > 15;
  return XIAOXI_HEXAGRAM_IDS.includes(g1Id as (typeof XIAOXI_HEXAGRAM_IDS)[number])
    || XIAOXI_HEXAGRAM_IDS.includes(g2Id as (typeof XIAOXI_HEXAGRAM_IDS)[number]);
}

export function palaceBlockVisible(palacePureId: number, filter: PalaceFilter): boolean {
  return filter === "all" || filter === palacePureId;
}

export function matrixAxisFocused(upper: string, lower: string, filter: MatrixTrigramFilter): boolean {
  if (filter === "all") return false;
  return upper === filter || lower === filter;
}
