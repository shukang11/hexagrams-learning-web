// 手动排爻模式：六爻点选 / 随机 / 复位 / 即时本变预览。
import { changedHexagramId, linesToHexagramId, type LinePos, type LineValue } from "@hlw/core";
import { byId, LINE_POSITIONS } from "./dom";
import { lineStatusText, renderHexagramPair } from "./hexagram-pair-preview";
import { goToResult } from "./session";

export function initManualCast(nameOf: (id: number) => string): () => void {
  /** 读取六个爻位当前选中的爻值（未选回落少阳 7，与模板 checked 默认一致）。 */
  function getManualLines(): LineValue[] {
    return LINE_POSITIONS.map((pos) => {
      const radio = document.querySelector(`input[name="manual-line-${pos}"]:checked`) as HTMLInputElement | null;
      return (radio ? parseInt(radio.value, 10) : 7) as LineValue;
    });
  }

  /** 把一组爻值写回六组单选框（随机 / 复位共用）。 */
  function setManualLines(pick: (pos: number) => LineValue): void {
    for (const pos of LINE_POSITIONS) {
      const value = pick(pos);
      const radio = document.querySelector(
        `input[name="manual-line-${pos}"][value="${value}"]`,
      ) as HTMLInputElement | null;
      if (radio) radio.checked = true;
    }
    updateManualPreview();
  }

  function updateManualPreview(): void {
    const lines = getManualLines();
    const primaryId = linesToHexagramId(lines);
    const movingPositions = lines
      .map((val, idx) => (val === 6 || val === 9 ? ((idx + 1) as LinePos) : null))
      .filter((p): p is LinePos => p !== null);
    const changedId = changedHexagramId(lines, movingPositions);

    renderHexagramPair(
      {
        primaryHexagramId: primaryId,
        changedHexagramId: changedId,
        changingLines: movingPositions,
        lines,
      },
      "manual",
      nameOf,
    );

    // 每爻右侧的状态文案
    for (const pos of LINE_POSITIONS) {
      const textEl = byId(`manual-text-${pos}`);
      if (textEl) textEl.textContent = lineStatusText(lines[pos - 1]!);
    }
  }

  // 单选框变化即重绘
  for (const pos of LINE_POSITIONS) {
    document.querySelectorAll(`input[name="manual-line-${pos}"]`).forEach((radio) => {
      radio.addEventListener("change", updateManualPreview);
    });
  }

  byId("btn-manual-random")?.addEventListener("click", () => {
    const values: LineValue[] = [6, 7, 8, 9];
    setManualLines(() => values[Math.floor(Math.random() * values.length)]!);
  });

  byId("btn-manual-reset")?.addEventListener("click", () => {
    setManualLines(() => 7);
  });

  byId("btn-manual-complete")?.addEventListener("click", () => {
    goToResult(getManualLines(), "manual");
  });

  updateManualPreview();
  return updateManualPreview;
}
