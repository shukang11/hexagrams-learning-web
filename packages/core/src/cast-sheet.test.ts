import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { changedHexagramId, naJia, xunKong, type LineValue } from "./index";
import { castSheet } from "./cast-sheet";
import type { ZhanShi } from "./zhan-shi";

const QIAN = [7, 7, 7, 7, 7, 7] as LineValue[];

function time(monthBranch: ZhanShi["month"]["branch"], monthName: string): ZhanShi {
  return {
    wall: { year: 2026, month: 2, day: 10, hour: 12, minute: 0, second: 0 },
    month: { stem: "庚", branch: monthBranch, name: monthName },
    day: { stem: "甲", branch: "子", name: "甲子" },
    hour: { stem: "甲", branch: "午", name: "甲午" },
    animal: "鼠",
  };
}

describe("卦单", () => {
  test("没有占时时，旬空、旺衰、六神和月日时都是空", () => {
    const sheet = castSheet(QIAN, null);
    expect(sheet.month).toBeNull();
    expect(sheet.day).toBeNull();
    expect(sheet.hour).toBeNull();
    expect(sheet.animal).toBeNull();
    expect(sheet.lines[0]).toMatchObject({ pos: 1, name: "甲子", wuXing: "水", xunKong: null, wangShuai: null, liuShen: null });
    expect(sheet.lines.every((line) => line.xunKong === null && line.wangShuai === null && line.liuShen === null)).toBe(
      true,
    );
  });

  test("寅月乾卦，上爻是世，子爻是休", () => {
    const sheet = castSheet(QIAN, time("寅", "庚寅"));
    expect(sheet.lines[5]).toMatchObject({ pos: 6, role: "世", branch: "戌" });
    expect(sheet.lines[2]).toMatchObject({ pos: 3, role: "应" });
    expect(sheet.lines.map((line) => [line.branch, line.wangShuai])).toEqual([
      ["子", "休"],
      ["寅", "旺"],
      ["辰", "死"],
      ["午", "相"],
      ["申", "囚"],
      ["戌", "死"],
    ]);
  });

  test("辰月是土，寅爻木克土为囚，子爻土克水为死", () => {
    const sheet = castSheet(QIAN, time("辰", "庚辰"));
    expect(sheet.lines[1]).toMatchObject({ branch: "寅", wangShuai: "囚" });
    expect(sheet.lines[0]).toMatchObject({ branch: "子", wangShuai: "死" });
  });

  test("甲子日旬空标在戌，子不空，六神从青龙到玄武", () => {
    const sheet = castSheet(QIAN, time("寅", "庚寅"));
    expect(xunKong("甲", "子")).toEqual(["戌", "亥"]);
    expect(sheet.lines[5]!.xunKong).toBe(true);
    expect(sheet.lines[0]!.xunKong).toBe(false);
    expect(sheet.lines[0]!.liuShen).toBe("青龙");
    expect(sheet.lines[5]!.liuShen).toBe("玄武");
  });

  test("动爻带变卦的支，以及那一支自己的旬空和旺衰", () => {
    const lines = [9, 7, 7, 7, 7, 7] as LineValue[];
    const sheet = castSheet(lines, time("寅", "庚寅"));
    const changed = naJia(changedHexagramId(lines, [1]))[0]!;
    expect(changed.branch).not.toBe("子");
    expect(sheet.lines[0]!.changed).toMatchObject({
      branch: changed.branch,
      name: changed.name,
      xunKong: xunKong("甲", "子").includes(changed.branch),
    });
    expect(sheet.lines[0]!.changed?.wangShuai).not.toBeNull();
    expect(sheet.lines[1]!.changed).toBeNull();
  });

  test("乾的六支有申子辰三合水，月建卯不进组", () => {
    const sheet = castSheet(QIAN, time("卯", "辛卯"));
    expect(sheet.groups).toEqual([
      { kind: "三合", branches: ["申", "子", "辰"], wuXing: "水" },
      { kind: "三合", branches: ["寅", "午", "戌"], wuXing: "火" },
    ]);
    expect(sheet.groups.some((group) => group.branches.includes("卯"))).toBe(false);
    expect(sheet.lines[0]!.wangShuai).toBe("休");
  });

  test("没有动爻时世动是空列表，有动爻时一行关系", () => {
    expect(castSheet(QIAN, time("寅", "庚寅")).shiDong).toEqual([]);
    const moved = castSheet([9, 7, 7, 7, 7, 7], null);
    expect(moved.shiDong).toHaveLength(1);
    expect(moved.shiDong[0]).toMatchObject({ line: 1, shiBranch: "戌", shiElement: "土" });
    expect(["生", "克", "比和"]).toContain(moved.shiDong[0]!.relation);
  });

  test("卦单不加载历法库", () => {
    const source = readFileSync(new URL("./cast-sheet.ts", import.meta.url), "utf8");
    expect(source).not.toContain("lunar-typescript");
  });
});
