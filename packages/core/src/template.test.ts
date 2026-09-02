import { describe, expect, test } from "bun:test";
import { castManual } from "./casting";
import { buildJsonTemplate } from "./template";
import type { HexagramDetail } from "./types";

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

  test("输出是合法可解析的 JSON（含缩进）", () => {
    const result = castManual([6, 7, 8, 7, 7, 8]);
    const output = buildJsonTemplate(result, qian, kun);
    expect(() => JSON.parse(output)).not.toThrow();
    expect(output).toContain("\n  ");
  });
});