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

/**
 * 先天八卦数 → `TRIGRAM_BY_BITS` 索引（初爻*4+中爻*2+上爻；1乾→7 2兑→6 3离→5
 * 4震→4 5巽→3 6坎→2 7艮→1 8坤→0）。「先天数 ↔ bits 索引」全仓库只在这一处换算。
 */
function trigramIndexByNumber(num: number): number {
  if (!Number.isInteger(num) || num < 1 || num > 8) {
    throw new Error(`先天数必须在 1..8，收到 ${num}`);
  }
  return 8 - num;
}

/**
 * 先天八卦数 → 卦名（乾1 兑2 离3 震4 巽5 坎6 艮7 坤8）。
 * 界面需要把取数明细里的 `upperNum` / `lowerNum` 显示成卦名时用它，
 * 不要在各页面另抄一份数组（八卦名称的唯一真源是 hexagram 的 `TRIGRAM_BY_BITS`）。
 */
export function trigramNameByNumber(num: number): string {
  return TRIGRAM_BY_BITS[trigramIndexByNumber(num)]!;
}

/** 先天八卦数 → 爻值（初爻→上爻，阳=7 阴=8）。数序：1乾 2兑 3离 4震 5巽 6坎 7艮 8坤。 */
function trigramNumberToBits(num: number): LineValue[] {
  const bitValue = trigramIndexByNumber(num); // 0坤..7乾 即 3 bits 的十进制
  return [bitValue & 4 ? 7 : 8, bitValue & 2 ? 7 : 8, bitValue & 1 ? 7 : 8] as LineValue[];
}

/**
 * 数字起卦的取数明细：把「数从何来」一并交给调用方，便于界面展示与用户核对。
 * 界面不得自行重算这些数值（象数运算的唯一归属地是 core）。
 */
export interface NumberCastingParams {
  /** 第一个数（取上卦） */
  n1: number;
  /** 第二个数（取下卦） */
  n2: number;
  /** n1 除以 8 的余数（0 表示余 0 → 取 8） */
  upperRemainder: number;
  /** 上卦先天数（1..8） */
  upperNum: number;
  /** n2 除以 8 的余数（0 表示余 0 → 取 8） */
  lowerRemainder: number;
  /** 下卦先天数（1..8） */
  lowerNum: number;
  /** 两数之和 */
  sum: number;
  /** 两数之和除以 6 的余数（0 表示余 0 → 取 6） */
  movingRemainder: number;
  /** 动爻位（1..6） */
  movingPos: LinePos;
}

/** 数字起卦结果：在通用起卦结果之外附带取数明细。 */
export interface NumberCastingResult extends CastingResult {
  source: "number";
  numberParams: NumberCastingParams;
}

/**
 * 数字起卦：心中默念两数，n1 取上卦（%8 余 0→8），n2 取下卦，动爻 = (n1+n2) % 6（余 0→6）。
 * 梅花易数正统：八卦用先天数（乾1兑2离3震4巽5坎6艮7坤8）。
 */
export function castByNumbers(n1: number, n2: number): NumberCastingResult {
  if (!Number.isInteger(n1) || !Number.isInteger(n2) || n1 <= 0 || n2 <= 0) {
    throw new Error("两个数必须是正整数");
  }

  const upperRemainder = n1 % 8;
  const lowerRemainder = n2 % 8;
  const upperNum = upperRemainder === 0 ? 8 : upperRemainder;
  const lowerNum = lowerRemainder === 0 ? 8 : lowerRemainder;
  const sumRemainder = (n1 + n2) % 6;
  const movingPos = sumRemainder === 0 ? 6 : sumRemainder;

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
    lines: bits,
    numberParams: {
      n1,
      n2,
      upperRemainder,
      upperNum,
      lowerRemainder,
      lowerNum,
      sum: n1 + n2,
      movingRemainder: sumRemainder,
      movingPos: movingPos as LinePos
    }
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
 * 时间起卦的取数明细：把「数从何来」一并交给调用方，便于界面展示与用户核对。
 * 界面不得自行重算这些数值（象数运算的唯一归属地是 core）。
 */
export interface TimeCastingParams {
  /** 年支（按立春分界的精确年支，如「午」） */
  yearZhi: string;
  /** 年支序（子=1 … 亥=12） */
  yearNum: number;
  /** 农历月（闰月取当月，1..12） */
  monthNum: number;
  /** 农历日（1..30） */
  dayNum: number;
  /** 时辰支（如「亥」） */
  timeZhi: string;
  /** 时辰支序（子=1 … 亥=12） */
  timeNum: number;
  /** 农历月中文（如「八」） */
  monthInChinese: string;
  /** 农历日中文（如「十六」） */
  dayInChinese: string;
  /** 上卦取数：年支序 + 农历月 + 农历日 */
  upperSum: number;
  /** upperSum 除以 8 的余数（0 表示余 0 → 取 8） */
  upperRemainder: number;
  /** 下卦与动爻取数：upperSum + 时辰支序 */
  total: number;
  /** total 除以 8 的余数（0 表示余 0 → 取 8） */
  lowerRemainder: number;
  /** total 除以 6 的余数（0 表示余 0 → 取 6） */
  movingRemainder: number;
  /** 上卦先天数（1..8） */
  upperNum: number;
  /** 下卦先天数（1..8） */
  lowerNum: number;
  /** 动爻位（1..6） */
  movingPos: LinePos;
}

/** 时间起卦结果：在通用起卦结果之外附带取数明细。 */
export interface TimeCastingResult extends CastingResult {
  source: "time";
  timeParams: TimeCastingParams;
}

/**
 * 时间起卦：以农历年月日时取数。
 * 上卦 = (年支序 + 农历月 + 农历日) % 8（余 0→8）
 * 下卦 = (年支序 + 农历月 + 农历日 + 时辰序) % 8
 * 动爻 = 总和 % 6（余 0→6）
 * 依赖 lunar-typescript（纯 TS，edge 兼容）。
 */
export async function castByTime(date: Date = new Date()): Promise<TimeCastingResult> {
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
  const upperRemainder = upperSum % 8;
  const lowerRemainder = total % 8;
  const movingRemainder = total % 6;
  const upperNum = upperRemainder === 0 ? 8 : upperRemainder;
  const lowerNum = lowerRemainder === 0 ? 8 : lowerRemainder;
  const movingPos = movingRemainder === 0 ? 6 : movingRemainder;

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
    lines: bits,
    timeParams: {
      yearZhi,
      yearNum,
      monthNum,
      dayNum,
      timeZhi,
      timeNum,
      monthInChinese: lunar.getMonthInChinese(),
      dayInChinese: lunar.getDayInChinese(),
      upperSum,
      upperRemainder,
      total,
      lowerRemainder,
      movingRemainder,
      upperNum,
      lowerNum,
      movingPos: movingPos as LinePos
    }
  };
}
