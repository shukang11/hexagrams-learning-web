import {
  changedHexagramId,
  changingLinesFromValues,
  linesToHexagramId,
  assertLineValues
} from "./hexagram";
import type { CastingResult, LineValue } from "./types";

function randomCoin(randomFn: () => number): 2 | 3 {
  const value = randomFn();
  if (value < 0 || value >= 1 || Number.isNaN(value)) {
    throw new Error("randomFn 需要返回 [0,1) 之间的数字");
  }
  return value < 0.5 ? 2 : 3;
}

function randomLineValue(randomFn: () => number): LineValue {
  const value = randomCoin(randomFn) + randomCoin(randomFn) + randomCoin(randomFn);
  return value as LineValue;
}

export function castRandom(randomFn: () => number = Math.random): CastingResult {
  const lines: LineValue[] = [0, 1, 2, 3, 4, 5].map(() => randomLineValue(randomFn));
  const moving = changingLinesFromValues(lines);
  return {
    primaryHexagramId: linesToHexagramId(lines),
    changingLines: moving,
    changedHexagramId: changedHexagramId(lines, moving),
    source: "random",
    lines
  };
}

export function castManual(lines: LineValue[]): CastingResult {
  assertLineValues(lines);
  const moving = changingLinesFromValues(lines);
  return {
    primaryHexagramId: linesToHexagramId(lines),
    changingLines: moving,
    changedHexagramId: changedHexagramId(lines, moving),
    source: "manual",
    lines
  };
}
