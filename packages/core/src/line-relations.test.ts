import { describe, expect, test } from "bun:test";
import { idToBaseLines, lineRelations, type LinePairRelation, type LineValue } from "./index";

const TAI: readonly LinePairRelation[] = [
  { lower: 1, upper: 2, tags: ["比"] },
  { lower: 1, upper: 3, tags: [] },
  { lower: 1, upper: 4, tags: ["应"] },
  { lower: 1, upper: 5, tags: [] },
  { lower: 1, upper: 6, tags: [] },
  { lower: 2, upper: 3, tags: ["比"] },
  { lower: 2, upper: 4, tags: [] },
  { lower: 2, upper: 5, tags: ["应"] },
  { lower: 2, upper: 6, tags: [] },
  { lower: 3, upper: 4, tags: ["比", "乘"] },
  { lower: 3, upper: 5, tags: [] },
  { lower: 3, upper: 6, tags: ["应"] },
  { lower: 4, upper: 5, tags: ["比"] },
  { lower: 4, upper: 6, tags: [] },
  { lower: 5, upper: 6, tags: ["比"] },
];

const QIAN: readonly LinePairRelation[] = [
  { lower: 1, upper: 2, tags: ["比"] },
  { lower: 1, upper: 3, tags: [] },
  { lower: 1, upper: 4, tags: ["敌应"] },
  { lower: 1, upper: 5, tags: [] },
  { lower: 1, upper: 6, tags: [] },
  { lower: 2, upper: 3, tags: ["比"] },
  { lower: 2, upper: 4, tags: [] },
  { lower: 2, upper: 5, tags: ["敌应"] },
  { lower: 2, upper: 6, tags: [] },
  { lower: 3, upper: 4, tags: ["比"] },
  { lower: 3, upper: 5, tags: [] },
  { lower: 3, upper: 6, tags: ["敌应"] },
  { lower: 4, upper: 5, tags: ["比"] },
  { lower: 4, upper: 6, tags: [] },
  { lower: 5, upper: 6, tags: ["比"] },
];

function tagsAt(lines: readonly LineValue[], lower: number, upper: number) {
  return lineRelations(lines).find((pair) => pair.lower === lower && pair.upper === upper)?.tags;
}

describe("爻对关系（承乘比应）", () => {
  test("泰自下而上阳阳阳阴阴阴，相邻为比，三爻乘四爻，三对相应", () => {
    const lines = idToBaseLines(11);
    expect(lines).toEqual([7, 7, 7, 8, 8, 8]);
    expect(lineRelations(lines)).toEqual(TAI);
    expect(tagsAt(lines, 3, 4)).toEqual(["比", "乘"]);
    expect(tagsAt(lines, 1, 4)).toEqual(["应"]);
    expect(tagsAt(lines, 2, 5)).toEqual(["应"]);
    expect(tagsAt(lines, 3, 6)).toEqual(["应"]);
  });

  test("乾六爻皆阳，相邻只是比，三对敌应", () => {
    const lines = idToBaseLines(1);
    expect(lines).toEqual([7, 7, 7, 7, 7, 7]);
    expect(lineRelations(lines)).toEqual(QIAN);
  });

  test("初爻阴、二爻阳为比且承；初爻阳、二爻阴为比且乘", () => {
    expect(tagsAt([8, 7, 7, 7, 7, 7], 1, 2)).toEqual(["比", "承"]);
    expect(tagsAt([6, 9, 7, 7, 7, 7], 1, 2)).toEqual(["比", "承"]);
    expect(tagsAt([9, 6, 7, 7, 7, 7], 1, 2)).toEqual(["比", "乘"]);
    expect(tagsAt([7, 8, 7, 7, 7, 7], 1, 2)).toEqual(["比", "乘"]);
  });

  test("初爻与二爻不是应，也不是敌应", () => {
    const values = [6, 7, 8, 9] as const;
    for (const lower of values) {
      for (const upper of values) {
        const tags = tagsAt([lower, upper, 7, 8, 7, 8], 1, 2);
        expect(tags?.includes("应")).toBe(false);
        expect(tags?.includes("敌应")).toBe(false);
      }
    }
  });

  test("爻数不是 6 就抛，Date 也抛", () => {
    expect(() => lineRelations([7, 7, 7, 7, 7])).toThrow("六爻必须恰好 6 条");
    expect(() => lineRelations([7, 7, 7, 7, 7, 7, 7])).toThrow("六爻必须恰好 6 条");
    const dated = new Date();
    (dated as { length: number }).length = 6;
    expect(() => lineRelations(dated as never)).toThrow("六爻必须恰好 6 条");
  });
});
