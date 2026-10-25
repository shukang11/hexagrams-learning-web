import { branchOf, xunKong, type BranchName, type StemName, type WuXing } from "./ganzhi";
import { changedHexagramId, isMovingLine, isYangLine, linesToHexagramId, assertLineValues } from "./hexagram";
import { palaceRankOf } from "./dimensions";
import { liuShen, naJia, type LiuShenName } from "./najia";
import { groupsAmong, hiddenStems, naYin, type BranchGroup, type HiddenStem } from "./stem-branch-tables";
import type { Pillar, ZhanShi } from "./zhan-shi";
import type { LinePos, LineValue } from "./types";

export type WangShuai = "旺" | "相" | "休" | "囚" | "死";
export type ElementRelation = "生" | "克" | "比和";

const GENERATES: { [K in WuXing]: WuXing } = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const CONTROLS: { [K in WuXing]: WuXing } = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

function wangShuai(month: WuXing, line: WuXing): WangShuai {
  if (month === line) return "旺";
  if (GENERATES[month] === line) return "相";
  if (GENERATES[line] === month) return "休";
  if (CONTROLS[line] === month) return "囚";
  return "死";
}

function elementRelation(changed: WuXing, shi: WuXing): ElementRelation {
  if (changed === shi) return "比和";
  if (GENERATES[changed] === shi || GENERATES[shi] === changed) return "生";
  return "克";
}

export interface ChangedLineFacts {
  stem: StemName;
  branch: BranchName;
  name: string;
  xunKong: boolean | null;
  wangShuai: WangShuai | null;
}

export interface CastLine {
  pos: LinePos;
  value: LineValue;
  yinYang: "阳" | "阴";
  moving: boolean;
  role: "世" | "应" | null;
  stem: StemName;
  branch: BranchName;
  name: string;
  wuXing: WuXing;
  hiddenStems: readonly HiddenStem[];
  naYin: string;
  naYinWuXing: WuXing;
  xunKong: boolean | null;
  wangShuai: WangShuai | null;
  liuShen: LiuShenName | null;
  changed: ChangedLineFacts | null;
}

export interface ShiDongRow {
  line: LinePos;
  changedBranch: BranchName;
  changedElement: WuXing;
  shiBranch: BranchName;
  shiElement: WuXing;
  relation: ElementRelation;
}

export interface CastSheet {
  month: Pillar | null;
  day: Pillar | null;
  hour: Pillar | null;
  animal: string | null;
  lines: readonly CastLine[];
  groups: readonly BranchGroup[];
  shiDong: readonly ShiDongRow[];
}

export function castSheet(lines: LineValue[], zhanShi: ZhanShi | null): CastSheet {
  assertLineValues(lines);
  const moving = lines.flatMap((value, index) => (isMovingLine(value) ? [(index + 1) as LinePos] : []));
  const primaryId = linesToHexagramId(lines);
  const changedId = changedHexagramId(lines, moving);
  const original = naJia(primaryId);
  const changedLines = naJia(changedId);
  const palace = palaceRankOf(primaryId);
  if (!palace) throw new Error(`卦 ${primaryId} 没有世应`);

  const emptyBranches = zhanShi ? new Set(xunKong(zhanShi.day.stem, zhanShi.day.branch)) : null;
  const spirits = zhanShi ? liuShen(zhanShi.day.stem) : null;
  const monthElement = zhanShi ? branchOf(zhanShi.month.branch).wuXing : null;
  const shiBranch = original[palace.shi - 1]!.branch;
  const shiElement = branchOf(shiBranch).wuXing;

  const sheetLines = lines.map((value, index) => {
    const pos = (index + 1) as LinePos;
    const line = original[index]!;
    const tone = naYin(line.stem, line.branch);
    const movingLine = moving.includes(pos);
    const changed = movingLine ? changedLines[index]! : null;
    const stateOf = (branch: BranchName) => (monthElement ? wangShuai(monthElement, branchOf(branch).wuXing) : null);
    return {
      pos,
      value,
      yinYang: isYangLine(value) ? "阳" : "阴",
      moving: movingLine,
      role: pos === palace.shi ? "世" : pos === palace.ying ? "应" : null,
      stem: line.stem,
      branch: line.branch,
      name: line.name,
      wuXing: branchOf(line.branch).wuXing,
      hiddenStems: hiddenStems(line.branch),
      naYin: tone.naYin,
      naYinWuXing: tone.wuXing,
      xunKong: emptyBranches ? emptyBranches.has(line.branch) : null,
      wangShuai: stateOf(line.branch),
      liuShen: spirits ? spirits[index]! : null,
      changed: changed
        ? {
            stem: changed.stem,
            branch: changed.branch,
            name: changed.name,
            xunKong: emptyBranches ? emptyBranches.has(changed.branch) : null,
            wangShuai: stateOf(changed.branch),
          }
        : null,
    } satisfies CastLine;
  });

  return {
    month: zhanShi?.month ?? null,
    day: zhanShi?.day ?? null,
    hour: zhanShi?.hour ?? null,
    animal: zhanShi?.animal ?? null,
    lines: sheetLines,
    groups: groupsAmong(original.map((line) => line.branch)),
    shiDong: sheetLines.flatMap((line) => {
      if (!line.changed) return [];
      const changedElement = branchOf(line.changed.branch).wuXing;
      return [
        {
          line: line.pos,
          changedBranch: line.changed.branch,
          changedElement,
          shiBranch,
          shiElement,
          relation: elementRelation(changedElement, shiElement),
        },
      ];
    }),
  };
}
