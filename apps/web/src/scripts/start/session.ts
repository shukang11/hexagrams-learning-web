// 起卦台共用的「问事输入」与「跳转至详解」。
// 四个模式面板都有一次「带上问事文本 → 生成 /result 链接 → 跳转」，
// 抽到一处后，参数拼装与问事取值只有一份真源。
import { castManual, type CastingSource, type LineValue } from "@hlw/core";
import { buildResultHref } from "../../lib/url";
import { byId } from "./dom";

/** 当前问事文本（可选，仅存于本地，不上传）。 */
export function currentQuestion(): string | undefined {
  return byId<HTMLInputElement>("cast-question")?.value?.trim() || undefined;
}

/** 把六爻值转成分享链接（h/m/src），并携带问事参数。 */
export function hrefFromLines(lines: readonly LineValue[], source: CastingSource): string {
  const result = castManual([...lines]);
  return buildResultHref(
    { h: result.primaryHexagramId, m: result.changingLines, src: source },
    currentQuestion(),
  );
}

/** 生成链接并跳转到 /result。 */
export function goToResult(lines: readonly LineValue[], source: CastingSource): void {
  window.location.href = hrefFromLines(lines, source);
}

/** 绑定问事输入框的清空按钮。 */
export function initQuestionInput(): void {
  const questionInput = byId<HTMLInputElement>("cast-question");
  const clearBtn = byId("clear-question-btn");

  // 接受首页 /start?q=... 的问事预填
  const initial = new URLSearchParams(window.location.search).get("q")?.trim();
  if (initial && questionInput) questionInput.value = initial;

  clearBtn?.addEventListener("click", () => {
    if (!questionInput) return;
    questionInput.value = "";
    questionInput.focus();
  });
}
