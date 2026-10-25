import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { zhanShiOf } from "./index";

describe("占时", () => {
  test("23:00 换日柱，生肖跟日支而不是农历生肖接口", async () => {
    const before = await zhanShiOf(new Date("2026-02-03T14:59:00.000Z"));
    expect(before.wall).toEqual({ year: 2026, month: 2, day: 3, hour: 22, minute: 59, second: 0 });
    expect(before.day).toEqual({ stem: "戊", branch: "申", name: "戊申" });
    expect(before.hour.branch).toBe("亥");

    const at = await zhanShiOf(new Date("2026-02-03T15:00:00.000Z"));
    expect(at.wall.hour).toBe(23);
    expect(at.day).toEqual({ stem: "己", branch: "酉", name: "己酉" });
    expect(at.hour.branch).toBe("子");
    expect(at.animal).toBe("鸡");
  });

  test("立春按秒换月柱", async () => {
    const before = await zhanShiOf(new Date("2026-02-03T20:02:07.000Z"));
    const at = await zhanShiOf(new Date("2026-02-03T20:02:08.000Z"));
    expect(before.wall).toMatchObject({ day: 4, hour: 4, minute: 2, second: 7 });
    expect(before.month.branch).toBe("丑");
    expect(at.wall.second).toBe(8);
    expect(at.month.branch).toBe("寅");
    expect(at.month.name).toBe("庚寅");
  });

  test("惊蛰按分换月支", async () => {
    const before = await zhanShiOf(new Date("2026-03-05T13:58:59.000Z"));
    const at = await zhanShiOf(new Date("2026-03-05T13:59:00.000Z"));
    expect(before.wall).toMatchObject({ hour: 21, minute: 58, second: 59 });
    expect(before.month.branch).toBe("寅");
    expect(at.wall).toMatchObject({ hour: 21, minute: 59, second: 0 });
    expect(at.month.branch).toBe("卯");
  });

  test("上海午夜是 0 点，日柱用 23:00 换日之后的那一天", async () => {
    const at = await zhanShiOf(new Date("2026-02-03T16:00:00.000Z"));
    expect(at.wall).toEqual({ year: 2026, month: 2, day: 4, hour: 0, minute: 0, second: 0 });
    expect(at.day.name).toBe("己酉");
    expect(at.hour.branch).toBe("子");
  });

  test("无效日期抛错", async () => {
    await expect(zhanShiOf(new Date(Number.NaN))).rejects.toThrow(/^占时必须是有效的 Date$/);
  });

  test("起卦文件不改占时", () => {
    const casting = readFileSync(new URL("./casting.ts", import.meta.url), "utf8");
    expect(casting).not.toContain("zhanShiOf");
    expect(casting).not.toContain("getDayInGanZhiExact");
  });
});
