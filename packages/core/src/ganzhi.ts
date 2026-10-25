export const STEM_NAMES = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export type StemName = (typeof STEM_NAMES)[number];

export const BRANCH_NAMES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export type BranchName = (typeof BRANCH_NAMES)[number];

export type YinYang = "阳" | "阴";
export type WuXing = "木" | "火" | "土" | "金" | "水";
export type Direction = "北" | "南" | "东" | "西" | "东北" | "东南" | "西南" | "西北";
export type Season = "春" | "夏" | "秋" | "冬";

export interface StemRecord {
  name: StemName;
  yinYang: YinYang;
  wuXing: WuXing;
}

export interface BranchRecord {
  name: BranchName;
  yinYang: YinYang;
  wuXing: WuXing;
  direction: Direction;
  season: Season;
}

type StemAttrs = Pick<StemRecord, "yinYang" | "wuXing">;
type BranchAttrs = Omit<BranchRecord, "name">;

const STEM_ATTRS: { [K in StemName]: StemAttrs } = {
  甲: { yinYang: "阳", wuXing: "木" },
  乙: { yinYang: "阴", wuXing: "木" },
  丙: { yinYang: "阳", wuXing: "火" },
  丁: { yinYang: "阴", wuXing: "火" },
  戊: { yinYang: "阳", wuXing: "土" },
  己: { yinYang: "阴", wuXing: "土" },
  庚: { yinYang: "阳", wuXing: "金" },
  辛: { yinYang: "阴", wuXing: "金" },
  壬: { yinYang: "阳", wuXing: "水" },
  癸: { yinYang: "阴", wuXing: "水" },
};

const BRANCH_ATTRS: { [K in BranchName]: BranchAttrs } = {
  子: { yinYang: "阳", wuXing: "水", direction: "北", season: "冬" },
  丑: { yinYang: "阴", wuXing: "土", direction: "东北", season: "冬" },
  寅: { yinYang: "阳", wuXing: "木", direction: "东北", season: "春" },
  卯: { yinYang: "阴", wuXing: "木", direction: "东", season: "春" },
  辰: { yinYang: "阳", wuXing: "土", direction: "东南", season: "春" },
  巳: { yinYang: "阴", wuXing: "火", direction: "东南", season: "夏" },
  午: { yinYang: "阳", wuXing: "火", direction: "南", season: "夏" },
  未: { yinYang: "阴", wuXing: "土", direction: "西南", season: "夏" },
  申: { yinYang: "阳", wuXing: "金", direction: "西南", season: "秋" },
  酉: { yinYang: "阴", wuXing: "金", direction: "西", season: "秋" },
  戌: { yinYang: "阳", wuXing: "土", direction: "西北", season: "秋" },
  亥: { yinYang: "阴", wuXing: "水", direction: "西北", season: "冬" },
};

function isListed<T extends string>(list: readonly T[], name: string): name is T {
  return list.some((item) => item === name);
}

export function stemOf(name: string): StemRecord {
  if (!isListed(STEM_NAMES, name)) {
    throw new Error(`未知天干：${name}`);
  }
  const attrs = STEM_ATTRS[name];
  return { name, yinYang: attrs.yinYang, wuXing: attrs.wuXing };
}

export function branchOf(name: string): BranchRecord {
  if (!isListed(BRANCH_NAMES, name)) {
    throw new Error(`未知地支：${name}`);
  }
  const attrs = BRANCH_ATTRS[name];
  return {
    name,
    yinYang: attrs.yinYang,
    wuXing: attrs.wuXing,
    direction: attrs.direction,
    season: attrs.season,
  };
}

export interface SexagenaryPair {
  index: number;
  stem: StemName;
  branch: BranchName;
  name: string;
}

const SEXAGENARY_COUNT = 60;

function pairAt(index: number): SexagenaryPair {
  const stem = STEM_NAMES[index % 10]!;
  const branch = BRANCH_NAMES[index % 12]!;
  return { index, stem, branch, name: stem + branch };
}

export function sexagenaryAt(index: number): SexagenaryPair {
  if (!Number.isInteger(index) || index < 0 || index >= SEXAGENARY_COUNT) {
    throw new Error(`甲子序必须在 0..59，收到 ${index}`);
  }
  return pairAt(index);
}

export function sexagenaryOf(stem: string, branch: string): SexagenaryPair {
  for (let index = 0; index < SEXAGENARY_COUNT; index += 1) {
    const pair = pairAt(index);
    if (pair.stem === stem && pair.branch === branch) return pair;
  }
  throw new Error(`不是一甲子：${stem}${branch}`);
}

export function xunKong(stem: string, branch: string): readonly [BranchName, BranchName] {
  const start = Math.floor(sexagenaryOf(stem, branch).index / 10) * 10;
  const present = new Set<BranchName>();
  for (let cursor = start; cursor < start + 10; cursor += 1) {
    present.add(pairAt(cursor).branch);
  }
  const missing = BRANCH_NAMES.filter((name) => !present.has(name));
  return [missing[0]!, missing[1]!];
}

type BranchTarget = { [K in BranchName]: BranchName };

const CHONG_TARGET: BranchTarget = {
  子: "午",
  丑: "未",
  寅: "申",
  卯: "酉",
  辰: "戌",
  巳: "亥",
  午: "子",
  未: "丑",
  申: "寅",
  酉: "卯",
  戌: "辰",
  亥: "巳",
};

const HE_TARGET: BranchTarget = {
  子: "丑",
  丑: "子",
  寅: "亥",
  卯: "戌",
  辰: "酉",
  巳: "申",
  午: "未",
  未: "午",
  申: "巳",
  酉: "辰",
  戌: "卯",
  亥: "寅",
};

const HAI_TARGET: BranchTarget = {
  子: "未",
  丑: "午",
  寅: "巳",
  卯: "辰",
  辰: "卯",
  巳: "寅",
  午: "丑",
  未: "子",
  申: "亥",
  酉: "戌",
  戌: "酉",
  亥: "申",
};

const XING_TARGET: BranchTarget = {
  子: "卯",
  丑: "戌",
  寅: "巳",
  卯: "子",
  辰: "辰",
  巳: "申",
  午: "午",
  未: "丑",
  申: "寅",
  酉: "酉",
  戌: "未",
  亥: "亥",
};

function branchHits(targetOf: BranchTarget, a: string, b: string): boolean {
  const left = branchOf(a).name;
  const right = branchOf(b).name;
  return targetOf[left] === right;
}

export function branchChong(a: string, b: string): boolean {
  return branchHits(CHONG_TARGET, a, b);
}

export function branchHe(a: string, b: string): boolean {
  return branchHits(HE_TARGET, a, b);
}

export function branchHai(a: string, b: string): boolean {
  return branchHits(HAI_TARGET, a, b);
}

export function branchXing(a: string, b: string): boolean {
  return branchHits(XING_TARGET, a, b);
}
