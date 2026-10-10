// @hlw/web-shared — gua 索引静态数据（原 apps/web lib，已单真源）
//
// 卦索引页（/gua）的**展示层**数据：文王对偶结构、人文旁注、卦序歌文案与视图模型。
//
// 象数与推导一律走 @hlw/core —— 八卦象数、八宫宿位/八阶/世应、十二辟卦均由其推导。
// 本文件不持有任何对照表。契约：docs/topics/knowledge-model/hexagram-dimensions.md
// 「严禁手工重复搬运八卦象数与生克常数」。

/** 32 对偶定义（文王卦序两两相耦）。 */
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

/** 朱熹《上下经卦序歌》句段与对偶序号映射。 */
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

/**
 * 卦索引页的视图模型：data（gua/ 真源）+ core 推导出的象数维度。
 * 由 `apps/web` 的 `buildGuaIndexModel` 装配一次，供各视图组件消费。
 */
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
