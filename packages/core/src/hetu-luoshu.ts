import { TRIGRAM_NAMES } from "./dimensions";
import type { WuXing } from "./ganzhi";

type TrigramName = (typeof TRIGRAM_NAMES)[number];

export interface HeTuPair {
  numbers: readonly [number, number];
  wuXing: WuXing;
}

export const HE_TU: readonly HeTuPair[] = [
  { numbers: [1, 6], wuXing: "水" },
  { numbers: [2, 7], wuXing: "火" },
  { numbers: [3, 8], wuXing: "木" },
  { numbers: [4, 9], wuXing: "金" },
  { numbers: [5, 10], wuXing: "土" },
];

const HE_TU_BY_NUMBER = new Map<number, HeTuPair>(
  HE_TU.flatMap((row) => [
    [row.numbers[0], row] as const,
    [row.numbers[1], row] as const,
  ]),
);

export function heTuOf(number: number): HeTuPair {
  const row = HE_TU_BY_NUMBER.get(number);
  if (!Number.isInteger(number) || !row) {
    throw new Error(`河图数必须在 1..10，收到 ${number}`);
  }
  return row;
}

export interface LuoShuCell {
  number: number;
  direction: "北" | "西南" | "东" | "东南" | "中" | "西北" | "西" | "东北" | "南";
  trigram: TrigramName | null;
}

// 洛书数不是先天八卦数。这里的 1 是坎，先天数 1 是乾，所以不能调用 trigramNameByNumber。
export const LUO_SHU: readonly LuoShuCell[] = [
  { number: 1, direction: "北", trigram: "坎" },
  { number: 2, direction: "西南", trigram: "坤" },
  { number: 3, direction: "东", trigram: "震" },
  { number: 4, direction: "东南", trigram: "巽" },
  { number: 5, direction: "中", trigram: null },
  { number: 6, direction: "西北", trigram: "乾" },
  { number: 7, direction: "西", trigram: "兑" },
  { number: 8, direction: "东北", trigram: "艮" },
  { number: 9, direction: "南", trigram: "离" },
];

const LUO_SHU_BY_NUMBER = new Map<number, LuoShuCell>(LUO_SHU.map((cell) => [cell.number, cell]));

export function luoShuOf(number: number): LuoShuCell {
  const cell = LUO_SHU_BY_NUMBER.get(number);
  if (!Number.isInteger(number) || !cell) {
    throw new Error(`洛书数必须在 1..9，收到 ${number}`);
  }
  return cell;
}
