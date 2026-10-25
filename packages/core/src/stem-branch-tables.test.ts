import { describe, expect, test } from "bun:test";
import { sexagenaryAt } from "./ganzhi";
import {
  animalOf,
  groupsAmong,
  hiddenStems,
  hourLabelOf,
  naYin,
  stemWuHe,
} from "./index";

describe("天干五合", () => {
  test("五对和它们的目标五行", () => {
    expect(stemWuHe("甲", "己")).toEqual({ stems: ["甲", "己"], wuXing: "土" });
    expect(stemWuHe("己", "甲")).toEqual({ stems: ["甲", "己"], wuXing: "土" });
    expect(stemWuHe("乙", "庚")).toEqual({ stems: ["乙", "庚"], wuXing: "金" });
    expect(stemWuHe("丙", "辛")).toEqual({ stems: ["丙", "辛"], wuXing: "水" });
    expect(stemWuHe("丁", "壬")).toEqual({ stems: ["丁", "壬"], wuXing: "木" });
    expect(stemWuHe("戊", "癸")).toEqual({ stems: ["戊", "癸"], wuXing: "火" });
  });

  test("合法但不五合时返回空", () => {
    expect(stemWuHe("甲", "乙")).toBeNull();
    expect(stemWuHe("甲", "甲")).toBeNull();
  });

  test("未知天干抛错", () => {
    expect(() => stemWuHe("午", "甲")).toThrow(/^未知天干：午$/);
  });
});

describe("地支合会", () => {
  test("乾的六支有申子辰三合水和寅午戌三合火", () => {
    expect(groupsAmong(["子", "寅", "辰", "午", "申", "戌"])).toEqual([
      { kind: "三合", branches: ["申", "子", "辰"], wuXing: "水" },
      { kind: "三合", branches: ["寅", "午", "戌"], wuXing: "火" },
    ]);
  });

  test("三会按固定顺序，跨在两组里的半合仍要报", () => {
    expect(groupsAmong(["辰", "卯", "寅"])).toEqual([
      { kind: "三会", branches: ["寅", "卯", "辰"], wuXing: "木" },
    ]);
    expect(groupsAmong(["亥", "子", "丑", "寅", "卯", "辰"])).toEqual([
      { kind: "三会", branches: ["寅", "卯", "辰"], wuXing: "木" },
      { kind: "三会", branches: ["亥", "子", "丑"], wuXing: "水" },
      { kind: "半合", branches: ["子", "辰"], wuXing: "水" },
      { kind: "半合", branches: ["亥", "卯"], wuXing: "木" },
    ]);
  });

  test("带中神才是半合，缺中神没有组", () => {
    expect(groupsAmong(["申", "子"])).toEqual([{ kind: "半合", branches: ["申", "子"], wuXing: "水" }]);
    expect(groupsAmong(["子", "辰"])).toEqual([{ kind: "半合", branches: ["子", "辰"], wuXing: "水" }]);
    expect(groupsAmong(["申", "辰"])).toEqual([]);
    expect(groupsAmong(["寅", "戌"])).toEqual([]);
    expect(groupsAmong(["巳", "丑"])).toEqual([]);
    expect(groupsAmong(["亥", "未"])).toEqual([]);
  });

  test("三合已经齐了就不再另报半合", () => {
    expect(groupsAmong(["申", "子", "辰"])).toEqual([
      { kind: "三合", branches: ["申", "子", "辰"], wuXing: "水" },
    ]);
  });

  test("空数组和重复地支", () => {
    expect(groupsAmong([])).toEqual([]);
    expect(groupsAmong(["申", "申", "子"])).toEqual([
      { kind: "半合", branches: ["申", "子"], wuXing: "水" },
    ]);
  });

  test("未知地支抛错", () => {
    expect(() => groupsAmong(["甲"])).toThrow(/^未知地支：甲$/);
  });
});

describe("藏干", () => {
  test("子只有癸，丑是己癸辛", () => {
    expect(hiddenStems("子")).toEqual([{ role: "本气", stem: "癸" }]);
    expect(hiddenStems("丑")).toEqual([
      { role: "本气", stem: "己" },
      { role: "中气", stem: "癸" },
      { role: "余气", stem: "辛" },
    ]);
  });

  test("十二支的本气中气余气", () => {
    expect(hiddenStems("寅").map((item) => item.stem)).toEqual(["甲", "丙", "戊"]);
    expect(hiddenStems("卯").map((item) => item.stem)).toEqual(["乙"]);
    expect(hiddenStems("辰").map((item) => item.stem)).toEqual(["戊", "乙", "癸"]);
    expect(hiddenStems("巳").map((item) => item.stem)).toEqual(["丙", "庚", "戊"]);
    expect(hiddenStems("午").map((item) => item.stem)).toEqual(["丁", "己"]);
    expect(hiddenStems("未").map((item) => item.stem)).toEqual(["己", "丁", "乙"]);
    expect(hiddenStems("申").map((item) => item.stem)).toEqual(["庚", "壬", "戊"]);
    expect(hiddenStems("酉").map((item) => item.stem)).toEqual(["辛"]);
    expect(hiddenStems("戌").map((item) => item.stem)).toEqual(["戊", "辛", "丁"]);
    expect(hiddenStems("亥").map((item) => item.stem)).toEqual(["壬", "甲"]);
  });

  test("未知地支抛错", () => {
    expect(() => hiddenStems("甲")).toThrow(/^未知地支：甲$/);
  });
});

describe("纳音", () => {
  const names = [
    "海中金",
    "炉中火",
    "大林木",
    "路旁土",
    "剑锋金",
    "山头火",
    "涧下水",
    "城头土",
    "白蜡金",
    "杨柳木",
    "泉中水",
    "屋上土",
    "霹雳火",
    "松柏木",
    "长流水",
    "沙中金",
    "山下火",
    "平地木",
    "壁上土",
    "金箔金",
    "覆灯火",
    "天河水",
    "大驿土",
    "钗钏金",
    "桑柘木",
    "大溪水",
    "沙中土",
    "天上火",
    "石榴木",
    "大海水",
  ];

  test("甲子是海中金，甲丑不是一甲子", () => {
    expect(naYin("甲", "子")).toEqual({
      index: 0,
      stem: "甲",
      branch: "子",
      name: "甲子",
      naYin: "海中金",
      wuXing: "金",
    });
    expect(() => naYin("甲", "丑")).toThrow(/^不是一甲子：甲丑$/);
  });

  test("六十甲子两两共用纳音，五行取名字末字", () => {
    for (let index = 0; index < 60; index += 1) {
      const pair = sexagenaryAt(index);
      const record = naYin(pair.stem, pair.branch);
      expect(record.naYin).toBe(names[Math.floor(index / 2)]);
      expect(record.wuXing).toBe(record.naYin.slice(-1));
      expect(record.name).toBe(pair.name);
    }
  });
});

describe("生肖和时辰", () => {
  test("十二支对照", () => {
    expect(
      ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"].map((branch) => [
        animalOf(branch),
        hourLabelOf(branch),
      ]),
    ).toEqual([
      ["鼠", "子时"],
      ["牛", "丑时"],
      ["虎", "寅时"],
      ["兔", "卯时"],
      ["龙", "辰时"],
      ["蛇", "巳时"],
      ["马", "午时"],
      ["羊", "未时"],
      ["猴", "申时"],
      ["鸡", "酉时"],
      ["狗", "戌时"],
      ["猪", "亥时"],
    ]);
  });

  test("未知地支抛错，空白不裁剪", () => {
    expect(() => animalOf("")).toThrow(/^未知地支：$/);
    expect(() => hourLabelOf(" 子")).toThrow(/^未知地支： 子$/);
  });
});
