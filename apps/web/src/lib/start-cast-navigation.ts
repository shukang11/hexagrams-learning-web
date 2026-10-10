import { castManual, type CastingSource, type LineValue } from "@hlw/core";
import { buildResultHref } from "@/lib/url";

/** 把六爻值转成分享链接（h/m/src），并携带问事参数。 */
export function hrefFromLines(
  lines: readonly LineValue[],
  source: CastingSource,
  question?: string,
): string {
  const result = castManual([...lines]);
  const q = question?.trim() || undefined;
  return buildResultHref(
    { h: result.primaryHexagramId, m: result.changingLines, src: source },
    q,
  );
}

/** 生成链接并跳转到 /result。 */
export function goToResult(
  lines: readonly LineValue[],
  source: CastingSource,
  question?: string,
): void {
  window.location.href = hrefFromLines(lines, source, question);
}
