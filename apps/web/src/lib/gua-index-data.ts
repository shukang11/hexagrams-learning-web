// apps/web/src/lib/gua-index-data.ts
export interface MatrixCell {
  id: number;
  slug: string;
  name: string;
  fullName: string;
  upper: string;
  lower: string;
}

export const TRIGRAM_ORDER = ["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"] as const;

export const TRIGRAM_NATURE: Record<string, string> = {
  乾: "天",
  坤: "地",
  震: "雷",
  巽: "风",
  坎: "水",
  离: "火",
  艮: "山",
  兑: "泽"
};

export const TRIGRAM_PALACES: Record<string, number[]> = {
  qian: [1, 44, 33, 12, 20, 23, 35, 14], // 乾宫八卦
  kun: [2, 24, 19, 11, 34, 43, 5, 8],    // 坤宫八卦
  zhen: [51, 16, 62, 32, 40, 54, 55, 60], // 震宫
  xun: [57, 9, 37, 42, 25, 21, 27, 18],   // 巽宫
  kan: [29, 60, 3, 63, 49, 55, 36, 7],    // 坎宫
  li: [30, 56, 50, 64, 38, 4, 41, 13],    // 离宫
  gen: [52, 22, 26, 41, 38, 10, 53, 52],  // 艮宫
  dui: [58, 47, 45, 17, 49, 31, 28, 43]   // 兑宫
};
