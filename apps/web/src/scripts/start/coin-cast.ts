// 铜钱摇卦模式（三钱法）：摇掷 / 撤销 / 一键成卦 / 空格键。
// 从 pages/start.astro 抽出，含铜钱翻面的拟物动画与成卦画板的逐爻推进。
import { getTrigramMeta, isMovingLine, isYangLine, linePosName, lineTitle, trigramNameOf, type LinePos, type LineValue } from "@hlw/core";
import { byId } from "./dom";
import { goToResult } from "./session";

/** 每次摇掷的停顿，留出铜钱旋转动画时间。 */
const TOSS_DELAY_MS = 450;

export function initCoinCast(): void {
  const coinLines: LineValue[] = [];
  let isTossing = false;

  const coinElements = [byId("coin-1"), byId("coin-2"), byId("coin-3")];
  const coinsPlate = byId("coins-plate");
  const rollSummary = byId("roll-summary");
  const rollLineDesc = byId("roll-line-desc");
  const coinStepBadge = byId("coin-step-badge");
  const coinTargetPos = byId("coin-target-pos");
  const coinProgressBadge = byId("coin-progress-badge");
  const btnTossCoin = byId<HTMLButtonElement>("btn-toss-coin");
  const btnUndoCoin = byId<HTMLButtonElement>("btn-undo-coin");
  const btnCoinComplete = byId<HTMLButtonElement>("btn-coin-complete");

  /** 铜钱正反两面的拟物 HTML（与模板初始态同源）。 */
  const COIN_FRONT_HTML = `
    <span class="coin-char top">乾</span>
    <span class="coin-char right">隆</span>
    <span class="coin-char bottom">通</span>
    <span class="coin-char left">宝</span>
    <div class="coin-hole"></div>
  `;
  const COIN_BACK_HTML = `
    <span class="manchu-mark">满文背</span>
    <div class="coin-hole"></div>
  `;

  /** 单爻标签文案：老阳/老阴为动爻。 */
  function lineTagText(value: LineValue): string {
    if (value === 9) return "老阳 9 (动○)";
    if (value === 6) return "老阴 6 (动✕)";
    if (value === 7) return "少阳 7";
    return "少阴 8";
  }

  /** 三枚铜钱的面值 → 该爻钱数算式（3 背为 9，3 字为 6）。 */
  function coinMathText(value: LineValue): string {
    if (value === 9) return "3+3+3=9";
    if (value === 8) return "2+3+3=8";
    if (value === 7) return "2+2+3=7";
    return "2+2+2=6";
  }

  /** 重绘成卦画板（6 行自下而上）与其进度、按钮态。 */
  function renderCoinLadder(): void {
    const rows = document.querySelectorAll(".ladder-row");
    rows.forEach((row) => {
      const pos = parseInt(row.getAttribute("data-pos") || "1", 10) as LinePos;
      const lineVal = coinLines[pos - 1];
      const display = row.querySelector(".line-display");
      const math = row.querySelector(".line-math");
      const posLabel = row.querySelector(".pos-label");

      row.classList.remove("current");
      if (coinLines.length === pos - 1) row.classList.add("current");

      // 未掷之爻不显示爻题：爻题要断言阴阳，未掷时无从谈起
      if (posLabel) posLabel.textContent = lineVal === undefined ? linePosName(pos) : lineTitle(lineVal, pos);

      if (lineVal !== undefined) {
        row.classList.add("filled");
        // 阴阳 / 动不动判定统一走 core（原先此处各自写 `lineVal === 7 || lineVal === 9`，
        // 与 /result、/start 预览、HexagramFigure 共四处重复）。
        const isYang = isYangLine(lineVal);
        const isMoving = isMovingLine(lineVal);
        const shapeHtml = isYang
          ? `<div class="mini-yao-line yang ${isMoving ? "moving" : ""}"><div class="seg"></div></div>`
          : `<div class="mini-yao-line yin ${isMoving ? "moving" : ""}"><div class="seg"></div><div class="gap"></div><div class="seg"></div></div>`;

        if (display) display.innerHTML = `${shapeHtml}<span class="line-status-label">${lineTagText(lineVal)}</span>`;
        if (math) math.textContent = coinMathText(lineVal);
      } else {
        row.classList.remove("filled");
        if (display) display.innerHTML = coinLines.length === pos - 1 ? "当前摇掷爻位" : "等待掷爻";
        if (math) math.textContent = "";
      }
    });

    // 进度徽章 + 下卦成形提示
    let extraHint = "";
    if (coinLines.length >= 3) {
      const lowerBits = coinLines.slice(0, 3).map((v) => (v === 7 || v === 9 ? 1 : 0));
      const lowerMeta = getTrigramMeta(trigramNameOf(lowerBits));
      if (lowerMeta) extraHint = ` · 内卦已定 ${lowerMeta.name}${lowerMeta.symbol}${lowerMeta.nature}`;
    }
    if (coinProgressBadge) {
      coinProgressBadge.textContent =
        coinLines.length === 6 ? `六爻齐备 6/6${extraHint}` : `进度 ${coinLines.length}/6${extraHint}`;
    }

    if (coinLines.length < 6) {
      if (coinStepBadge) coinStepBadge.textContent = `第 ${coinLines.length + 1} / 6 次摇掷`;
      if (coinTargetPos) {
        coinTargetPos.textContent = `目标：${linePosName((coinLines.length + 1) as LinePos)}（第 ${coinLines.length + 1} 爻）`;
      }
      if (btnTossCoin) btnTossCoin.disabled = false;
      if (btnCoinComplete) btnCoinComplete.disabled = true;
      if (btnUndoCoin) btnUndoCoin.disabled = coinLines.length === 0 || isTossing;
    } else {
      if (coinStepBadge) coinStepBadge.textContent = "六爻齐备";
      if (coinTargetPos) coinTargetPos.textContent = "已成全卦";
      if (btnTossCoin) btnTossCoin.disabled = true;
      if (btnCoinComplete) btnCoinComplete.disabled = false;
      if (btnUndoCoin) btnUndoCoin.disabled = isTossing;
    }
  }

  function undoLastToss(): void {
    if (coinLines.length === 0) return;
    coinLines.pop();
    renderCoinLadder();
    if (rollSummary) rollSummary.textContent = "↩ 已撤销上一爻";
    if (rollLineDesc) {
      rollLineDesc.textContent = `可继续摇掷${linePosName((coinLines.length + 1) as LinePos)}，或点撤销退回更前`;
    }
  }

  function tossOneLine(): void {
    if (coinLines.length >= 6 || isTossing) return;

    isTossing = true;
    if (btnTossCoin) btnTossCoin.disabled = true;
    coinsPlate?.classList.add("is-tossing");

    // 每枚铜钱：字面（阴）= 2，背面（阳）= 3
    const c1 = Math.random() < 0.5 ? 2 : 3;
    const c2 = Math.random() < 0.5 ? 2 : 3;
    const c3 = Math.random() < 0.5 ? 2 : 3;
    const sum = (c1 + c2 + c3) as LineValue;

    setTimeout(() => {
      coinsPlate?.classList.remove("is-tossing");
      isTossing = false;

      // 更新铜钱实物面
      [c1, c2, c3].forEach((val, idx) => {
        const el = coinElements[idx];
        if (!el) return;
        const inner = el.querySelector(".coin-inner");
        if (!inner) return;
        if (val === 2) {
          inner.classList.remove("back");
          inner.classList.add("front");
          inner.innerHTML = COIN_FRONT_HTML;
        } else {
          inner.classList.remove("front");
          inner.classList.add("back");
          inner.innerHTML = COIN_BACK_HTML;
        }
      });

      const backs = [c1, c2, c3].filter((c) => c === 3).length;
      const fronts = 3 - backs;
      if (rollSummary) rollSummary.textContent = `${fronts} 面为字 (各2) + ${backs} 面为背 (各3) = 合计 ${sum}`;

      let desc = "";
      if (sum === 9) desc = "【老阳】三个背面，极阳而动，本爻为阳，变爻为阴 (○)";
      else if (sum === 6) desc = "【老阴】三个字面，极阴而动，本爻为阴，变爻为阳 (✕)";
      else if (sum === 7) desc = "【少阳】单背双字，静态阳爻，不变 (—)";
      else if (sum === 8) desc = "【少阴】双背单字，静态阴爻，不变 (--)";
      if (rollLineDesc) rollLineDesc.textContent = desc;

      coinLines.push(sum);
      renderCoinLadder();
    }, TOSS_DELAY_MS);
  }

  btnTossCoin?.addEventListener("click", tossOneLine);
  btnUndoCoin?.addEventListener("click", undoLastToss);

  byId("btn-auto-toss")?.addEventListener("click", () => {
    while (coinLines.length < 6) {
      const c1 = Math.random() < 0.5 ? 2 : 3;
      const c2 = Math.random() < 0.5 ? 2 : 3;
      const c3 = Math.random() < 0.5 ? 2 : 3;
      coinLines.push((c1 + c2 + c3) as LineValue);
    }
    renderCoinLadder();
    if (rollSummary) rollSummary.textContent = "全卦 6 爻已快速摇掷生成完毕";
    if (rollLineDesc) rollLineDesc.textContent = "所有爻位已就绪，可直接进入卦象详解。";
  });

  byId("btn-reset-coin")?.addEventListener("click", () => {
    coinLines.length = 0;
    renderCoinLadder();
    if (rollSummary) rollSummary.textContent = "铜钱已归位";
    if (rollLineDesc) rollLineDesc.textContent = "点击上方按钮，摇掷出本卦初爻";
  });

  // 空格键摇掷（仅铜钱模式、且未聚焦输入控件时）。
  // ⚠️ 本监听器挂在 document 上，而 document 跨 View Transitions 不重建：
  // 每次重入 /start 都会再绑一个，旧的不会消失。故必须以「闭包捕获的 coinsPlate
  // 是否仍在当前文档中」判定自身是否已随上一次导航作废，否则旧监听器会与新的一起响应
  // 空格键，导致一次按键摇两爻。
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || e.repeat) return;
    // 上一次导航遗留的监听器：其捕获的铜钱台已被替换出文档，直接作废。
    if (!coinsPlate || !coinsPlate.isConnected) return;
    const active = document.activeElement;
    const inInput =
      !!active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || (active as HTMLElement).isContentEditable);
    if (inInput) return;
    const coinPanel = byId("panel-coin");
    if (!coinPanel || coinPanel.hidden) return;
    e.preventDefault();
    if (coinLines.length < 6 && !btnTossCoin?.disabled) tossOneLine();
  });

  btnCoinComplete?.addEventListener("click", () => {
    if (coinLines.length !== 6) return;
    goToResult([...coinLines], "random");
  });

  renderCoinLadder();
}
