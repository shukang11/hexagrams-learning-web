import {
  changedHexagramId,
  changingLinesFromValues,
  linesToHexagramId,
  assertLineValues,
  TRIGRAM_BY_BITS
} from "./hexagram";
import type { CastingResult, LinePos, LineValue } from "./types";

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

// ---------- 数字起卦（梅花易数·二数法） ----------

/** 先天八卦数 → 爻值（初爻→上爻，阳=7 阴=8）。数序：1乾 2兑 3离 4震 5巽 6坎 7艮 8坤。 */
function trigramNumberToBits(num: number): LineValue[] {
  // TRIGRAM_BY_BITS 索引 = 初爻*4+中爻*2+上爻；先天数 1乾→idx7 2兑→6 3离→5 4震→4 5巽→3 6坎→2 7艮→1 8坤→0
  const idx = 8 - num;
  const name = TRIGRAM_BY_BITS[idx];
  if (!name) {
    throw new Error(`先天数必须在 1..8，收到 ${num}`);
  }
  const bitValue = idx; // 0坤..7乾 即 3 bits 的十进制
  return [bitValue & 4 ? 7 : 8, bitValue & 2 ? 7 : 8, bitValue & 1 ? 7 : 8] as LineValue[];
}

/**
 * 数字起卦：心中默念两数，n1 取上卦（%8 余 0→8），n2 取下卦，动爻 = (n1+n2) % 6（余 0→6）。
 * 梅花易数正统：八卦用先天数（乾1兑2离3震4巽5坎6艮7坤8）。
 */
export function castByNumbers(n1: number, n2: number): CastingResult {
  if (!Number.isInteger(n1) || !Number.isInteger(n2) || n1 <= 0 || n2 <= 0) {
    throw new Error("两个数必须是正整数");
  }

  const upperNum = n1 % 8 === 0 ? 8 : n1 % 8;
  const lowerNum = n2 % 8 === 0 ? 8 : n2 % 8;
  const movingPos = (((n1 % 6) + (n2 % 6)) % 6) === 0 ? 6 : ((n1 % 6) + (n2 % 6)) % 6;

  const bits = [
    ...trigramNumberToBits(lowerNum),
    ...trigramNumberToBits(upperNum)
  ] as LineValue[];

  // 动爻位改为老阴/老阳（6/9）
  const targetIdx = movingPos - 1;
  const isYang = bits[targetIdx] === 7;
  bits[targetIdx] = isYang ? 9 : 6;

  const moving = [movingPos as LinePos];
  return {
    primaryHexagramId: linesToHexagramId(bits),
    changingLines: moving,
    changedHexagramId: changedHexagramId(bits, moving),
    source: "number",
    lines: bits
  };
}

// ---------- 时间起卦（梅花易数·年支法） ----------

const EARTHLY_BRANCH_ORDER: Record<string, number> = {
  子: 1,
  丑: 2,
  寅: 3,
  卯: 4,
  辰: 5,
  巳: 6,
  午: 7,
  未: 8,
  申: 9,
  酉: 10,
  戌: 11,
  亥: 12
};

/**
 * 时间起卦：以农历年月日时取数。
 * 上卦 = (年支序 + 农历月 + 农历日) % 8（余 0→8）
 * 下卦 = (年支序 + 农历月 + 农历日 + 时辰序) % 8
 * 动爻 = 总和 % 6（余 0→6）
 * 依赖 lunar-typescript（纯 TS，edge 兼容）。
 */
export async function castByTime(date: Date = new Date()): Promise<CastingResult> {
  // 动态加载：维持静态优先，非浏览器/bundle 才需注入；lunar-typescript 纯 TS 无 Node 依赖
  const { Solar } = await import("lunar-typescript") as typeof import("lunar-typescript");
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();

  const yearZhi = lunar.getYearInGanZhiExact().slice(-1); // 年支（子~亥）
  const yearNum = EARTHLY_BRANCH_ORDER[yearZhi] ?? 0;
  const monthNum = Math.abs(lunar.getMonth()); // 农历月（闰月取当月）
  const dayNum = lunar.getDay();
  const timeZhi = lunar.getTimeZhi();
  const timeNum = EARTHLY_BRANCH_ORDER[timeZhi] ?? 0;

  const upperSum = yearNum + monthNum + dayNum;
  const total = upperSum + timeNum;
  const upperNum = upperSum % 8 === 0 ? 8 : upperSum % 8;
  const lowerNum = total % 8 === 0 ? 8 : total % 8;
  const movingPos = total % 6 === 0 ? 6 : total % 6;

  const bits = [
    ...trigramNumberToBits(lowerNum),
    ...trigramNumberToBits(upperNum)
  ] as LineValue[];

  const targetIdx = movingPos - 1;
  const isYang = bits[targetIdx] === 7;
  bits[targetIdx] = isYang ? 9 : 6;

  const moving = [movingPos as LinePos];
  return {
    primaryHexagramId: linesToHexagramId(bits),
    changingLines: moving,
    changedHexagramId: changedHexagramId(bits, moving),
    source: "time",
    lines: bits
  };
}
