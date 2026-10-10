import { describe, expect, it } from "bun:test";
import { listHexagramDetails } from "@hlw/data/detail";
import {
  buildMoreDimensions,
  buildTeachingModules,
  buildTeachingPayload,
  firstTuanClause,
  type TeachingRelationsInput
} from "./gua-teaching";

const DING = {
  id: 50,
  name: "鼎",
  upperTrigram: "离",
  lowerTrigram: "巽",
  tuan:
    "鼎，象也。以木巽火，亨饪也。圣人亨以享上帝，而大亨以养圣贤。巽而耳目聪明，柔进而上行，得中而应乎刚，是以元亨。",
  keywords: ["更新", "成器", "养贤"]
};

const DING_RELATIONS: TeachingRelationsInput = {
  cuo: { name: "屯", slug: "zhun" },
  zong: { name: "革", slug: "ge" },
  hu: { name: "夬", slug: "guai" },
  prevName: "革",
  nextName: "震"
};

describe("gua-teaching / 首句提取", () => {
  it("提取《彖传》首个句号前的原文", () => {
    expect(firstTuanClause(DING.tuan)).toBe("鼎，象也。");
    expect(firstTuanClause("《彖》曰：大哉乾元，万物资始，乃统天。")).toBe("大哉乾元，万物资始，乃统天。");
  });

  it("无彖传或空串返回空", () => {
    expect(firstTuanClause(undefined)).toBe("");
    expect(firstTuanClause("")).toBe("");
  });
});

describe("gua-teaching / 五维模块（鼎卦）", () => {
  const modules = buildTeachingModules(DING);

  it("恰好五个维度且顺序固定", () => {
    expect(modules.map((m) => m.key)).toEqual(["upper", "lower", "wuxing", "palace", "nature"]);
  });

  it("上卦/下卦：显示值、层级与爻画推导正确", () => {
    const upper = modules[0]!;
    expect(upper.layer).toContain("L0");
    expect(upper.label).toBe("上卦（外卦）");
    expect(upper.value).toBe("离 ☲ 火");
    expect(upper.sub).toBe("日丽中天 · 明也");
    expect(upper.logic).toContain("阳阴阳");
    expect(upper.cite).toContain("离，丽也");

    const lower = modules[1]!;
    expect(lower.label).toBe("下卦（内卦）");
    expect(lower.value).toBe("巽 ☴ 风");
    expect(lower.logic).toContain("阴阳阳");
  });

  it("五行气化：木生火·下生上，出处引彖传原文", () => {
    const wuxing = modules[2]!;
    expect(wuxing.value).toBe("木生火 · 下生上");
    expect(wuxing.plain).toContain("从下往上的滋养");
    expect(wuxing.logic).toContain("木→火→土→金→水→木");
    expect(wuxing.cite).toBe("《周易·彖传》：「鼎，象也。」");
  });

  it("八宫宿位：离宫二世卦（世2应5），非归魂", () => {
    const palace = modules[3]!;
    expect(palace.value).toBe("离宫属火");
    expect(palace.sub).toBe("第三变「二世卦」 · 世2应5");
    expect(palace.plain).toContain("演化途中");
    expect(palace.cite).toContain("京氏易传");
  });

  it("卦德主轴：外明内顺，并给出《说卦传》正字", () => {
    const nature = modules[4]!;
    expect(nature.layer).toContain("L3");
    expect(nature.value).toBe("外明内顺");
    expect(nature.sub).toBe("光明丽附 · 顺入渗透");
    expect(nature.logic).toContain("《说卦传》作「入」");
    expect(nature.cite).toBe("《周易·彖传》：「鼎，象也。」");
  });

  it("无彖传时出处退回《说卦传》（优雅降级）", () => {
    const modules = buildTeachingModules({ ...DING, tuan: undefined });
    expect(modules[2]!.cite).toContain("说卦传");
    expect(modules[4]!.cite).toContain("说卦传");
  });

  it("未知八卦名抛错（数据契约破坏不静默降级）", () => {
    expect(() => buildTeachingModules({ ...DING, upperTrigram: "无" })).toThrow();
    expect(() => buildTeachingModules({ ...DING, lowerTrigram: "无" })).toThrow();
  });
});

describe("gua-teaching / 更多维度", () => {
  it("包含错综互与辟卦、序位、关键词", () => {
    const more = buildMoreDimensions(DING, DING_RELATIONS);
    const labels = more.links.map((l) => l.label);
    expect(labels).toContain("综卦（上下倒转）");
    expect(labels).toContain("错卦（阴阳全反）");
    expect(labels).toContain("互卦（事态中程内核）");
    expect(more.links[0]!.href).toBe("/gua/ge");
    expect(more.links.find((l) => l.label.includes("辟卦"))!.value).toBe("非十二消息卦");
    expect(more.links.find((l) => l.label === "文王序位")!.value).toContain("第 50 卦");
    expect(more.links.find((l) => l.label === "核心关键词")!.value).toBe("更新 · 成器 · 养贤");
  });

  it("辟卦卦显示时令；无关系卦与无关键词时相应条目省略", () => {
    const more = buildMoreDimensions(
      { id: 24, name: "复", upperTrigram: "坤", lowerTrigram: "震" },
      { cuo: null, zong: null, hu: null, prevName: "剥", nextName: "无妄" }
    );
    expect(more.links.find((l) => l.label.includes("辟卦"))!.value).toBe("子月·冬至 (一阳初生)");
    expect(more.links.some((l) => l.label.includes("核心关键词"))).toBe(false);
    expect(more.links.length).toBe(2);
  });

  it("payload 结构完整", () => {
    const payload = buildTeachingPayload(DING, DING_RELATIONS);
    expect(payload.modules.length).toBe(5);
    expect(payload.more.title).toBe("更多维度");
  });
});

describe("gua-teaching / 全量 64 卦装配（真源数据）", () => {
  it("每卦五维文案非空、出处非空，且不抛错", () => {
    const all = listHexagramDetails();
    expect(all.length).toBe(64);
    for (const hexagram of all) {
      const modules = buildTeachingModules({
        id: hexagram.id,
        name: hexagram.name,
        upperTrigram: hexagram.upperTrigram,
        lowerTrigram: hexagram.lowerTrigram,
        tuan: hexagram.tuan,
        keywords: hexagram.keywords
      });
      for (const mod of modules) {
        expect(mod.plain.length).toBeGreaterThan(10);
        expect(mod.logic.length).toBeGreaterThan(10);
        expect(mod.cite.length).toBeGreaterThan(0);
        expect(mod.value.length).toBeGreaterThan(0);
      }
    }
  });
});
