import { describe, expect, it } from "bun:test";
import {
  TRIGRAM_META,
  TRIGRAM_NAMES,
  describeTrigramLines,
  getTrigramMeta,
  guaDeOf,
  hexagramFullName,
  isPigua,
  listPalaces,
  palaceRankOf,
  trigramBitsOfHexagram,
  trigramNameOf,
  wuxingDynamic,
  xiaoXiIndexOf,
  xiaoXiOf
} from "./dimensions";

/**
 * 京房八宫八阶对照夹具（手写，独立于实现）。
 * 内容与**顺序**均取自真源 `gua/03_推演系统/六爻预测/八宫与世爻.md` 的八宫表。
 * 仅用于校验纯算法推导不漂移：算法改了而夹具没改，会成片失败。
 */
const PALACE_FIXTURE: ReadonlyArray<{
  palaceName: string;
  palaceElement: string;
  pureName: string;
  pureId: number;
  guaIds: number[];
}> = [
  { palaceName: "乾宫", palaceElement: "金", pureName: "乾", pureId: 1, guaIds: [1, 44, 33, 12, 20, 23, 35, 14] },
  { palaceName: "兑宫", palaceElement: "金", pureName: "兑", pureId: 58, guaIds: [58, 47, 45, 31, 39, 15, 62, 54] },
  { palaceName: "离宫", palaceElement: "火", pureName: "离", pureId: 30, guaIds: [30, 56, 50, 64, 4, 59, 6, 13] },
  { palaceName: "震宫", palaceElement: "木", pureName: "震", pureId: 51, guaIds: [51, 16, 40, 32, 46, 48, 28, 17] },
  { palaceName: "巽宫", palaceElement: "木", pureName: "巽", pureId: 57, guaIds: [57, 9, 37, 42, 25, 21, 27, 18] },
  { palaceName: "坎宫", palaceElement: "水", pureName: "坎", pureId: 29, guaIds: [29, 60, 3, 63, 49, 55, 36, 7] },
  { palaceName: "艮宫", palaceElement: "土", pureName: "艮", pureId: 52, guaIds: [52, 22, 26, 41, 38, 10, 61, 53] },
  { palaceName: "坤宫", palaceElement: "土", pureName: "坤", pureId: 2, guaIds: [2, 24, 19, 11, 34, 43, 5, 8] }
];

const RANKS = [
  "本宫纯卦",
  "一世卦",
  "二世卦",
  "三世卦",
  "四世卦",
  "五世卦",
  "游魂卦",
  "归魂卦"
];

describe("dimensions / 八卦属性", () => {
  it("八纯八卦属性齐备且五行配属正确", () => {
    expect(TRIGRAM_NAMES.length).toBe(8);
    for (const name of TRIGRAM_NAMES) {
      const meta = getTrigramMeta(name);
      expect(meta).not.toBeNull();
      expect(meta!.name).toBe(name);
      expect(meta!.symbol.length).toBe(1);
      expect(["金", "木", "水", "火", "土"]).toContain(meta!.element);
      expect(meta!.virtue.length).toBe(1);
      expect(meta!.canonicalVirtue.length).toBe(1);
      expect(meta!.cite.length).toBeGreaterThan(0);
    }
    expect(TRIGRAM_META["乾"]!.element).toBe("金");
    expect(TRIGRAM_META["震"]!.element).toBe("木");
    expect(TRIGRAM_META["坎"]!.element).toBe("水");
    expect(TRIGRAM_META["离"]!.element).toBe("火");
    expect(TRIGRAM_META["艮"]!.element).toBe("土");
  });

  it("未知八卦名返回 null（降级路径）", () => {
    expect(getTrigramMeta("无")).toBeNull();
  });

  it("trigramNameOf 由三爻 bits 取八卦名（初爻权重 4、二爻 2、上爻 1）", () => {
    // 一阳在下=震、一阴在下=巽；一阳在中=坎、一阴在中=离；一阳在上=艮、一阴在上=兑
    expect(trigramNameOf([1, 1, 1])).toBe("乾");
    expect(trigramNameOf([0, 0, 0])).toBe("坤");
    expect(trigramNameOf([1, 0, 0])).toBe("震");
    expect(trigramNameOf([0, 1, 1])).toBe("巽");
    expect(trigramNameOf([0, 1, 0])).toBe("坎");
    expect(trigramNameOf([1, 0, 1])).toBe("离");
    expect(trigramNameOf([0, 0, 1])).toBe("艮");
    expect(trigramNameOf([1, 1, 0])).toBe("兑");
  });

  it("trigramNameOf 拒绝非法输入（长度与取值）", () => {
    expect(() => trigramNameOf([1, 1])).toThrow("三爻 bits");
    expect(() => trigramNameOf([1, 1, 1, 0])).toThrow("三爻 bits");
    expect(() => trigramNameOf([1, 1, 2])).toThrow("三爻 bits");
  });
});

describe("dimensions / 卦全名", () => {
  it("八纯卦用「X为Y」式", () => {
    expect(hexagramFullName("乾", "乾", "乾")).toBe("乾为天");
    expect(hexagramFullName("坤", "坤", "坤")).toBe("坤为地");
    expect(hexagramFullName("离", "离", "离")).toBe("离为火");
  });

  it("其余卦用「上象下象卦名」式", () => {
    expect(hexagramFullName("鼎", "离", "巽")).toBe("火风鼎");
    expect(hexagramFullName("屯", "坎", "震")).toBe("水雷屯");
    expect(hexagramFullName("泰", "坤", "乾")).toBe("地天泰");
    expect(hexagramFullName("未济", "离", "坎")).toBe("火水未济");
  });

  it("未知八卦名降级为卦名本身", () => {
    expect(hexagramFullName("鼎", "无", "巽")).toBe("鼎");
    expect(hexagramFullName("鼎", "离", "无")).toBe("鼎");
  });
});

describe("dimensions / 五行气化", () => {
  it("下生上：木生火（鼎卦）", () => {
    const r = wuxingDynamic("离", "巽")!;
    expect(r.kind).toBe("生");
    expect(r.direction).toBe("下生上");
    expect(r.relation).toBe("木生火");
    expect(r.label).toBe("木生火 · 下生上");
    expect(r.logic).toContain("木→火→土→金→水→木");
  });

  it("上生下：水木之间上生下（巽为下、坎为上 → 水生木）", () => {
    const r = wuxingDynamic("坎", "巽")!;
    expect(r.direction).toBe("上生下");
    expect(r.relation).toBe("水生木");
  });

  it("下克上：木克土", () => {
    const r = wuxingDynamic("坤", "巽")!;
    expect(r.kind).toBe("克");
    expect(r.direction).toBe("下克上");
    expect(r.relation).toBe("木克土");
  });

  it("上克下：土克水", () => {
    const r = wuxingDynamic("艮", "坎")!;
    expect(r.kind).toBe("克");
    expect(r.direction).toBe("上克下");
    expect(r.relation).toBe("土克水");
  });

  it("比和：同气相求", () => {
    const r = wuxingDynamic("乾", "兑")!;
    expect(r.kind).toBe("比和");
    expect(r.direction).toBe("比和");
    expect(r.label).toBe("金金比和 · 同气相求");
  });

  it("未知八卦名返回 null", () => {
    expect(wuxingDynamic("无", "巽")).toBeNull();
    expect(wuxingDynamic("离", "无")).toBeNull();
  });
});

describe("dimensions / 京房八宫宿位（纯算法 vs 校验表）", () => {
  it("八宫八阶序列与标准对照表完全一致", () => {
    for (const group of PALACE_FIXTURE) {
      group.guaIds.forEach((id, idx) => {
        const rank = palaceRankOf(id)!;
        expect(rank).not.toBeNull();
        expect(rank.palaceName).toBe(group.palaceName);
        expect(rank.step).toBe(idx + 1);
        expect(rank.rank).toBe(RANKS[idx]!);
      });
    }
  });

  it("listPalaces 的宫序、宫五行、本宫纯卦与八阶序列同夹具（顺序也锁死）", () => {
    const palaces = listPalaces();
    expect(palaces.length).toBe(8);
    palaces.forEach((group, i) => {
      const expected = PALACE_FIXTURE[i]!;
      expect(group.palaceName).toBe(expected.palaceName);
      expect(group.palaceElement).toBe(expected.palaceElement);
      expect(group.pureName).toBe(expected.pureName);
      expect(group.pureId).toBe(expected.pureId);
      expect(group.guaIds).toEqual(expected.guaIds);
      // 本宫纯卦必为宫下第一阶
      expect(palaceRankOf(group.pureId)).toMatchObject({ rank: "本宫纯卦", step: 1, isChun: true });
    });
  });

  it("八宫顺序即真源八宫表顺序：乾 兑 离 震 巽 坎 艮 坤", () => {
    expect(listPalaces().map((g) => g.pureName)).toEqual(["乾", "兑", "离", "震", "巽", "坎", "艮", "坤"]);
    expect(listPalaces().map((g) => g.palaceElement)).toEqual(["金", "金", "火", "木", "木", "水", "土", "土"]);
  });

  it("八宫恰好划分 64 卦，无重叠无遗漏（listPalaces 与 palaceRankOf 同源）", () => {
    const all = listPalaces().flatMap((g) => g.guaIds);
    expect(all.length).toBe(64);
    expect(new Set(all).size).toBe(64);
    expect([...all].sort((a, b) => a - b)).toEqual([...Array(64)].map((_, i) => i + 1));
    for (const id of all) {
      expect(palaceRankOf(id)!.palaceName).toBe(
        listPalaces().find((g) => g.guaIds.includes(id))!.palaceName
      );
    }
  });

  it("64 卦全部有归属，且每宫恰好 8 卦、阶序连续", () => {
    const seen = new Map<string, number>();
    for (let id = 1; id <= 64; id += 1) {
      const rank = palaceRankOf(id)!;
      expect(rank).not.toBeNull();
      seen.set(rank.palaceName, (seen.get(rank.palaceName) ?? 0) + 1);
    }
    expect(seen.size).toBe(8);
    for (const count of seen.values()) expect(count).toBe(8);
  });

  it("世应与游魂/归魂标记符合京房定例", () => {
    expect(palaceRankOf(1)).toMatchObject({ rank: "本宫纯卦", shi: 6, ying: 3, isChun: true });
    expect(palaceRankOf(44)).toMatchObject({ rank: "一世卦", shi: 1, ying: 4 });
    expect(palaceRankOf(35)).toMatchObject({ rank: "游魂卦", shi: 4, ying: 1, isYouHun: true });
    expect(palaceRankOf(14)).toMatchObject({ rank: "归魂卦", shi: 3, ying: 6, isGuiHun: true });
    expect(palaceRankOf(50)).toMatchObject({
      palaceName: "离宫",
      palaceElement: "火",
      pureId: 30,
      pureName: "离",
      rank: "二世卦",
      shi: 2,
      ying: 5,
      step: 3
    });
    // 离宫归魂为天火同人（第 13 卦），非鼎卦
    expect(palaceRankOf(13)).toMatchObject({ rank: "归魂卦", step: 8, isGuiHun: true });
  });

  it("非法 id 返回 null", () => {
    expect(palaceRankOf(0)).toBeNull();
    expect(palaceRankOf(65)).toBeNull();
    expect(palaceRankOf(1.5)).toBeNull();
    expect(palaceRankOf(Number.NaN)).toBeNull();
  });
});

describe("dimensions / 十二辟卦", () => {
  it("十二消息卦按消息序识别且时令串与既有约定一致", () => {
    const expected: Array<[number, number, string]> = [
      [24, 1, "子月·冬至 (一阳初生)"],
      [19, 2, "丑月·大寒 (二阳临门)"],
      [11, 3, "寅月·立春 (三阳开泰)"],
      [34, 4, "卯月·春分 (四阳大壮)"],
      [43, 5, "辰月·清明 (五阳决阴)"],
      [1, 6, "巳月·立夏 (六阳纯阳)"],
      [44, 7, "午月·夏至 (一阴初生)"],
      [33, 8, "未月·大暑 (二阴潜退)"],
      [12, 9, "申月·立秋 (三阴天地不交)"],
      [20, 10, "酉月·秋分 (四阴风地观)"],
      [23, 11, "戌月·霜降 (五阴剥落)"],
      [2, 12, "亥月·立冬 (六阴纯阴)"]
    ];
    for (const [id, index, label] of expected) {
      expect(xiaoXiIndexOf(id)).toBe(index);
      expect(isPigua(id)).toBe(true);
      const info = xiaoXiOf(id)!;
      expect(info.index).toBe(index);
      expect(info.label).toBe(label);
      expect(info.yangCount + info.yinCount).toBe(6);
    }
  });

  it("恰好只有 12 卦为辟卦", () => {
    const ids = Array.from({ length: 64 }, (_, i) => i + 1).filter((id) => isPigua(id));
    expect(ids.length).toBe(12);
  });

  it("非辟卦返回 null", () => {
    expect(xiaoXiIndexOf(50)).toBeNull();
    expect(xiaoXiOf(50)).toBeNull();
    expect(isPigua(3)).toBe(false);
  });

  it("非法 id 返回 null", () => {
    expect(xiaoXiIndexOf(0)).toBeNull();
    expect(xiaoXiOf(65)).toBeNull();
  });
});

describe("dimensions / 卦德主轴与爻画描述", () => {
  it("由上下卦德组合出主轴（鼎 = 外明内顺）", () => {
    const de = guaDeOf("离", "巽")!;
    expect(de.main).toBe("外明内顺");
    expect(de.sub).toBe("光明丽附 · 顺入渗透");
  });

  it("八纯卦取「内外皆X」以免堆切", () => {
    const de = guaDeOf("乾", "乾")!;
    expect(de.main).toBe("内外皆健");
    expect(de.sub).toBe("刚健不息");
  });

  it("未知八卦名返回 null", () => {
    expect(guaDeOf("无", "巽")).toBeNull();
    expect(guaDeOf("离", "无")).toBeNull();
  });

  it("三爻阴阳串可读化", () => {
    expect(describeTrigramLines([1, 0, 1])).toBe("阳阴阳");
    expect(describeTrigramLines([0, 0, 1])).toBe("阴阴阳");
    expect(() => describeTrigramLines([1, 0])).toThrow();
    expect(() => describeTrigramLines([1, 0, 2])).toThrow();
  });

  it("取本卦上下卦三爻爻画", () => {
    expect(trigramBitsOfHexagram(50)).toEqual({ lower: [0, 1, 1], upper: [1, 0, 1] });
    expect(trigramBitsOfHexagram(1)).toEqual({ lower: [1, 1, 1], upper: [1, 1, 1] });
  });
});
