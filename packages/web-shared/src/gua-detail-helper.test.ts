import { describe, it, expect } from "bun:test";
import { parseXiang, parseYaoList, parseGuaci, splitInlineNote } from "./gua-detail-helper";

describe("gua-detail-helper", () => {
  it("parseXiang 能够准确解析大象传与小象传", () => {
    const rawXiang = `**大象**：木上有火，鼎；君子以正位凝命。

**小象**：
- 初六：鼎颠趾，未悖也；利出否，以从贵也。
- 九二：鼎有实，慎所之也；我仇有疾，终无尤也。
- 九三：鼎耳革，失其义也。
- 九四：覆公餗，信如何也。
- 六五：鼎黄耳金铉，中以为实也。
- 上九：玉铉在上，刚柔节也。`;

    const parsed = parseXiang(rawXiang);
    expect(parsed.daxiang).toBe("木上有火，鼎；君子以正位凝命。");
    expect(parsed.xiaoxiang[1]).toBe("鼎颠趾，未悖也；利出否，以从贵也。");
    expect(parsed.xiaoxiang[2]).toBe("鼎有实，慎所之也；我仇有疾，终无尤也。");
    expect(parsed.xiaoxiang[5]).toBe("鼎黄耳金铉，中以为实也。");
    expect(parsed.xiaoxiang[6]).toBe("玉铉在上，刚柔节也。");
  });

  it("parseYaoList 能够正确识别六爻位序、阳爻阴爻及当位状态", () => {
    // 鼎卦：初六(阴,1失位), 九二(阳,2失位), 九三(阳,3得位), 九四(阳,4失位), 六五(阴,5失位), 上九(阳,6失位)
    // bits: [false, true, true, true, false, true]
    const yaoci = [
      "初六：鼎颠趾，利出否，得妾以其子，无咎。",
      "九二：鼎有实，我仇有疾，不我能即，吉。",
      "九三：鼎耳革，其行塞，雉膏不食，方雨亏悔，终吉。",
      "九四：鼎折足，覆公餗，其形渥，凶。",
      "六五：鼎黄耳金铉，利贞。",
      "上九：鼎玉铉，大吉，无不利。"
    ];
    const bits = [false, true, true, true, false, true];
    const parsed = parseYaoList(yaoci, bits, { 1: "鼎颠趾，未悖也" });

    expect(parsed.length).toBe(6);
    expect(parsed[0].name).toBe("初六");
    expect(parsed[0].isYang).toBe(false);
    expect(parsed[0].yaoValue).toBe(8);
    expect(parsed[0].xiaoxiang).toBe("鼎颠趾，未悖也");
    expect(parsed[0].ci).toBe("鼎颠趾，利出否，得妾以其子，无咎。");

    expect(parsed[2].name).toBe("九三");
    expect(parsed[2].isYang).toBe(true);
    expect(parsed[2].natureLabel).toBe("阳刚 · 得位"); // 3位阳爻得位
  });

  it("splitInlineNote 拆出行内标注，且只取首个、其余原样保留", () => {
    expect(splitInlineNote("元亨利贞。")).toEqual({ text: "元亨利贞。" });
    expect(splitInlineNote("元亨利贞。（note：四德俱全。）"))
      .toEqual({ text: "元亨利贞。", note: "四德俱全。" });
    // 第二个标注不吞掉：留在正文里，不静默丢弃
    expect(splitInlineNote("甲。（note：一）（note：二）"))
      .toEqual({ text: "甲。（note：二）", note: "一" });
  });

  it("parseGuaci 拆出卦辞标注（真源里的 `（note：…）` 不再以字面量漏给读者）", () => {
    const parsed = parseGuaci("乾：元亨利贞。（note：元亨利贞——四德俱全。）");
    expect(parsed.text).toBe("乾：元亨利贞。");
    expect(parsed.note).toBe("元亨利贞——四德俱全。");
    // 无标注 / 空串都退化为纯文本，不产生空 note 字段
    expect(parseGuaci("升：元亨，用见大人，勿恤，南征吉。")).toEqual({
      text: "升：元亨，用见大人，勿恤，南征吉。"
    });
    expect(parseGuaci(undefined)).toEqual({ text: "" });
  });

  it("parseYaoList 把爻辞里的标注拆进 note 字段（字面量不得进入 ci）", () => {
    // 六爻位序：初爻为阴（初六），上爻为阳（上九）——与 bits 保持一致。
    const yaoci = [
      "初六：允升，大吉。",
      "",
      "",
      "",
      "",
      "上九：亢龙有悔。（note：物极必反，宜知进知退。）"
    ];
    const bits = [false, false, false, false, false, true];
    const parsed = parseYaoList(yaoci, bits, {});
    expect(parsed[0].ci).toBe("允升，大吉。");
    expect(parsed[0].note).toBeUndefined();
    expect(parsed[5].ci).toBe("亢龙有悔。");
    expect(parsed[5].note).toBe("物极必反，宜知进知退。");
  });
});
