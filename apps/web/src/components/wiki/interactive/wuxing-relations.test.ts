import { describe, expect, it } from "bun:test";
import { KE_EDGES, relationOf, SHENG_EDGES, WUXING } from "./wuxing-relations";

describe("五行生克关系", () => {
  it("相生是木火土金水循环", () => {
    expect(SHENG_EDGES.map(([from, to]) => `${from}生${to}`)).toEqual([
      "木生火",
      "火生土",
      "土生金",
      "金生水",
      "水生木",
    ]);
  });

  it("相克是隔一位", () => {
    expect(KE_EDGES.map(([from, to]) => `${from}克${to}`)).toEqual([
      "木克土",
      "火克金",
      "土克水",
      "金克木",
      "水克火",
    ]);
  });

  it("每个都能读出我生/我克/生我/克我", () => {
    const wood = relationOf("木");
    expect(wood).toEqual({ name: "木", sheng: "火", ke: "土", shengBy: "水", keBy: "金" });
    expect(WUXING.map((name) => relationOf(name).keBy)).toEqual(["金", "水", "木", "火", "土"]);
  });
});
