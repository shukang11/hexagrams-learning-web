import {
  branchChong,
  branchHe,
  branchOf,
  stemOf,
  type BranchName,
  type StemName,
  type WuXing,
} from "./ganzhi";
import { changedHexagramId, idToBaseLines, idToBits } from "./hexagram";
import { palaceRankOf, trigramNameOf } from "./dimensions";
import type { LinePos } from "./types";

export const LIU_SHEN_NAMES = ["青龙", "朱雀", "勾陈", "螻蛇", "白虎", "玄武"] as const;
export type LiuShenName = (typeof LIU_SHEN_NAMES)[number];

const START_AT: { [K in StemName]: number } = {
  甲: 0,
  乙: 0,
  丙: 1,
  丁: 1,
  戊: 2,
  己: 3,
  庚: 4,
  辛: 4,
  壬: 5,
  癸: 5,
};

export function liuShen(dayStem: string): readonly LiuShenName[] {
  const start = START_AT[stemOf(dayStem).name];
  return [...LIU_SHEN_NAMES.slice(start), ...LIU_SHEN_NAMES.slice(0, start)];
}

type TrigramName = "乾" | "坤" | "艮" | "兑" | "坎" | "离" | "震" | "巽";

const INNER_STEM: { [K in TrigramName]: StemName } = {
  乾: "甲",
  坤: "乙",
  艮: "丙",
  兑: "丁",
  坎: "戊",
  离: "己",
  震: "庚",
  巽: "辛",
};

const QIAN_ZHEN: readonly BranchName[] = ["子", "寅", "辰", "午", "申", "戌"];

const BRANCHES: { [K in TrigramName]: readonly BranchName[] } = {
  乾: QIAN_ZHEN,
  坤: ["未", "巳", "卯", "丑", "亥", "酉"],
  艮: ["辰", "午", "申", "戌", "子", "寅"],
  兑: ["巳", "卯", "丑", "亥", "酉", "未"],
  坎: ["寅", "辰", "午", "申", "戌", "子"],
  离: ["卯", "丑", "亥", "酉", "未", "巳"],
  震: QIAN_ZHEN,
  巽: ["丑", "亥", "酉", "未", "巳", "卯"],
};

const SHENG: readonly (readonly [WuXing, WuXing])[] = [
  ["木", "火"],
  ["火", "土"],
  ["土", "金"],
  ["金", "水"],
  ["水", "木"],
];

const KE: readonly (readonly [WuXing, WuXing])[] = [
  ["木", "土"],
  ["土", "水"],
  ["水", "火"],
  ["火", "金"],
  ["金", "木"],
];

function trigramOf(bits: number[]): TrigramName {
  const name = trigramNameOf(bits);
  if (!Object.hasOwn(INNER_STEM, name)) {
    throw new Error(`未知八卦：${name}`);
  }
  return name as TrigramName;
}

function stemFor(trigram: TrigramName, outer: boolean): StemName {
  if (outer && trigram === "乾") return "壬";
  if (outer && trigram === "坤") return "癸";
  return INNER_STEM[trigram];
}

export interface NaJiaLine {
  stem: StemName;
  branch: BranchName;
  name: string;
}

export function naJia(hexagramId: number): readonly NaJiaLine[] {
  const bits = idToBits(hexagramId);
  const lower = trigramOf(bits.slice(0, 3));
  const upper = trigramOf(bits.slice(3, 6));
  const innerStem = stemFor(lower, false);
  const outerStem = stemFor(upper, true);
  const branches = [...BRANCHES[lower].slice(0, 3), ...BRANCHES[upper].slice(3)];
  const stems = [innerStem, innerStem, innerStem, outerStem, outerStem, outerStem];
  return stems.map((stem, index) => {
    const branch = branches[index]!;
    return { stem, branch, name: stem + branch };
  });
}

export type LiuQinName = "父母" | "子孙" | "官鬼" | "妻财" | "兄弟";

function pairHolds(
  table: readonly (readonly [WuXing, WuXing])[],
  first: string,
  second: string,
): boolean {
  return table.some(([from, to]) => from === first && to === second);
}

function kinOf(palace: string, other: WuXing): LiuQinName {
  if (palace === other) return "兄弟";
  if (pairHolds(SHENG, other, palace)) return "父母";
  if (pairHolds(SHENG, palace, other)) return "子孙";
  if (pairHolds(KE, other, palace)) return "官鬼";
  if (pairHolds(KE, palace, other)) return "妻财";
  throw new Error(`无法配六亲：${palace} 与 ${other}`);
}

export function liuQin(
  hexagramId: number,
  changingLines?: readonly LinePos[],
): readonly LiuQinName[] {
  const original = naJia(hexagramId);
  const palace = palaceRankOf(hexagramId)?.palaceElement;
  if (palace == null) {
    throw new Error("卦没有宫五行");
  }
  const moving = new Set(changingLines ?? []);
  const changed =
    moving.size === 0
      ? original
      : naJia(changedHexagramId(idToBaseLines(hexagramId), [...moving]));
  return original.map((line, index) => {
    const pos = (index + 1) as LinePos;
    const used = moving.has(pos) ? changed[index]! : line;
    return kinOf(palace, branchOf(used.branch).wuXing);
  });
}

export type LiuChongHeResult = "六冲" | "六合" | "都不是";

const LINE_PAIRS = [
  [0, 3],
  [1, 4],
  [2, 5],
] as const;

export function liuChongHe(hexagramId: number): LiuChongHeResult {
  const lines = naJia(hexagramId);
  const chong = LINE_PAIRS.every(([left, right]) =>
    branchChong(lines[left]!.branch, lines[right]!.branch),
  );
  const he = LINE_PAIRS.every(([left, right]) => branchHe(lines[left]!.branch, lines[right]!.branch));
  if (chong && he) throw new Error("六冲与六合不能同时成立");
  if (chong) return "六冲";
  if (he) return "六合";
  return "都不是";
}
