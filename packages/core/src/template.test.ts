import { describe, expect, test } from "bun:test";
import { castManual } from "./casting";
import { castSheet } from "./cast-sheet";
import { buildJsonTemplate, buildPromptTemplate } from "./template";
import type { HexagramDetail, LineValue, TrigramSymbol } from "./types";
import type { ZhanShi } from "./zhan-shi";

const qian: HexagramDetail = {
  id: 1,
  slug: "qian",
  name: "乾",
  upperTrigram: "乾",
  lowerTrigram: "乾",
  keywords: ["刚健", "开创"],
  guaci: "乾：元亨，利贞。",
  yaoci: ["初九：潜龙勿用。", "九二：见龙在田。"]
};

const kun: HexagramDetail = {
  id: 2,
  slug: "kun",
  name: "坤",
  upperTrigram: "坤",
  lowerTrigram: "坤",
  keywords: ["柔顺", "承载"],
  guaci: "坤：元亨，利牝马之贞。",
  yaoci: ["初六：履霜，坚冰至。"]
};

describe("buildJsonTemplate", () => {
  test("结构化对象 + 自然语言卦名，携带变卦摘要", () => {
    const result = castManual([6, 7, 8, 7, 7, 8]);
    const json = JSON.parse(buildJsonTemplate(result, qian, kun));

    expect(json.format).toBe("hexagram-result");
    expect(json.primary.name).toBe("乾");
    expect(json.primary.id).toBe(1);
    expect(json.primary.trigrams).toBe("乾下 乾上");
    expect(json.primary.keywords).toEqual(["刚健", "开创"]);
    expect(json.changingLines).toEqual([1]);
    expect(json.changed.name).toBe("坤");
    expect(json.changed.id).toBe(2);
    expect(json.guaci).toContain("元亨");
    expect(json.yaoci).toHaveLength(2);
  });

  test("无动爻时 changingLines 为空数组，变卦仅含 id", () => {
    const result = castManual([7, 7, 7, 7, 7, 7]);
    const json = JSON.parse(buildJsonTemplate(result, qian));

    expect(json.changingLines).toEqual([]);
    expect(json.changed).toEqual({ id: result.changedHexagramId });
  });

  test("手动录入来源原样透出", () => {
    const result = castManual([7, 7, 7, 7, 7, 7]);
    result.source = "manual";
    const json = JSON.parse(buildJsonTemplate(result, qian));

    expect(json.source).toBe("manual");
  });

const zhen: TrigramSymbol = {
  name: "震",
  nature: "雷",
  wuxing: "木",
  direction: "东",
  family: "长男",
  yaoxing: "一阳二阴",
  symbols: ["震动、行动、进展"],
  categories: { "人物": "长子、领导者" }
};

const gen: TrigramSymbol = {
  name: "艮",
  nature: "山",
  wuxing: "土",
  direction: "东北",
  family: "少男",
  yaoxing: "一阳在上",
  symbols: ["静止、止住、山阻"],
  categories: { "人物": "少年、坚定者" }
};

  test("输出是合法可解析的 JSON（含缩进）", () => {
    const result = castManual([6, 7, 8, 7, 7, 8]);
    const output = buildJsonTemplate(result, qian, kun);
    expect(() => JSON.parse(output)).not.toThrow();
    expect(output).toContain("\n  ");
  });

  test("携带八卦象意（本卦上下卦）", () => {
    const result = castManual([6, 7, 8, 7, 7, 8]);
    const json = JSON.parse(buildJsonTemplate(result, qian, undefined, { lower: zhen, upper: gen }));

    expect(json.primary.trigramSymbols.lower.name).toBe("震");
    expect(json.primary.trigramSymbols.lower.nature).toBe("雷");
    expect(json.primary.trigramSymbols.lower.symbols).toEqual(["震动、行动、进展"]);
    expect(json.primary.trigramSymbols.upper.name).toBe("艮");
    expect(json.primary.trigramSymbols.upper.categories["人物"]).toBe("少年、坚定者");
  });

  test("不传八卦数据时省略 trigramSymbols", () => {
    const result = castManual([6, 7, 8, 7, 7, 8]);
    const json = JSON.parse(buildJsonTemplate(result, qian));
    expect("trigramSymbols" in json.primary).toBe(false);
  });

  test("不传卦单时版本是 2，六爻仍在，计时项是 null", () => {
    const result = castManual([7, 7, 7, 7, 7, 7]);
    const json = JSON.parse(buildJsonTemplate(result, qian));
    expect(json.version).toBe(2);
    expect(json.format).toBe("hexagram-result");
    expect(json.guaci).toBe(qian.guaci);
    expect(json.lines).toHaveLength(6);
    expect(json.lines[0].name).toBe("甲子");
    expect(json.month).toBeNull();
    expect(json.day).toBeNull();
    expect(json.hour).toBeNull();
    expect(json.lines.every((line: { wangShuai: null; xunKong: null; liuShen: null }) =>
      line.wangShuai === null && line.xunKong === null && line.liuShen === null
    )).toBe(true);
  });
});

const yinMonth: ZhanShi = {
  wall: { year: 2026, month: 2, day: 4, hour: 12, minute: 0, second: 0 },
  month: { stem: "庚", branch: "寅", name: "庚寅" },
  day: { stem: "甲", branch: "子", name: "甲子" },
  hour: { stem: "甲", branch: "午", name: "甲午" },
  animal: "鼠"
};

describe("buildPromptTemplate", () => {
  test("传入寅月卦单时写月建，正文不出现吉凶", () => {
    const lines = [7, 7, 7, 7, 7, 7] as LineValue[];
    const result = castManual(lines);
    const sheet = castSheet(lines, yinMonth);
    const text = buildPromptTemplate(result, qian, sheet);
    expect(text).toContain("月建：庚寅");
    expect(text).not.toContain("吉凶");
  });

  test("不传卦单时月建写成无", () => {
    const result = castManual([7, 7, 7, 7, 7, 7]);
    expect(buildPromptTemplate(result, qian)).toContain("月建：无");
  });
});
