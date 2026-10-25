import { castSheet, type CastSheet } from "./cast-sheet";
import { hourLabelOf } from "./stem-branch-tables";
import type { CastingResult, HexagramDetail, TrigramSymbol } from "./types";

/**
 * JSON 输出格式：结构化对象 + 自然语言卦名，供外部大模型稳定解析。
 * 与 buildPromptTemplate 共享同一份输入（result, primary detail），
 * 可选传变卦 detail 以携带变卦摘要（缺省时仅含 id）；
 * 可选传八卦象意（本卦上下卦，来自 @hlw/data/trigrams）以增强上下文。
 * 不传卦单时仍写出 lines 和占时。计时项为 null，缺占时不能靠省掉键来表示。
 */
export function buildJsonTemplate(
  result: CastingResult,
  detail: HexagramDetail,
  changedDetail?: HexagramDetail,
  trigramSymbols?: { lower?: TrigramSymbol | null; upper?: TrigramSymbol | null },
  sheet?: CastSheet
): string {
  const primary: Record<string, unknown> = {
    id: detail.id,
    name: detail.name,
    trigrams: `${detail.lowerTrigram}下 ${detail.upperTrigram}上`,
    keywords: detail.keywords
  };
  if (trigramSymbols?.lower || trigramSymbols?.upper) {
    primary.trigramSymbols = {
      lower: trigramSymbols.lower ?? null,
      upper: trigramSymbols.upper ?? null
    };
  }
  const facts = sheet ?? castSheet(result.lines, null);
  const payload = {
    format: "hexagram-result",
    version: 2,
    source: result.source,
    primary,
    changingLines: result.changingLines,
    changed: changedDetail
      ? {
          id: changedDetail.id,
          name: changedDetail.name,
          trigrams: `${changedDetail.lowerTrigram}下 ${changedDetail.upperTrigram}上`
        }
      : { id: result.changedHexagramId },
    guaci: detail.guaci,
    yaoci: detail.yaoci,
    month: facts.month,
    day: facts.day,
    hour: facts.hour,
    animal: facts.animal,
    lines: facts.lines,
    groups: facts.groups,
    shiDong: facts.shiDong
  };
  return JSON.stringify(payload, null, 2);
}

function factBlock(sheet: CastSheet): string[] {
  return [
    "占时与爻支：",
    `- 月建：${sheet.month?.name ?? "无"}`,
    `- 日柱：${sheet.day?.name ?? "无"}`,
    `- 时辰：${sheet.hour ? hourLabelOf(sheet.hour.branch) : "无"}`,
    `- 日支生肖：${sheet.animal ?? "无"}`,
    ...sheet.lines.map((line) => {
      const role = line.role ? ` ${line.role}` : "";
      return `- ${line.pos}. ${line.name} ${line.wangShuai ?? "无"} ${line.liuShen ?? "无"}${role}`;
    })
  ];
}

export function buildPromptTemplate(
  result: CastingResult,
  detail: HexagramDetail,
  sheet?: CastSheet
): string {
  const facts = sheet ?? castSheet(result.lines, null);
  const moving = result.changingLines.length ? result.changingLines.join("、") : "无动爻";
  const yaoci = detail.yaoci.map((line, idx) => `${idx + 1}. ${line}`).join("\n");
  return [
    "请基于以下信息做结构化分析：",
    "",
    "问题背景：",
    "- （用户自行补充）",
    "",
    "起卦结果：",
    `- 本卦：${detail.name}（#${result.primaryHexagramId}）`,
    `- 动爻：${moving}`,
    `- 变卦序号：#${result.changedHexagramId}`,
    `- 起卦方式：${result.source === "random" ? "随机模拟" : "手动录入"}`,
    ...factBlock(facts),
    "",
    "卦辞：",
    detail.guaci,
    "",
    "爻辞：",
    yaoci,
    "",
    "请输出：",
    "1. 关键象义",
    "2. 有利与风险点",
    "3. 可执行建议（短期/中期）"
  ].join("\n");
}
