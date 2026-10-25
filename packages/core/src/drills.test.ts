import { describe, expect, test } from "bun:test";
import {
  DRILLS,
  chengChengBiYingDrill,
  createBranchRelationsDrill,
  createBranchYinYangWuXingDrill,
  createChengChengBiYingDrill,
  createLiuChongHeDrill,
  createLiuQinDrill,
  createLiuShenDrill,
  createNaJiaDrill,
  createSexagenaryDrill,
  createStemYinYangWuXingDrill,
  createYaoDangWeiDrill,
  createZhongZhengDrill,
  drillIds,
  getDrill,
  yaoDangWeiDrill,
  zhongZhengDrill,
} from "./drills";
import type { DrillItem, ZhongZhengItem } from "@hlw/core";
import type { LinePairRelation } from "./line-relations";
import { idToBaseLines, isLineDangWei, isYangPosition } from "./hexagram";
import type { LinePos, LineValue } from "./types";

const ALL_POS: LinePos[] = [1, 2, 3, 4, 5, 6];
const ALL_IDS = Array.from({ length: 64 }, (_, i) => i + 1);

describe("爻位位属（isYangPosition）", () => {
  test("初三五为阳位，二四上为阴位", () => {
    expect(ALL_POS.map(isYangPosition)).toEqual([true, false, true, false, true, false]);
  });

  test("阳爻当位的位置恰好是阳位（两套判定指向同一个位集）", () => {
    const yangPositions = ALL_POS.filter(isYangPosition);
    expect(yangPositions).toEqual([1, 3, 5]);
    expect(ALL_POS.filter((pos) => isLineDangWei(7, pos))).toEqual(yangPositions);
    expect(ALL_POS.filter((pos) => isLineDangWei(8, pos))).toEqual(
      ALL_POS.filter((pos) => !isYangPosition(pos)),
    );
  });

  test("当位 = 爻的阴阳与位属相符（与 isLineDangWei 同一口径）", () => {
    for (const id of ALL_IDS) {
      idToBaseLines(id).forEach((value: LineValue, index) => {
        const pos = (index + 1) as LinePos;
        const yangLine = value === 7 || value === 9;
        expect(isLineDangWei(value, pos)).toBe(yangLine === isYangPosition(pos));
      });
    }
  });
});

describe("爻位当位题组（yao-dangwei）", () => {
  test("题面是纯数据：卦序与六个爻值，不含文案", () => {
    const item = yaoDangWeiDrill.itemOf(1);
    expect(item.prompt).toEqual({ hexagramId: 1, lines: [7, 7, 7, 7, 7, 7] });
    expect(Object.keys(item.prompt).sort()).toEqual(["hexagramId", "lines"]);
  });

  test("答案与 core 现算逐位一致（全 64 卦）", () => {
    for (const id of ALL_IDS) {
      const item = yaoDangWeiDrill.itemOf(id);
      const expected = idToBaseLines(id).map((value, index) =>
        isLineDangWei(value, (index + 1) as LinePos),
      );
      expect(item.answer, `卦序 ${id} 的答案与 isLineDangWei 不一致`).toEqual(expected);
    }
  });

  test("既济六爻全当位、未济六爻全不当位（两个极端，正文用它作锚点）", () => {
    expect(yaoDangWeiDrill.itemOf(63).answer).toEqual([true, true, true, true, true, true]);
    expect(yaoDangWeiDrill.itemOf(64).answer).toEqual([false, false, false, false, false, false]);
  });

  test("同一卦永远是同一道题（固定题面可复现）", () => {
    expect(yaoDangWeiDrill.itemOf(63)).toEqual(yaoDangWeiDrill.itemOf(63));
  });

  test("gen 取注入的随机数，可复现且覆盖 1..64", () => {
    // rand 定值 → 卦序定值；两端极值分别取到首卦与末卦。
    expect(yaoDangWeiDrill.gen(() => 0).prompt.hexagramId).toBe(1);
    expect(yaoDangWeiDrill.gen(() => 0.999999).prompt.hexagramId).toBe(64);
    // 同一序列两次结果一致
    const seq = [0.1, 0.5, 0.9, 0.31];
    const run = (rand: () => number) => seq.map(() => yaoDangWeiDrill.gen(rand).prompt.hexagramId);
    const makeRand = () => {
      let i = 0;
      return () => seq[i++ % seq.length]!;
    };
    expect(run(makeRand())).toEqual(run(makeRand()));
    // 不得越界
    for (const id of run(makeRand())) {
      expect(id).toBeGreaterThanOrEqual(1);
      expect(id).toBeLessThanOrEqual(64);
    }
  });

  test("非法卦序直接抛错，不静默返回空题", () => {
    expect(() => yaoDangWeiDrill.itemOf(0)).toThrow();
    expect(() => yaoDangWeiDrill.itemOf(65)).toThrow();
    expect(() => yaoDangWeiDrill.itemOf(1.5)).toThrow();
  });

  test("check 逐位判定；未作答（null）判错", () => {
    const item = yaoDangWeiDrill.itemOf(63); // 全当位
    expect(yaoDangWeiDrill.check(item, [...item.answer])).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(yaoDangWeiDrill.check(item, [true, false, true, true, true, true])).toEqual([
      true,
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(yaoDangWeiDrill.check(item, [null, null, null, null, null, null])).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  test("工厂收 core 函数才能工作（不调 core 写不出来）", () => {
    // 注入假 core，答案随之改变——证明答案确实来自注入的函数，而不是本文件里的第二份规则。
    const stub = createYaoDangWeiDrill({
      idToBaseLines: () => [7, 7, 7, 7, 7, 7],
      isLineDangWei: () => true,
    });
    expect(stub.itemOf(64).answer).toEqual([true, true, true, true, true, true]);
    expect(stub.itemOf(64).prompt.lines).toEqual([7, 7, 7, 7, 7, 7]);
  });
});

describe("居中与得正题组（zhong-zheng）", () => {
  const qian = [
    { zhong: false, zheng: true },
    { zhong: true, zheng: false },
    { zhong: false, zheng: true },
    { zhong: false, zheng: false },
    { zhong: true, zheng: true },
    { zhong: false, zheng: false },
  ];
  const kun = [
    { zhong: false, zheng: false },
    { zhong: true, zheng: true },
    { zhong: false, zheng: false },
    { zhong: false, zheng: true },
    { zhong: true, zheng: false },
    { zhong: false, zheng: true },
  ];

  test("乾的题面是六爻，第五爻居中且得正", () => {
    const drill = getDrill("zhong-zheng");
    expect(drill).toBeDefined();
    const item = drill!.itemOf!(1) as ZhongZhengItem;
    expect(item.answer).toHaveLength(6);
    expect(item.answer[4]).toEqual({ zhong: true, zheng: true });
    expect(item.answer).toEqual(qian);
    expect(item.prompt).toEqual({ hexagramId: 1, lines: [7, 7, 7, 7, 7, 7] });
  });

  test("坤的六爻答案", () => {
    expect(zhongZhengDrill.itemOf(2).answer).toEqual(kun);
  });

  test("gen 取注入的随机数，与当位题同一取卦方式", () => {
    expect(zhongZhengDrill.gen(() => 0).prompt.hexagramId).toBe(1);
    expect(zhongZhengDrill.gen(() => 0.999999).prompt.hexagramId).toBe(64);
    expect(zhongZhengDrill.gen(() => 0)).toEqual(zhongZhengDrill.itemOf(1));
  });

  test("非法卦序直接抛错，不静默返回空题", () => {
    expect(() => zhongZhengDrill.itemOf(0)).toThrow("卦序必须在 1..64，收到 0");
    expect(() => zhongZhengDrill.itemOf(65)).toThrow("卦序必须在 1..64，收到 65");
    expect(() => zhongZhengDrill.itemOf(1.5)).toThrow("卦序必须在 1..64，收到 1.5");
  });

  test("工厂收 isLineZhong 与 isLineDangWei 才能算出答案", () => {
    const stub = createZhongZhengDrill({
      idToBaseLines: () => [7, 7, 7, 7, 7, 7],
      isLineZhong: () => false,
      isLineDangWei: () => true,
    });
    expect(stub.itemOf(64).prompt.lines).toEqual([7, 7, 7, 7, 7, 7]);
    expect(stub.itemOf(64).answer).toEqual([
      { zhong: false, zheng: true },
      { zhong: false, zheng: true },
      { zhong: false, zheng: true },
      { zhong: false, zheng: true },
      { zhong: false, zheng: true },
      { zhong: false, zheng: true },
    ]);
  });

  test("check 两格都对才算对，缺答算错", () => {
    const item = zhongZhengDrill.itemOf(1);
    expect(zhongZhengDrill.check(item, item.answer)).toEqual([true, true, true, true, true, true]);
    const wrong = item.answer.map((pair, index) =>
      index === 4 ? { zhong: pair.zhong, zheng: !pair.zheng } : pair,
    );
    expect(zhongZhengDrill.check(item, wrong)[4]).toBe(false);
    expect(zhongZhengDrill.check(item, [null, null, null, null, null, null])[4]).toBe(false);
  });
});

describe("承乘比应题组（cheng-cheng-bi-ying）", () => {
  const tai = [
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

  test("getDrill 命中承乘比应，泰的题面是十五对", () => {
    const drill = getDrill("cheng-cheng-bi-ying");
    expect(drill).toBe(chengChengBiYingDrill);
    expect(drill?.id).toBe("cheng-cheng-bi-ying");
    expect(drill?.title).toBe("承乘比应");
    expect(drillIds()).toContain("cheng-cheng-bi-ying");
    expect(drill?.itemOf?.(11)).toEqual({
      prompt: { hexagramId: 11, lines: [7, 7, 7, 8, 8, 8] },
      answer: tai,
    });
  });

  test("答案跟着注入的 lineRelations，工厂不重算标签", () => {
    const fixed: readonly LinePairRelation[] = [{ lower: 1, upper: 2, tags: ["敌应"] }];
    const stub = createChengChengBiYingDrill({
      idToBaseLines: (id) => (id === 11 ? [7, 7, 7, 8, 8, 8] : [8, 8, 8, 8, 8, 8]),
      lineRelations: () => fixed,
    });
    expect(stub.itemOf(11).prompt.lines).toEqual([7, 7, 7, 8, 8, 8]);
    expect(stub.itemOf(11).answer).toEqual(fixed);
    expect(stub.itemOf(2).prompt.lines).toEqual([8, 8, 8, 8, 8, 8]);
    expect(stub.itemOf(2).answer).toEqual(fixed);
  });

  test("gen 取注入的随机数，与当位题同一取卦方式", () => {
    expect(chengChengBiYingDrill.gen(() => 0).prompt.hexagramId).toBe(1);
    expect(chengChengBiYingDrill.gen(() => 0.999999).prompt.hexagramId).toBe(64);
    expect(chengChengBiYingDrill.gen(() => 0)).toEqual(chengChengBiYingDrill.itemOf(1));
  });

  test("非法卦序直接抛错，不静默返回空题", () => {
    expect(() => chengChengBiYingDrill.itemOf(0)).toThrow("卦序必须在 1..64，收到 0");
    expect(() => chengChengBiYingDrill.itemOf(65)).toThrow("卦序必须在 1..64，收到 65");
    expect(() => chengChengBiYingDrill.itemOf(1.5)).toThrow("卦序必须在 1..64，收到 1.5");
  });

  test("check 按爻对比较，缺答算错", () => {
    const item = chengChengBiYingDrill.itemOf(11);
    expect(chengChengBiYingDrill.check(item, item.answer)).toEqual(Array(15).fill(true));
    const missing = item.answer.map((pair, index) => (index === 0 ? null : pair));
    const verdict = chengChengBiYingDrill.check(item, missing);
    expect(verdict).toHaveLength(15);
    expect(verdict[0]).toBe(false);
    expect(verdict[9]).toBe(true);
    const swapped = item.answer.map((pair, index) =>
      index === 9 ? { lower: pair.lower, upper: pair.upper, tags: ["比", "承"] } : pair,
    );
    expect(chengChengBiYingDrill.check(item, swapped)[9]).toBe(false);
  });
});

describe("干支题组", () => {
  test("天干阴阳五行的甲是阳木", () => {
    const drill = getDrill("stem-yin-yang-wuxing");
    expect(drill?.id).toBe("stem-yin-yang-wuxing");
    expect(drill?.title).toBe("天干阴阳五行");
    expect(drillIds()).toContain("stem-yin-yang-wuxing");
    expect(drill?.itemOf?.("甲")).toEqual({
      prompt: { name: "甲" },
      answer: { yinYang: "阳", wuXing: "木" },
    });
  });

  test("地支阴阳五行的子是阳水", () => {
    const drill = getDrill("branch-yin-yang-wuxing");
    expect(drill?.id).toBe("branch-yin-yang-wuxing");
    expect(drill?.title).toBe("地支阴阳五行");
    expect(drill?.itemOf?.("子")).toEqual({
      prompt: { name: "子" },
      answer: { yinYang: "阳", wuXing: "水" },
    });
  });

  test("地支方位季节的午是南夏", () => {
    const drill = getDrill("branch-direction-season");
    expect(drill?.id).toBe("branch-direction-season");
    expect(drill?.title).toBe("地支方位季节");
    expect(drill?.itemOf?.("午")).toEqual({
      prompt: { name: "午" },
      answer: { direction: "南", season: "夏" },
    });
  });

  test("天干答案跟着注入的 stemOf", () => {
    const stub = createStemYinYangWuXingDrill({
      names: ["甲", "乙"],
      stemOf: () => ({ name: "甲", yinYang: "阴", wuXing: "水" }),
    });
    expect(stub.itemOf("午").answer).toEqual({ yinYang: "阴", wuXing: "水" });
    expect(stub.gen(() => 0).prompt).toEqual({ name: "甲" });
    expect(stub.gen(() => 0.999).prompt).toEqual({ name: "乙" });
  });

  test("地支阴阳五行答案跟着注入的 branchOf", () => {
    const stub = createBranchYinYangWuXingDrill({
      names: ["子", "丑"],
      branchOf: () => ({
        name: "子",
        yinYang: "阴",
        wuXing: "火",
        direction: "南",
        season: "夏",
      }),
    });
    expect(stub.itemOf("甲").answer).toEqual({ yinYang: "阴", wuXing: "火" });
    expect(stub.gen(() => 0).prompt).toEqual({ name: "子" });
    expect(stub.gen(() => 0.999).prompt).toEqual({ name: "丑" });
  });

  test("未知名字与查找函数抛同一个错", () => {
    expect(() => getDrill("stem-yin-yang-wuxing")?.itemOf?.("午")).toThrow(/^未知天干：午$/);
    expect(() => getDrill("stem-yin-yang-wuxing")?.itemOf?.("")).toThrow(/^未知天干：$/);
    expect(() => getDrill("branch-yin-yang-wuxing")?.itemOf?.("甲")).toThrow(/^未知地支：甲$/);
    expect(() => getDrill("branch-direction-season")?.itemOf?.("甲")).toThrow(/^未知地支：甲$/);
    expect(() => getDrill("branch-direction-season")?.itemOf?.("甲子")).toThrow(/^未知地支：甲子$/);
  });

  test("check 只有一格，两格都对才算对，缺答算错", () => {
    const stem = getDrill("stem-yin-yang-wuxing");
    const stemItem = stem?.itemOf?.("甲");
    expect(stem?.check(stemItem, { yinYang: "阳", wuXing: "木" })).toEqual([true]);
    expect(stem?.check(stemItem, { yinYang: "阴", wuXing: "木" })).toEqual([false]);
    expect(stem?.check(stemItem, { yinYang: "阳", wuXing: "火" })).toEqual([false]);
    expect(stem?.check(stemItem, null)).toEqual([false]);

    const branch = getDrill("branch-yin-yang-wuxing");
    const branchItem = branch?.itemOf?.("子");
    expect(branch?.check(branchItem, { yinYang: "阳", wuXing: "水" })).toEqual([true]);
    expect(branch?.check(branchItem, { yinYang: "阴", wuXing: "水" })).toEqual([false]);
    expect(branch?.check(branchItem, { yinYang: "阳", wuXing: "火" })).toEqual([false]);
    expect(branch?.check(branchItem, null)).toEqual([false]);

    const season = getDrill("branch-direction-season");
    const seasonItem = season?.itemOf?.("午");
    expect(season?.check(seasonItem, { direction: "南", season: "夏" })).toEqual([true]);
    expect(season?.check(seasonItem, { direction: "北", season: "夏" })).toEqual([false]);
    expect(season?.check(seasonItem, { direction: "南", season: "冬" })).toEqual([false]);
    expect(season?.check(seasonItem, null)).toEqual([false]);
  });

  test("gen 按下标取注入的名字", () => {
    const stem = getDrill("stem-yin-yang-wuxing");
    expect(stem?.gen(() => 0)).toEqual(stem?.itemOf?.("甲"));
    expect(stem?.gen(() => 0.999999)).toEqual(stem?.itemOf?.("癸"));

    const branch = getDrill("branch-yin-yang-wuxing");
    expect(branch?.gen(() => 0)).toEqual(branch?.itemOf?.("子"));
    expect(branch?.gen(() => 0.999999)).toEqual(branch?.itemOf?.("亥"));

    const season = getDrill("branch-direction-season");
    expect(season?.gen(() => 0)).toEqual(season?.itemOf?.("子"));
    expect(season?.gen(() => 0.999999)).toEqual(season?.itemOf?.("亥"));
  });

  test("空名字列表造题会抛错", () => {
    const stub = createStemYinYangWuXingDrill({
      names: [],
      stemOf: () => ({ name: "甲", yinYang: "阳", wuXing: "木" }),
    });
    expect(() => stub.gen(() => 0)).toThrow("干支题组至少要有一个名字");
  });
});

describe("六十甲子题组", () => {
  test("第 0 位的答案是甲子", () => {
    const drill = getDrill("sexagenary");
    expect(drill?.id).toBe("sexagenary");
    expect(drill?.title).toBe("六十甲子");
    const item = drill?.itemOf?.(0) as { answer: { name: string; stem: string; branch: string } };
    expect(item.answer.name).toBe("甲子");
    expect(item.answer.stem).toBe("甲");
    expect(item.answer.branch).toBe("子");
    expect(drillIds()).not.toContain("xun-kong");
  });

  test("答案跟着注入的 sexagenaryAt", () => {
    const stub = createSexagenaryDrill({
      sexagenaryAt: () => ({ index: 59, stem: "甲", branch: "子", name: "癸亥" }),
    });
    expect(stub.itemOf(0).answer).toEqual({ stem: "甲", branch: "子", name: "癸亥" });
    expect(stub.itemOf(59).answer).toEqual({ stem: "甲", branch: "子", name: "癸亥" });
  });

  test("gen 取 0..59", () => {
    const drill = getDrill("sexagenary");
    expect(drill?.gen(() => 0)).toEqual(drill?.itemOf?.(0));
    expect(drill?.gen(() => 0.999999)).toEqual(drill?.itemOf?.(59));
  });

  test("check 只有一格，干支名都对才算对，缺答算错", () => {
    const drill = getDrill("sexagenary");
    const item = drill?.itemOf?.(0);
    expect(drill?.check(item, { stem: "甲", branch: "子", name: "甲子" })).toEqual([true]);
    expect(drill?.check(item, { stem: "乙", branch: "子", name: "甲子" })).toEqual([false]);
    expect(drill?.check(item, { stem: "甲", branch: "丑", name: "甲子" })).toEqual([false]);
    expect(drill?.check(item, { stem: "甲", branch: "子", name: "乙丑" })).toEqual([false]);
    expect(drill?.check(item, null)).toEqual([false]);
  });
});

describe("题组注册表（DRILLS）", () => {
  test("键与 drill.id 一致（正文引用的是 id）", () => {
    for (const [key, drill] of Object.entries(DRILLS)) {
      expect(drill.id).toBe(key);
    }
  });

  test("每个注册项都有 id / title / 三个方法", () => {
    for (const drill of Object.values(DRILLS)) {
      expect(drill.id.length).toBeGreaterThan(0);
      expect(drill.title.length).toBeGreaterThan(0);
      expect(typeof drill.itemOf).toBe("function");
      expect(typeof drill.gen).toBe("function");
      expect(typeof drill.check).toBe("function");
    }
  });

  test("getDrill 命中注册项；未知 id 返回 undefined", () => {
    expect(getDrill("yao-dangwei")).toBe(yaoDangWeiDrill);
    expect(getDrill("no-such-drill")).toBeUndefined();
    expect(drillIds()).toContain("yao-dangwei");
  });

  test("DrillItem 仍从 @hlw/core 导出，且是当位题的题面类型", () => {
    const item: DrillItem = yaoDangWeiDrill.itemOf(11);
    expect(item.prompt.hexagramId).toBe(11);
    expect(item.prompt.lines).toHaveLength(6);
    expect(item.answer).toHaveLength(6);
  });
});

describe("地支冲合害刑题组", () => {
  test("子午是冲，寅巳是害和刑", () => {
    const drill = getDrill("branch-relations");
    expect(drill?.id).toBe("branch-relations");
    expect(drill?.title).toBe("地支冲合害刑");
    expect(drillIds()).toContain("branch-relations");
    const ziWu = drill?.itemOf?.("子午") as { answer: string[] };
    const yinSi = drill?.itemOf?.("寅巳") as { answer: string[] };
    expect(ziWu.answer).toEqual(["冲"]);
    expect(yinSi.answer).toEqual(["害", "刑"]);
    expect(getDrill("sexagenary")).toBeDefined();
    expect(drillIds()).not.toContain("xun-kong");
  });

  test("答案跟着注入的四个函数，工厂不另存地支对", () => {
    const stub = createBranchRelationsDrill({
      names: ["寅", "巳"],
      chong: () => true,
      he: () => false,
      hai: () => false,
      xing: () => false,
    });
    expect(stub.itemOf("寅巳").answer).toEqual(["冲"]);
  });

  test("不是两个字就抛错", () => {
    const drill = getDrill("branch-relations");
    expect(() => drill!.itemOf!("子")).toThrow("地支对必须是两个字，收到 子");
    expect(() => drill!.itemOf!("子午午")).toThrow("地支对必须是两个字，收到 子午午");
    expect(() => drill!.itemOf!("")).toThrow("地支对必须是两个字，收到 ");
  });

  test("gen 调用注入的随机数两次，两次可以抽到同一个字", () => {
    const stub = createBranchRelationsDrill({
      names: ["子", "午", "寅"],
      chong: () => false,
      he: () => false,
      hai: () => false,
      xing: () => false,
    });
    let calls = 0;
    const picked = stub.gen(() => {
      calls += 1;
      return calls === 1 ? 0 : 0.99;
    });
    expect(calls).toBe(2);
    expect(picked).toEqual(stub.itemOf("子寅"));
    calls = 0;
    const repeated = stub.gen(() => {
      calls += 1;
      return 0;
    });
    expect(calls).toBe(2);
    expect(repeated).toEqual(stub.itemOf("子子"));
  });

  test("check 只有一格，标签顺序和长度都要对，缺答算错", () => {
    const drill = getDrill("branch-relations");
    const ziWu = drill!.itemOf!("子午");
    const yinSi = drill!.itemOf!("寅巳");
    const shenZi = drill!.itemOf!("申子") as { answer: string[] };
    expect(shenZi.answer).toEqual([]);
    expect(drill!.check(ziWu, ["冲"])).toEqual([true]);
    expect(drill!.check(yinSi, ["害", "刑"])).toEqual([true]);
    expect(drill!.check(yinSi, ["刑", "害"])).toEqual([false]);
    expect(drill!.check(yinSi, ["害"])).toEqual([false]);
    expect(drill!.check(yinSi, ["害", "刑", "冲"])).toEqual([false]);
    expect(drill!.check(shenZi, [])).toEqual([true]);
    expect(drill!.check(ziWu, null)).toEqual([false]);
    expect(drill!.check(yinSi, null)).toEqual([false]);
    expect(drill!.check(shenZi, null)).toEqual([false]);
  });
});

describe("六神题组", () => {
  const snake = String.fromCodePoint(0x87BB) + "蛇";
  const jia = ["青龙", "朱雀", "勾陈", snake, "白虎", "玄武"] as const;
  const sixDragons = ["青龙", "青龙", "青龙", "青龙", "青龙", "青龙"] as const;

  test("甲的答案是从青龙到玄武的六神", () => {
    const drill = getDrill("liu-shen");
    expect(drill?.id).toBe("liu-shen");
    expect(drill?.title).toBe("六神");
    expect(drillIds()).toContain("liu-shen");
    const item = drill?.itemOf?.("甲") as { prompt: { name: string }; answer: readonly string[] };
    expect(item.prompt).toEqual({ name: "甲" });
    expect(item.answer).toEqual(jia);
    expect(drill?.gen(() => 0)).toEqual(item);
  });

  test("答案跟着注入的 liuShen，工厂不另排一轮", () => {
    let calls = 0;
    const stub = createLiuShenDrill({
      names: ["戊", "己"],
      liuShen: () => sixDragons,
    });
    expect(stub.itemOf("戊").answer).toEqual(sixDragons);
    const picked = stub.gen(() => {
      calls += 1;
      return 0;
    });
    expect(calls).toBe(1);
    expect(picked).toEqual(stub.itemOf("戊"));
    expect(stub.check(stub.itemOf("戊"), sixDragons)).toEqual([true, true, true, true, true, true]);
    expect(stub.check(stub.itemOf("戊"), [null, "青龙", "青龙", "青龙", "青龙", "青龙"])).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
  });
});

describe("纳甲题组", () => {
  const qian = ["甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌"] as const;
  const fixed = [
    { stem: "甲", branch: "子", name: "甲子" },
    { stem: "甲", branch: "子", name: "甲子" },
    { stem: "甲", branch: "子", name: "甲子" },
    { stem: "甲", branch: "子", name: "甲子" },
    { stem: "甲", branch: "子", name: "甲子" },
    { stem: "甲", branch: "子", name: "甲子" },
  ] as const;

  test("乾的六爻纳甲", () => {
    const drill = getDrill("najia");
    expect(drill?.id).toBe("najia");
    expect(drill?.title).toBe("纳甲");
    expect(drillIds()).toContain("najia");
    const item = drill?.itemOf?.(1) as { answer: readonly { name: string }[] };
    expect(item.answer.map((line) => line.name)).toEqual(qian);
    expect(drill?.gen(() => 0)).toEqual(drill?.itemOf?.(1));
    expect((drill?.gen(() => 0.999999) as { prompt: { hexagramId: number } }).prompt.hexagramId).toBe(
      64,
    );
  });

  test("答案跟着注入的 naJia，非法卦序抛出卦序必须在 1..64", () => {
    let seen: number | undefined;
    const stub = createNaJiaDrill({
      naJia: (hexagramId) => {
        seen = hexagramId;
        return fixed;
      },
    });
    expect(stub.itemOf(1).answer).toEqual(fixed);
    expect(stub.itemOf(40).answer).toEqual(fixed);
    expect(seen).toBe(40);
    expect(stub.check(stub.itemOf(8), fixed)).toEqual([true, true, true, true, true, true]);
    expect(stub.check(stub.itemOf(8), [null, fixed[1]!, fixed[2]!, fixed[3]!, fixed[4]!, fixed[5]!])).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(() => stub.itemOf(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => stub.itemOf(65)).toThrow(/^卦序必须在 1..64$/);
    expect(() => stub.itemOf(1.5)).toThrow(/^卦序必须在 1..64$/);
    expect(() => getDrill("najia")?.itemOf?.(0)).toThrow(/^卦序必须在 1..64$/);
  });
});

describe("六亲题组", () => {
  const qian = ["子孙", "妻财", "父母", "官鬼", "兄弟", "父母"] as const;
  const brothers = ["兄弟", "兄弟", "兄弟", "兄弟", "兄弟", "兄弟"] as const;

  test("乾的六亲", () => {
    const drill = getDrill("liu-qin");
    expect(drill?.id).toBe("liu-qin");
    expect(drill?.title).toBe("六亲");
    expect(drillIds()).toContain("liu-qin");
    const item = drill?.itemOf?.(1) as { answer: readonly string[] };
    expect(item.answer).toEqual(qian);
    expect(drill?.gen(() => 0)).toEqual(drill?.itemOf?.(1));
    expect((drill?.gen(() => 0.999999) as { prompt: { hexagramId: number } }).prompt.hexagramId).toBe(
      64,
    );
    expect(drill?.check(item, [null, null, null, null, null, null])).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  test("答案跟着注入的 liuQin，且不传动爻", () => {
    const calls: unknown[][] = [];
    const stub = createLiuQinDrill({
      liuQin: (...args) => {
        calls.push(args);
        return brothers;
      },
    });
    expect(stub.itemOf(1).answer).toEqual(brothers);
    expect(stub.itemOf(64).answer).toEqual(brothers);
    expect(calls).toEqual([[1], [64]]);
    expect(stub.check(stub.itemOf(3), brothers)).toEqual([true, true, true, true, true, true]);
    expect(stub.check(stub.itemOf(3), [null, "兄弟", "兄弟", "兄弟", "兄弟", "兄弟"])).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(() => stub.itemOf(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => getDrill("liu-qin")?.itemOf?.(65)).toThrow(/^卦序必须在 1..64$/);
  });
});

describe("六冲六合题组", () => {
  test("乾是六冲，注册项仍留着纳甲六亲六神", () => {
    const drill = getDrill("liu-chong-he");
    expect(drill?.id).toBe("liu-chong-he");
    expect(drill?.title).toBe("六冲六合");
    expect(drillIds()).toContain("liu-chong-he");
    const item = drill?.itemOf?.(1) as { prompt: { hexagramId: number }; answer: string };
    expect(item.answer).toBe("六冲");
    expect(drill?.gen(() => 0)).toEqual(drill?.itemOf?.(1));
    expect((drill?.gen(() => 0.999999) as { prompt: { hexagramId: number } }).prompt.hexagramId).toBe(
      64,
    );
    expect(drill?.check(item, "六冲")).toEqual([true]);
    expect(drill?.check(item, "六合")).toEqual([false]);
    expect(drill?.check(item, "都不是")).toEqual([false]);
    expect(drill?.check(item, null)).toEqual([false]);
    const neither = drill?.itemOf?.(3) as { answer: string };
    expect(neither.answer).toBe("都不是");
    expect(drill?.check(neither, null)).toEqual([false]);
    expect(drill?.check(neither, "都不是")).toEqual([true]);
    const najia = getDrill("najia")?.itemOf?.(1) as { answer: readonly { name: string }[] };
    expect(najia.answer[0]?.name).toBe("甲子");
    expect(getDrill("liu-qin")).toBeDefined();
    expect(getDrill("liu-shen")).toBeDefined();
  });

  test("答案跟着注入的 liuChongHe，工厂不自己判冲合", () => {
    const calls: unknown[][] = [];
    const stub = createLiuChongHeDrill({
      liuChongHe: (...args) => {
        calls.push(args);
        return "都不是";
      },
    });
    const qian = stub.itemOf(1);
    const tai = stub.itemOf(11);
    expect(qian.answer).toBe("都不是");
    expect(tai.answer).toBe("都不是");
    expect(calls).toEqual([[1], [11]]);
    expect(() => stub.itemOf(0)).toThrow(/^卦序必须在 1..64$/);
    expect(() => stub.itemOf(65)).toThrow(/^卦序必须在 1..64$/);
    expect(calls).toEqual([[1], [11]]);
    expect(stub.check(qian, "都不是")).toEqual([true]);
    expect(stub.check(qian, null)).toEqual([false]);
    expect(stub.check(tai, "六冲")).toEqual([false]);
  });
});
