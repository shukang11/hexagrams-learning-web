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
 * 爻位是否当位（得正）：阳爻居初三五（奇位）、阴爻居二四上（偶位）。
 * 只分阴阳，不看老少（6/8 皆为阴，7/9 皆为阳）。
 */
export function isLineDangWei(value: LineValue, pos: LinePos): boolean {
  return YANG_VALUES.has(value) === (pos % 2 === 1);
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
