import { decodeShare, encodeShare, type SharePayload } from "@hlw/core";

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

