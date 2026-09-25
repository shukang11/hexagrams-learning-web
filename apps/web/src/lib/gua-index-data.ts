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

// 八纯卦对应的宫位代码与五行
export const PALACE_INFOS = [
  { code: "qian", name: "乾宫", wuxing: "金", chunId: 1 },
  { code: "kan", name: "坎宫", wuxing: "水", chunId: 29 },
  { code: "gen", name: "艮宫", wuxing: "土", chunId: 52 },
  { code: "zhen", name: "震宫", wuxing: "木", chunId: 51 },
  { code: "xun", name: "巽宫", wuxing: "木", chunId: 57 },
  { code: "li", name: "离宫", wuxing: "火", chunId: 30 },
  { code: "kun", name: "坤宫", wuxing: "土", chunId: 2 },
  { code: "dui", name: "兑宫", wuxing: "金", chunId: 58 }
] as const;

// 经过爻变算法严格验证的标准京房八宫八阶演化列表（纯卦 -> 一世至五世 -> 游魂 -> 归魂）
export const TRIGRAM_PALACES: Record<string, number[]> = {
  qian: [1, 44, 33, 12, 20, 23, 35, 14], // 乾姤遁否观剥晋大有
  kan: [29, 60, 3, 63, 49, 55, 36, 7],   // 坎节屯既革丰明夷师
  gen: [52, 22, 26, 41, 38, 10, 61, 53], // 艮贲大畜损睽履中孚渐
  zhen: [51, 16, 40, 32, 46, 48, 28, 17], // 震豫解恒升井大过随
  xun: [57, 9, 37, 42, 25, 21, 27, 18],   // 巽小畜家人益无妄噬嗑颐蛊
  li: [30, 56, 50, 64, 4, 59, 6, 13],    // 离旅鼎未济蒙涣讼同人
  kun: [2, 24, 19, 11, 34, 43, 5, 8],    // 坤复临泰大壮夬需比
  dui: [58, 47, 45, 31, 39, 15, 62, 54]  // 兑困萃咸蹇谦小过归妹
};

// 八宫八阶名称及世应爻位对应
export const PALACE_RANKS = [
  { rank: "本宫纯卦", shi: 6, ying: 3, isChun: true, isYouHun: false, isGuiHun: false },
  { rank: "一世卦", shi: 1, ying: 4, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "二世卦", shi: 2, ying: 5, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "三世卦", shi: 3, ying: 6, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "四世卦", shi: 4, ying: 1, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "五世卦", shi: 5, ying: 2, isChun: false, isYouHun: false, isGuiHun: false },
  { rank: "游魂卦", shi: 4, ying: 1, isChun: false, isYouHun: true, isGuiHun: false },
  { rank: "归魂卦", shi: 3, ying: 6, isChun: false, isYouHun: false, isGuiHun: true }
] as const;

// 十二辟卦（消息卦 · 阴阳消长时序）
export const XIAO_XI_GUA: Record<number, string> = {
  24: "子月·冬至 (一阳初生)",
  19: "丑月·大寒 (二阳临门)",
  11: "寅月·立春 (三阳开泰)",
  34: "卯月·春分 (四阳大壮)",
  43: "辰月·清明 (五阳决阴)",
  1: "巳月·立夏 (六阳纯阳)",
  44: "午月·夏至 (一阴初生)",
  33: "未月·大暑 (二阴潜退)",
  12: "申月·立秋 (三阴天地不交)",
  20: "酉月·秋分 (四阴风地观)",
  23: "戌月·霜降 (五阴剥落)",
  2: "亥月·立冬 (六阴纯阴)"
};

// 32 对偶定义 (文王卦序 两两相耦)
//
// 此处只保留结构真源。关系（覆/变）由 @hlw/core 的 pairRelationOf 从爻画推导，
// 描述文案由视图层结合卦名装配——历史上手写 relation + desc 两份字段曾产生
// 「pair14 描述误写中孚」一类错字，且与原型各维护一份真源。
export interface PairItem {
  pairIdx: number;
  firstId: number;
  secondId: number;
}

/** 文王卦序两两相耦：第 k 对即 (2k-1, 2k)。 */
export const WENWANG_PAIRS: PairItem[] = Array.from({ length: 32 }, (_, idx) => ({
  pairIdx: idx + 1,
  firstId: idx * 2 + 1,
  secondId: idx * 2 + 2
}));

/**
 * 少数卦对的人文旁注，仅用于卡片 tooltip。
 * 不是算法真源——关系判定一律走 pairRelationOf，改动此表不影响任何判定。
 */
export const PAIR_NOTES: Record<number, string> = {
  1: "六爻纯阳对纯阴，错卦之极致",
  15: "坎离为上下经分界，水火互对",
  31: "内实外虚与内虚外实，自综之错卦",
  32: "同时互为综卦与错卦，全易终于未济"
};

// 朱熹《上下经卦序歌》句段与对偶序号映射
export interface SongChunk {
  text: string;
  pairs: number[];
}

export const GUAXUGE_CHUNKS: { upper: SongChunk[]; lower: SongChunk[] } = {
  upper: [
    { text: "乾坤屯蒙需讼师", pairs: [1, 2, 3, 4] },
    { text: "比小畜兮履泰否", pairs: [4, 5, 6] },
    { text: "同人大有谦豫随", pairs: [7, 8, 9] },
    { text: "蛊临观兮噬嗑贲", pairs: [9, 10, 11] },
    { text: "剥复无妄大畜颐", pairs: [12, 13, 14] },
    { text: "大过坎离三十备", pairs: [14, 15] }
  ],
  lower: [
    { text: "咸恒遁兮及大壮", pairs: [16, 17] },
    { text: "晋与明夷家人睽", pairs: [18, 19] },
    { text: "蹇解损益夬姤萃", pairs: [20, 21, 22, 23] },
    { text: "升困井革鼎震继", pairs: [23, 24, 25, 26] },
    { text: "艮渐归妹丰旅巽", pairs: [26, 27, 28, 29] },
    { text: "兑涣节兮中孚至", pairs: [29, 30, 31] },
    { text: "小过既济兼未济", pairs: [31, 32] }
  ]
};

// 单卦完整象数元数据结构
export interface HexagramEnriched {
  id: number;
  slug: string;
  name: string;
  fullName: string;
  upper: string;
  lower: string;
  upperNature: string;
  lowerNature: string;
  keywords: string[];
  palace: string;
  palaceCode: string;
  wuxing: string;
  rank: string;
  shi: number;
  ying: number;
  isChun: boolean;
  isYouHun: boolean;
  isGuiHun: boolean;
  xiaoXi: string | null;
  pairIdx: number;
}
