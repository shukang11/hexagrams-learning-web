/**
 * 原型内嵌卦数据契约：prototypes/gua-index.html 的 HEX_FULL_DATA 中
 * 「派生字段」必须与 packages/core 纯算法推导一致。
 *
 * 背景：该原型内嵌了一份 64 卦缓存（离线可双击打开）。历史上它曾出现
 * 「辟卦节气写错（观=白露、剥=寒露、大壮=惊蛰）」「鼎卦八宫误记归魂卦」一类
 * 数据错误——原型是设计参考，但错误数据会误导读者，故加此守卫。
 *
 * 与 check-design-tokens.test.ts 同属 `bun run check:prototypes` 系列。
 */
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import {
  getTrigramMeta,
  hexagramFullName,
  palaceRankOf,
  xiaoXiOf
} from "../packages/core/src/dimensions";
import { idToBits } from "../packages/core/src/hexagram";
import { pairRelationOf } from "../packages/core/src/pair-relations";

const PROTOTYPE_PATH = "prototypes/gua-index.html";

const PALACE_CODE: Record<string, string> = {
  乾宫: "qian",
  兑宫: "dui",
  离宫: "li",
  震宫: "zhen",
  巽宫: "xun",
  坎宫: "kan",
  艮宫: "gen",
  坤宫: "kun"
};

interface ProtoEntry {
  id: number;
  name: string;
  upper: string;
  lower: string;
  fullName: string;
  upperNature: string;
  lowerNature: string;
  bits: number[];
  palace: string;
  palaceCode: string;
  wuxing: string;
  rank: string;
  shi: number;
  ying: number;
  isChun: boolean;
  isYouHun: boolean;
  isGuiHun: boolean;
  xiaoXi: string | null;
}

function loadProtoEntries(): ProtoEntry[] {
  const html = readFileSync(PROTOTYPE_PATH, "utf8");
  const match = html.match(/const HEX_FULL_DATA = (\[[\s\S]*?\n\]);/);
  if (!match) throw new Error(`${PROTOTYPE_PATH} 中未找到 HEX_FULL_DATA 数据块`);
  return JSON.parse(match[1]!) as ProtoEntry[];
}

describe("原型内嵌卦数据契约（gua-index.html）", () => {
  const entries = loadProtoEntries();

  it("缓存 64 卦且 id 完整无重复", () => {
    expect(entries.length).toBe(64);
    expect(new Set(entries.map((e) => e.id)).size).toBe(64);
  });

  it("八宫宿位、阶位、世应、游魂/归魂、宫位五行与 core 推导一致", () => {
    const mismatches: string[] = [];
    for (const entry of entries) {
      const palace = palaceRankOf(entry.id);
      if (!palace) {
        mismatches.push(`#${entry.id} ${entry.name}: core 无法推导八宫`);
        continue;
      }
      const expected = {
        palace: palace.palaceName,
        palaceCode: PALACE_CODE[palace.palaceName],
        wuxing: palace.palaceElement,
        rank: palace.rank,
        shi: palace.shi,
        ying: palace.ying,
        isChun: palace.isChun,
        isYouHun: palace.isYouHun,
        isGuiHun: palace.isGuiHun
      } as const;
      for (const [field, value] of Object.entries(expected)) {
        const actual = entry[field as keyof ProtoEntry];
        if (actual !== value) {
          mismatches.push(`#${entry.id} ${entry.name} ${field}: ${JSON.stringify(actual)} ≠ ${JSON.stringify(value)}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("十二辟卦时令（月建·节气·消长）与 core 一致", () => {
    const mismatches: string[] = [];
    for (const entry of entries) {
      const xiaoXi = xiaoXiOf(entry.id);
      const expected = xiaoXi ? xiaoXi.label : null;
      if (entry.xiaoXi !== expected) {
        mismatches.push(`#${entry.id} ${entry.name} xiaoXi: ${JSON.stringify(entry.xiaoXi)} ≠ ${JSON.stringify(expected)}`);
      }
    }
    expect(mismatches).toEqual([]);
    // 至少覆盖 12 个消息卦，避免数据整体丢失后被静默跳过
    expect(entries.filter((e) => e.xiaoXi !== null).length).toBe(12);
  });

  it("卦全名与上下卦自然象与 core 一致", () => {
    const mismatches: string[] = [];
    for (const entry of entries) {
      const upper = getTrigramMeta(entry.upper);
      const lower = getTrigramMeta(entry.lower);
      if (!upper || !lower) {
        mismatches.push(`#${entry.id} ${entry.name}: 未知八卦名`);
        continue;
      }
      const expected = {
        fullName: hexagramFullName(entry.name, entry.upper, entry.lower),
        upperNature: upper.nature,
        lowerNature: lower.nature
      } as const;
      for (const [field, value] of Object.entries(expected)) {
        const actual = entry[field as keyof ProtoEntry];
        if (actual !== value) {
          mismatches.push(`#${entry.id} ${entry.name} ${field}: ${JSON.stringify(actual)} ≠ ${JSON.stringify(value)}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("六爻爻画与 core 的 idToBits 一致", () => {
    const mismatches: string[] = [];
    for (const entry of entries) {
      const expected = idToBits(entry.id);
      if (JSON.stringify(entry.bits) !== JSON.stringify(expected)) {
        mismatches.push(`#${entry.id} ${entry.name}: ${JSON.stringify(entry.bits)} ≠ ${JSON.stringify(expected)}`);
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("文王 32 对偶的关系标签与 core 判定一致", () => {
    // 原型在 renderWenwangView 中由内嵌 bits 现算「覆 / 变」，此处用同一算法复现，
    // 并与 core 的 pairRelationOf 逐对对比——两处判定必须永远一致。
    const byId = new Map(entries.map((e) => [e.id, e]));
    const mismatches: string[] = [];
    for (let pairIdx = 1; pairIdx <= 32; pairIdx++) {
      const firstId = pairIdx * 2 - 1;
      const secondId = pairIdx * 2;
      const first = byId.get(firstId)!;
      const second = byId.get(secondId)!;
      const protoRelation = [...first.bits].reverse().join("") === second.bits.join("") ? "覆" : "变";
      const coreRelation = pairRelationOf(firstId, secondId);
      if (protoRelation !== coreRelation) {
        mismatches.push(`第 ${pairIdx} 对 (#${firstId}/#${secondId}): 原型 ${protoRelation} ≠ core ${coreRelation}`);
      }
    }
    expect(mismatches).toEqual([]);
  });
});
