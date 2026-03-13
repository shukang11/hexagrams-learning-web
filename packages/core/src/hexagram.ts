import type { LinePos, LineValue } from "./types";

const YIN_VALUES = new Set<LineValue>([6, 8]);
const YANG_VALUES = new Set<LineValue>([7, 9]);

const TRIGRAM_BY_BITS = ["坤", "艮", "坎", "巽", "震", "离", "兑", "乾"] as const;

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

export function linesToBits(lines: LineValue[]): number[] {
  assertLineValues(lines);
  return lines.map((line) => (YANG_VALUES.has(line) ? 1 : 0));
}

export function bitsToId(bits: number[]): number {
  if (bits.length !== 6) {
    throw new Error("bits 长度必须是 6");
  }
  const value = bits.reduce((acc, bit, idx) => acc + (bit ? 1 << idx : 0), 0);
  return value + 1;
}

export function idToBits(id: number): number[] {
  if (!Number.isInteger(id) || id < 1 || id > 64) {
    throw new Error("卦序必须在 1..64");
  }
  const value = id - 1;
  return [0, 1, 2, 3, 4, 5].map((shift) => ((value >> shift) & 1) as 0 | 1);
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
  const lowerIdx = bits[0] + bits[1] * 2 + bits[2] * 4;
  const upperIdx = bits[3] + bits[4] * 2 + bits[5] * 4;
  return {
    lower: TRIGRAM_BY_BITS[lowerIdx],
    upper: TRIGRAM_BY_BITS[upperIdx]
  };
}
