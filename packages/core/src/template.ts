import type { CastingResult, HexagramDetail } from "./types";

export function buildPromptTemplate(result: CastingResult, detail: HexagramDetail): string {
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
