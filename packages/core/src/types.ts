export type LineValue = 6 | 7 | 8 | 9;
export type LinePos = 1 | 2 | 3 | 4 | 5 | 6;

export interface HexagramSummary {
  id: number;
  slug: string;
  name: string;
  upperTrigram: string;
  lowerTrigram: string;
  keywords: string[];
}

export interface TrigramCategories {
  [key: string]: string;
}

/** 八卦象意（乾/坤/震/巽/坎/离/艮/兑），源 gua/02_八卦/*.md → from-gua 生成 */
export interface TrigramSymbol {
  name: string;
  /** 自然（天/地/雷/风/水/火/山/泽） */
  nature: string;
  /** 五行 */
  wuxing: string;
  /** 方位（后天） */
  direction: string;
  /** 家人 */
  family: string;
  /** 爻性（三阳/三阴…） */
  yaoxing: string;
  /** 核心象义 */
  symbols: string[];
  /** 类象扩展（人物/事务/事物/身体/心理…） */
  categories: TrigramCategories;
}

export interface HexagramDetail extends HexagramSummary {
  wuxing?: string;
  cluster?: string;
  dependsOn?: string[];
  relatedTo?: string[];
  guaci: string;
  yaoci: string[];
  tuan?: string;
  xiang?: string;
  essence?: string[];
  symbolism?: string[];
  divinationNote?: string[];
  misconceptions?: string[];
  examples?: string[];
  notes?: string;
}

export type CastingSource = "random" | "manual" | "number" | "time";

export interface CastingInput {
  mode: CastingSource;
  lines?: LineValue[];
}

export interface CastingResult {
  primaryHexagramId: number;
  changingLines: LinePos[];
  changedHexagramId: number;
  source: CastingSource;
  lines: LineValue[];
}

export interface SharePayload {
  h: number;
  m: LinePos[];
  src: CastingSource;
  /** 复现协议版本（缺省 1）。派生逻辑升级时 bump，旧链接按旧版本还原。 */
  v?: number;
}
