import { decodeShare, encodeShare, type CastingSource, type SharePayload } from "@hlw/core";

/**
 * 结果来源（领域词汇 CastingSource）→ /start 起卦模式（UI 词汇）。
 * 两套词汇只在 random/coin 一处错位，映射集中在此，避免字面量散落页面。
 * 值域必须与 start.astro 的 ALL_MODES 保持一致（那边对非法值回落 coin）。
 */
const START_MODE_BY_SOURCE = {
  random: "coin",
  manual: "manual",
  number: "number",
  time: "time"
} as const satisfies Record<CastingSource, string>;

/**
 * 「重新起卦」入口：把本次结果的来源回填为 /start 深链，落到同一起卦方式。
 * 与 start.astro 的 `modeFromUrl()` 互为往返（见 url.test.ts）。
 */
export function startHrefForSource(source: CastingSource): string {
  return `/start?mode=${START_MODE_BY_SOURCE[source]}`;
}

/**
 * 构建结果页链接：卦象参数（h/m/src，可复现） + 可选问事（仅 URL 传递，不入复现负载）。
 * 注意：payload 必须是合法 SharePayload（h/m/src），传多余字段会被构建树摇剪掉。
 */
export function buildResultHref(payload: SharePayload, question?: string): string {
  const base = `/result${encodeShare(payload)}`;
  const q = question?.trim();
  return q ? `${base}&q=${encodeURIComponent(q)}` : base;
}

export function parseShareFromLocation(search: string): SharePayload | null {
  return decodeShare(new URLSearchParams(search));
}

export function getQuestionFromSearch(search: string): string | undefined {
  return new URLSearchParams(search).get("q")?.trim() || undefined;
}

