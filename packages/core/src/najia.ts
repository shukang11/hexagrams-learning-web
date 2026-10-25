import { stemOf, type StemName } from "./ganzhi";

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
