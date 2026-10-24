import { isYangLine, isYinLine } from "./hexagram";
import type { LinePos, LineValue } from "./types";

export type LineRelationTag = "比" | "承" | "乘" | "应" | "敌应";

export interface LinePairRelation {
  lower: LinePos;
  upper: LinePos;
  tags: readonly LineRelationTag[];
}

const LINE_POSITIONS = [1, 2, 3, 4, 5, 6] as const;

const CORRESPONDING_PAIRS: readonly (readonly [LinePos, LinePos])[] = [
  [1, 4],
  [2, 5],
  [3, 6],
];

function isCorrespondingPair(lower: LinePos, upper: LinePos): boolean {
  return CORRESPONDING_PAIRS.some((pair) => pair[0] === lower && pair[1] === upper);
}

function oppositePolarity(lower: LineValue, upper: LineValue): boolean {
  return (isYinLine(lower) && isYangLine(upper)) || (isYangLine(lower) && isYinLine(upper));
}

function samePolarity(lower: LineValue, upper: LineValue): boolean {
  return (isYinLine(lower) && isYinLine(upper)) || (isYangLine(lower) && isYangLine(upper));
}

export function lineRelations(lines: readonly LineValue[]): readonly LinePairRelation[] {
  if (!Array.isArray(lines) || lines.length !== LINE_POSITIONS.length) {
    throw new Error("六爻必须恰好 6 条");
  }

  const relations: LinePairRelation[] = [];
  for (let lowerIndex = 0; lowerIndex < LINE_POSITIONS.length; lowerIndex += 1) {
    for (let upperIndex = lowerIndex + 1; upperIndex < LINE_POSITIONS.length; upperIndex += 1) {
      const lower = LINE_POSITIONS[lowerIndex]!;
      const upper = LINE_POSITIONS[upperIndex]!;
      const lowerValue = lines[lowerIndex]!;
      const upperValue = lines[upperIndex]!;
      const adjacent = upper === lower + 1;
      const corresponding = isCorrespondingPair(lower, upper);
      const tags: LineRelationTag[] = [];
      if (adjacent) tags.push("比");
      if (adjacent && isYinLine(lowerValue) && isYangLine(upperValue)) tags.push("承");
      if (adjacent && isYangLine(lowerValue) && isYinLine(upperValue)) tags.push("乘");
      if (corresponding && oppositePolarity(lowerValue, upperValue)) tags.push("应");
      if (corresponding && samePolarity(lowerValue, upperValue)) tags.push("敌应");
      relations.push({ lower, upper, tags });
    }
  }
  return relations;
}
