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
export interface PairItem {
  pairIdx: number;
  firstId: number;
  secondId: number;
  relation: "覆" | "变";
  desc: string;
}

export const WENWANG_PAIRS: PairItem[] = [
  { pairIdx: 1, firstId: 1, secondId: 2, relation: "变", desc: "乾纯阳，坤纯阴（六爻全反）" },
  { pairIdx: 2, firstId: 3, secondId: 4, relation: "覆", desc: "屯倒转为蒙（水雷屯/山水蒙）" },
  { pairIdx: 3, firstId: 5, secondId: 6, relation: "覆", desc: "需倒转为讼（水天需/天水讼）" },
  { pairIdx: 4, firstId: 7, secondId: 8, relation: "覆", desc: "师倒转为比（地水师/水地比）" },
  { pairIdx: 5, firstId: 9, secondId: 10, relation: "覆", desc: "小畜倒转为履（风天小畜/天泽履）" },
  { pairIdx: 6, firstId: 11, secondId: 12, relation: "覆", desc: "泰倒转为否（地天泰/天地否）" },
  { pairIdx: 7, firstId: 13, secondId: 14, relation: "覆", desc: "同人倒转为大有（天火同人/火天大有）" },
  { pairIdx: 8, firstId: 15, secondId: 16, relation: "覆", desc: "谦倒转为豫（地山谦/雷地豫）" },
  { pairIdx: 9, firstId: 17, secondId: 18, relation: "覆", desc: "随倒转为蛊（泽雷随/山风蛊）" },
  { pairIdx: 10, firstId: 19, secondId: 20, relation: "覆", desc: "临倒转为观（地泽临/风地观）" },
  { pairIdx: 11, firstId: 21, secondId: 22, relation: "覆", desc: "噬嗑倒转为贲（火雷噬嗑/山火贲）" },
  { pairIdx: 12, firstId: 23, secondId: 24, relation: "覆", desc: "剥倒转为复（山地剥/地雷复）" },
  { pairIdx: 13, firstId: 25, secondId: 26, relation: "覆", desc: "无妄倒转为大畜（天雷无妄/山天大畜）" },
  { pairIdx: 14, firstId: 27, secondId: 28, relation: "变", desc: "颐中孚对变（颐变大过，六爻皆变）" },
  { pairIdx: 15, firstId: 29, secondId: 30, relation: "变", desc: "坎离对变（水火互对，上下经界）" },
  { pairIdx: 16, firstId: 31, secondId: 32, relation: "覆", desc: "咸倒转为恒（泽山咸/雷风恒，下经开端）" },
  { pairIdx: 17, firstId: 33, secondId: 34, relation: "覆", desc: "遁倒转为大壮（天山遁/雷天大壮）" },
  { pairIdx: 18, firstId: 35, secondId: 36, relation: "覆", desc: "晋倒转为明夷（火地晋/地火明夷）" },
  { pairIdx: 19, firstId: 37, secondId: 38, relation: "覆", desc: "家人倒转为睽（风火家人/火泽睽）" },
  { pairIdx: 20, firstId: 39, secondId: 40, relation: "覆", desc: "蹇倒转为解（水山蹇/雷水解）" },
  { pairIdx: 21, firstId: 41, secondId: 42, relation: "覆", desc: "损倒转为益（山泽损/风雷益）" },
  { pairIdx: 22, firstId: 43, secondId: 44, relation: "覆", desc: "夬倒转为姤（泽天夬/天风姤）" },
  { pairIdx: 23, firstId: 45, secondId: 46, relation: "覆", desc: "萃倒转为升（泽地萃/地风升）" },
  { pairIdx: 24, firstId: 47, secondId: 48, relation: "覆", desc: "困倒转为井（泽水困/水风井）" },
  { pairIdx: 25, firstId: 49, secondId: 50, relation: "覆", desc: "革倒转为鼎（泽火革/火风鼎）" },
  { pairIdx: 26, firstId: 51, secondId: 52, relation: "覆", desc: "震倒转为艮（震雷/艮山，体覆相错）" },
  { pairIdx: 27, firstId: 53, secondId: 54, relation: "覆", desc: "渐倒转为归妹（风山渐/雷泽归妹）" },
  { pairIdx: 28, firstId: 55, secondId: 56, relation: "覆", desc: "丰倒转为旅（雷火丰/火山旅）" },
  { pairIdx: 29, firstId: 57, secondId: 58, relation: "覆", desc: "巽倒转为兑（巽风/兑泽，体覆相错）" },
  { pairIdx: 30, firstId: 59, secondId: 60, relation: "覆", desc: "涣倒转为节（风水涣/水泽节）" },
  { pairIdx: 31, firstId: 61, secondId: 62, relation: "变", desc: "中孚小过对变（内实外虚与内虚外实）" },
  { pairIdx: 32, firstId: 63, secondId: 64, relation: "覆", desc: "既济倒转为未济（水火既济/火水未济）" }
];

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
