import {
  buildJsonTemplate,
  buildPromptTemplate,
  changedLineValue,
  lineTitle,
  type CastingResult,
  type HexagramDetail,
  type LinePos,
  type LineValue,
} from "@hlw/core";
import { extractDaxiang } from "@/lib/hexagram-detail";

export type ResultOutputFormat = "prompt" | "text" | "json";

export const MOVING_LINE_RULES: Record<number, string> = {
  0: "以本卦卦辞断。",
  1: "以本卦该动爻爻辞为主断。",
  2: "以本卦两动爻爻辞断，以上位者为主。",
  3: "以本卦卦辞为主、变卦卦辞为辅。",
  4: "以变卦两不变爻爻辞断，以下位者为主。",
  5: "以变卦不变之爻爻辞断。",
  6: "乾坤用九/用六，其余卦以变卦卦辞断。",
};

export function changedLinesOf(lines: LineValue[]): LineValue[] {
  return lines.map(changedLineValue);
}

export function formatCastSource(source: CastingResult["source"]): string {
  if (source === "random") return "随机起卦";
  if (source === "manual") return "手动录入";
  if (source === "number") return "数字起卦";
  return "时间起卦";
}

export function formatResultTimestamp(): string {
  return new Date().toLocaleString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function movingLineSummary(result: CastingResult): { count: number; labels: string; rule: string } {
  const count = result.changingLines.length;
  const labels = result.changingLines.map((p) => lineTitle(result.lines[p - 1]!, p)).join("、");
  const moving = count ? `（${labels}）` : "";
  return {
    count,
    labels: moving,
    rule: MOVING_LINE_RULES[count] ?? "",
  };
}

export function buildResultOutputText(
  format: ResultOutputFormat,
  result: CastingResult,
  primary: HexagramDetail,
  changed: HexagramDetail | null,
): string {
  if (format === "json") {
    return buildJsonTemplate(result, primary, changed ?? undefined);
  }
  if (format === "text") {
    const lines = [
      `本卦：${primary.name}（第${primary.id}卦）`,
      `动爻：${result.changingLines.length ? result.changingLines.map((p) => lineTitle(result.lines[p - 1]!, p)).join("、") : "无"}`,
      `变卦：${changed ? `${changed.name}（第${changed.id}卦）` : "无变卦"}`,
      "",
      `卦辞：${primary.guaci}`,
      `大象：${extractDaxiang(primary.xiang) || "—"}`,
    ];
    return lines.join("\n");
  }
  return buildPromptTemplate(result, primary);
}

export function yaoStripPositions(): LinePos[] {
  return [6, 5, 4, 3, 2, 1];
}
