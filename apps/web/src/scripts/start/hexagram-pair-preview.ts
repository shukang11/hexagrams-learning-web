// 起卦台预览器：本卦/变卦对照画的唯一渲染实现。
// 原先 updateManualPreview、renderHexagramPair、clearHexagramPair 三处各自拼一遍
// 「六爻上下翻转 + 动爻高亮 + 变卦取其反」的 HTML，任何一处改动都要改三遍。
import { linePosName, type LinePos, type LineValue } from "@hlw/core";
import { byId } from "./dom";

/** 一盘卦象（本卦为真源，变卦由 core 计算后传入）。 */
export interface HexagramPair {
  primaryHexagramId: number;
  changedHexagramId: number;
  changingLines: readonly LinePos[];
  lines: readonly LineValue[];
}

/** 变爻是否只靠颜色区分：这里同时给出文字标签，避免「只看颜色」。 */
function yaoLineHtml(value: LineValue, moving: boolean): string {
  const isYang = value === 7 || value === 9;
  const seg = isYang ? '<div class="seg"></div>' : '<div class="seg"></div><div class="gap"></div><div class="seg"></div>';
  return `<div class="mini-yao-line ${isYang ? "yang" : "yin"} ${moving ? "moving" : ""}">${seg}</div>`;
}

/** 变卦六爻：老阳(9)变阴、老阴(6)变阳，其余保持。 */
function changedValue(value: LineValue): LineValue {
  if (value === 9) return 8;
  if (value === 6) return 7;
  return value;
}

/**
 * 渲染某个前缀（`manual` / `number` / `time`）下的本变对照。
 * 契约：模板须提供 `#${prefix}-diagram-primary`、`-diagram-changed`、`-name-primary`、
 * `-name-changed`、`-changed-wrap`、`-diagram-arrow`、`-moving-info`，
 * 缺失的节点静默跳过（面板可能未渲染）。
 */
export function renderHexagramPair(
  pair: HexagramPair,
  prefix: string,
  nameOf: (id: number) => string,
): void {
  const primaryDiagram = byId(`${prefix}-diagram-primary`);
  const changedDiagram = byId(`${prefix}-diagram-changed`);
  const primaryNameEl = byId(`${prefix}-name-primary`);
  const changedNameEl = byId(`${prefix}-name-changed`);
  const changedWrap = byId(`${prefix}-changed-wrap`);
  const arrowEl = byId(`${prefix}-diagram-arrow`);
  const movingInfo = byId(`${prefix}-moving-info`);

  if (primaryNameEl) primaryNameEl.textContent = `本卦：${nameOf(pair.primaryHexagramId)}`;
  if (changedNameEl) changedNameEl.textContent = `变卦：${nameOf(pair.changedHexagramId)}`;

  // 自上而下渲染（上爻在前，与页面画板方向一致）
  let pLinesHtml = "";
  let cLinesHtml = "";
  for (let i = 5; i >= 0; i--) {
    const value = pair.lines[i]!;
    const moving = pair.changingLines.includes((i + 1) as LinePos);
    pLinesHtml += yaoLineHtml(value, moving);
    cLinesHtml += yaoLineHtml(changedValue(value), false);
  }
  if (primaryDiagram) primaryDiagram.innerHTML = pLinesHtml;
  if (changedDiagram) changedDiagram.innerHTML = cLinesHtml;

  applyMovingState(changedWrap, arrowEl, movingInfo, pair.changingLines);
}

/**
 * 有动爻时淡出变卦列，并给出「几个动爻、分别在哪些爻位」的文字标签。
 * 手动模式与数字/时间模式共用，避免「一个显示动爻、另一个不显示」的分叉。
 */
function applyMovingState(
  changedWrap: HTMLElement | null,
  arrowEl: HTMLElement | null,
  movingInfo: HTMLElement | null,
  changingLines: readonly LinePos[],
): void {
  if (changingLines.length === 0) {
    if (changedWrap) changedWrap.style.opacity = "0.35";
    if (arrowEl) arrowEl.style.opacity = "0.35";
    if (movingInfo) {
      movingInfo.innerHTML = `<span class="sa-badge sa-badge--secondary">六爻皆静（无动爻，纯看本卦卦辞与彖传）</span>`;
    }
    return;
  }
  if (changedWrap) changedWrap.style.opacity = "1";
  if (arrowEl) arrowEl.style.opacity = "1";
  const posStr = changingLines.map(linePosName).join("、");
  if (movingInfo) {
    movingInfo.innerHTML = `<span class="sa-badge sa-badge--moving">有 ${changingLines.length} 个动爻 (${posStr})</span>`;
  }
}

/**
 * 空态：清掉上一次的卦象。用于「输入已非法却还显示旧卦」的误导场景
 * （数字起卦清空输入、时间起卦换算失败）。
 */
export function clearHexagramPair(prefix: string): void {
  const primaryDiagram = byId(`${prefix}-diagram-primary`);
  const changedDiagram = byId(`${prefix}-diagram-changed`);
  const primaryNameEl = byId(`${prefix}-name-primary`);
  const changedNameEl = byId(`${prefix}-name-changed`);
  const changedWrap = byId(`${prefix}-changed-wrap`);
  const arrowEl = byId(`${prefix}-diagram-arrow`);
  const movingInfo = byId(`${prefix}-moving-info`);

  if (primaryDiagram) primaryDiagram.innerHTML = "";
  if (changedDiagram) changedDiagram.innerHTML = "";
  if (primaryNameEl) primaryNameEl.textContent = "待起卦";
  if (changedNameEl) changedNameEl.textContent = "待起卦";
  if (movingInfo) movingInfo.innerHTML = "";
  if (changedWrap) changedWrap.style.opacity = "0.35";
  if (arrowEl) arrowEl.style.opacity = "0.35";
}

/** 手动画板里每爻右侧的状态文案（老变少不变）。 */
export function lineStatusText(value: LineValue): string {
  if (value === 7) return "少阳 7 (静态阳爻)";
  if (value === 8) return "少阴 8 (静态阴爻)";
  if (value === 9) return "老阳 9 (极阳动爻 ○)";
  return "老阴 6 (极阴动爻 ✕)";
}
