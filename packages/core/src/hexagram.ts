import type { LinePos, LineValue } from "./types";
import { WENWANG_BITS, WENWANG_TAG_TO_ID } from "./wenwang-bits";

const YIN_VALUES = new Set<LineValue>([6, 8]);
const YANG_VALUES = new Set<LineValue>([7, 9]);

// 先天八卦：索引 = (初爻)*4 + (中爻)*2 + (上爻)*1（初爻为最高位）。
// 000坤 001艮 010坎 011巽 100震 101离 110兑 111乾
export const TRIGRAM_BY_BITS = ["坤", "艮", "坎", "巽", "震", "离", "兑", "乾"] as const;

function trigramIndex(bits3: number[]): number {
  return bits3[0]! * 4 + bits3[1]! * 2 + bits3[2]!;
}

/**
 * 爻值 → 阴阳。只分阴阳，不看老少（6/8 皆为阴，7/9 皆为阳）。
 *
 * 这两条判定此前在 `HexagramFigure.astro`、`scripts/start/hexagram-pair-preview.ts`、
 * `scripts/start/coin-cast.ts`、`scripts/result/index.ts` 各写了一遍
 * （`value === 7 || value === 9`），任何一处改动都要同步四处。收敛到此处为唯一真源。
 */
export function isYangLine(value: LineValue): boolean {
  return YANG_VALUES.has(value);
}

/** 爻值是否属阴（6 老阴 / 8 少阴）。与 `isYangLine` 互补且全量覆盖 6/7/8/9。 */
export function isYinLine(value: LineValue): boolean {
  return YIN_VALUES.has(value);
}

/**
 * 爻是否为动爻（老阳 9 / 老阴 6）。
 * 爻题（`lineTitle`）讲阴阳、本函数讲动不动，二者正交：老阳与少阳同为「九」但只有前者动。
 */
export function isMovingLine(value: LineValue): boolean {
  return value === 6 || value === 9;
}

/**
 * 变卦爻值：动爻翻转（老阳 9→少阳 7、老阴 6→少阴 8），静爻保持原值。
 *
 * 注意与 `applyChanges`（按爻位翻转 bits）的分工：本函数按**爻值**翻转，
 * 供渲染「变卦排盘」时逐爻取形用；不涉及卦序换算。
 */
export function changedLineValue(value: LineValue): LineValue {
  if (value === 9) return 8;
  if (value === 6) return 7;
  return value;
}

export function assertLineValues(lines: LineValue[]): void {
  if (lines.length !== 6) {
    throw new Error("六爻必须恰好 6 条");
  }
  for (const line of lines) {
    if (!YIN_VALUES.has(line) && !YANG_VALUES.has(line)) {
      throw new Error("爻值必须是 6/7/8/9");
    }
  }
}

export function normalizeChangingLines(lines: number[]): LinePos[] {
  const uniq = [...new Set(lines)]
    .map((line) => Number(line))
    .filter((line) => Number.isInteger(line) && line >= 1 && line <= 6)
    .sort((a, b) => a - b) as LinePos[];
  return uniq;
}

/** 六爻位置字（初、二、三、四、五、上）。 */
const LINE_POS_CHARS = ["初", "二", "三", "四", "五", "上"] as const;

/**
 * 爻题（爻的规范称呼）：初九 / 六二 / 上六 …
 * 与 gua/ 爻辞条目前缀同名，界面不得自行拼装（见 DESIGN.md §4.4 术语表）。
 *
 * 读法：初爻与上爻的位置字**前置**（初九 / 上六），中间四爻**后置**（九二 / 六五）。
 */
export function lineTitle(value: LineValue, pos: LinePos): string {
  const yinYang = YANG_VALUES.has(value) ? "九" : "六";
  const posChar = LINE_POS_CHARS[pos - 1]!;
  return pos === 1 || pos === 6 ? `${posChar}${yinYang}` : `${yinYang}${posChar}`;
}

/** 爻位名（初爻 / 二爻 / … / 上爻）。与爻题（初九/六二）不同：只讲位置，不论阴阳。 */
export function linePosName(pos: LinePos): string {
  return `${LINE_POS_CHARS[pos - 1]!}爻`;
}

/**
 * 爻位本身的阴阳属性：初三五为阳位（奇位），二四上为阴位（偶位）。
 *
 * 与爻自身的阴阳正交：爻位讲「这个位置归谁」，爻讲「来的是谁」，两者相符才叫当位。
 * 位属单独导出，是因为界面要能说出「二位是阴位」这类依据，而不只是给出对错。
 */
export function isYangPosition(pos: LinePos): boolean {
  return pos % 2 === 1;
}

/**
 * 爻位是否当位（得正）：阳爻居阳位、阴爻居阴位。
 * 只分阴阳，不看老少（6/8 皆为阴，7/9 皆为阳）。
 */
export function isLineDangWei(value: LineValue, pos: LinePos): boolean {
  return isYangLine(value) === isYangPosition(pos);
}

export function isLineZhong(pos: LinePos): boolean {
  return pos === 2 || pos === 5;
}

export function isLineZhongZheng(value: LineValue, pos: LinePos): boolean {
  return isLineZhong(pos) && isLineDangWei(value, pos);
}

/**
 * 卦符（Unicode「易经六爻符号」U+4DC0..U+4DFF）。
 * 该区段按**文王卦序**排列（U+4DC0 = 乾），故可直接由卦序 id 推导。
 * 非法卦序返回空串，由调用方决定降级表现。
 */
export function hexagramSymbol(id: number): string {
  if (!Number.isInteger(id) || id < 1 || id > 64) return "";
  return String.fromCodePoint(0x4dc0 + (id - 1));
}

export function linesToBits(lines: LineValue[]): number[] {
  assertLineValues(lines);
  return lines.map((line) => (YANG_VALUES.has(line) ? 1 : 0));
}

/** 6 bits（初爻→上爻）→ 文王卦序 id。查 WENWANG_BITS 反查表。 */
export function bitsToId(bits: number[]): number {
  if (bits.length !== 6) {
    throw new Error("bits 长度必须是 6");
  }
  if (bits.some((b) => b !== 0 && b !== 1)) {
    throw new Error("bits 必须是 0/1");
  }
  // 下卦 = bits[0..2]（初二三），上卦 = bits[3..5]（四五上）
  const lowerIdx = trigramIndex(bits.slice(0, 3));
  const upperIdx = trigramIndex(bits.slice(3, 6));
  const tag = `${TRIGRAM_BY_BITS[upperIdx]}${TRIGRAM_BY_BITS[lowerIdx]}`;
  const id = WENWANG_TAG_TO_ID[tag];
  if (!id) {
    throw new Error(`未知上下卦组合: ${tag} (bits=${bits.join("")})`);
  }
  return id;
}

/** 文王卦序 id → 6 bits（初爻→上爻）。 */
export function idToBits(id: number): number[] {
  if (!Number.isInteger(id) || id < 1 || id > 64) {
    throw new Error("卦序必须在 1..64");
  }
  return [...WENWANG_BITS[id - 1]!];
}

export function idToBaseLines(id: number): LineValue[] {
  return idToBits(id).map((bit) => (bit ? 7 : 8));
}

export function changingLinesFromValues(lines: LineValue[]): LinePos[] {
  assertLineValues(lines);
  return lines
    .map((line, index) => ({ line, pos: (index + 1) as LinePos }))
    .filter(({ line }) => line === 6 || line === 9)
    .map(({ pos }) => pos);
}

export function applyChanges(bits: number[], changingLines: LinePos[]): number[] {
  const result = [...bits];
  for (const linePos of normalizeChangingLines(changingLines)) {
    const idx = linePos - 1;
    result[idx] = result[idx] ? 0 : 1;
  }
  return result;
}

export function linesToHexagramId(lines: LineValue[]): number {
  return bitsToId(linesToBits(lines));
}

export function changedHexagramId(lines: LineValue[], changingLines: LinePos[]): number {
  const bits = linesToBits(lines);
  const changed = applyChanges(bits, changingLines);
  return bitsToId(changed);
}

export function linesToTrigrams(lines: LineValue[]): { lower: string; upper: string } {
  const bits = linesToBits(lines);
  const lowerIdx = trigramIndex(bits.slice(0, 3));
  const upperIdx = trigramIndex(bits.slice(3, 6));
  return {
    lower: TRIGRAM_BY_BITS[lowerIdx],
    upper: TRIGRAM_BY_BITS[upperIdx]
  };
}
