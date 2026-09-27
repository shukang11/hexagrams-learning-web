// 数字起卦（二数法）与时间起卦（梅花）：两个模式的取数算式与状态机。
// 二者共用 renderHexagramPair / clearHexagramPair，差异只在「参数从哪来」与按钮三态。
import {
  castByNumbers,
  castByTime,
  linePosName,
  trigramNameByNumber,
  type LinePos,
  type NumberCastingParams,
  type TimeCastingParams,
} from "@hlw/core";
import { byId, inputValue } from "./dom";
import { clearHexagramPair, renderHexagramPair } from "./hexagram-pair-preview";
import { goToResult } from "./session";

/** 余数 → 先天卦名；余 0 时显式写出「→ 8」，使取数过程可逐步核对。 */
function trigramByRemainder(remainder: number, num: number): string {
  const name = trigramNameByNumber(num);
  return remainder === 0 ? `余 0 → 8 ${name}` : `余 ${remainder} → ${name}`;
}

/** 动爻算式；余 0 时显式写出「→ 6」。 */
function movingLineText(total: number, remainder: number, pos: LinePos): string {
  return `${total}÷6 ${remainder === 0 ? "余 0 → 6" : `余 ${remainder}`} = ${linePosName(pos)}动`;
}

function trigramPairText(upperNum: number, lowerNum: number): string {
  return `上卦 ${trigramNameByNumber(upperNum)} · 下卦 ${trigramNameByNumber(lowerNum)}`;
}

/** 数字取数算式：全部数值取自 core 的 numberParams，页面只负责排版。 */
function numberFormulaText(p: NumberCastingParams): string {
  const upper = `${p.n1}÷8 ${trigramByRemainder(p.upperRemainder, p.upperNum)}（上卦）`;
  const lower = `${p.n2}÷8 ${trigramByRemainder(p.lowerRemainder, p.lowerNum)}（下卦）`;
  return `${upper} · ${lower} · ${p.n1}＋${p.n2} = ${p.sum}，${movingLineText(p.sum, p.movingRemainder, p.movingPos)}`;
}

/** 时间取数算式：全部数值取自 core 的 timeParams（含农历月日与支序）。 */
function timeFormulaText(p: TimeCastingParams): string {
  const upper = `年支${p.yearZhi}(${p.yearNum})＋月${p.monthNum}＋日${p.dayNum} = ${p.upperSum}，${p.upperSum}÷8 ${trigramByRemainder(p.upperRemainder, p.upperNum)}（上卦）`;
  const lower = `＋${p.timeZhi}时(${p.timeNum}) = ${p.total}，${p.total}÷8 ${trigramByRemainder(p.lowerRemainder, p.lowerNum)}（下卦）`;
  return `${upper} · ${lower} · ${movingLineText(p.total, p.movingRemainder, p.movingPos)}`;
}

/** 数字起卦：输入即时校验 → 成卦 → 预览，非法输入清空旧卦避免误导。 */
function initNumberCast(nameOf: (id: number) => string): () => void {
  let numberResult: ReturnType<typeof castByNumbers> | null = null;

  function updateNumberPreview(): void {
    const n1 = parseInt(inputValue("num-1"), 10);
    const n2 = parseInt(inputValue("num-2"), 10);
    const btn = byId<HTMLButtonElement>("btn-number-complete");
    const hintEl = byId("number-formula");
    const paramsEl = byId("number-params");
    const valid = Number.isInteger(n1) && Number.isInteger(n2) && n1 > 0 && n2 > 0;

    if (!valid) {
      numberResult = null;
      if (btn) btn.disabled = true;
      if (hintEl) hintEl.textContent = "两数都需为大于 0 的整数。请重新输入后再起卦。";
      if (paramsEl) paramsEl.textContent = "等待输入";
      clearHexagramPair("number");
      return;
    }

    try {
      const result = castByNumbers(n1, n2);
      numberResult = result;
      renderHexagramPair(result, "number", nameOf);
      if (hintEl) hintEl.textContent = numberFormulaText(result.numberParams);
      if (paramsEl) {
        paramsEl.textContent = trigramPairText(result.numberParams.upperNum, result.numberParams.lowerNum);
      }
      if (btn) btn.disabled = false;
    } catch {
      numberResult = null;
      if (btn) btn.disabled = true;
      if (hintEl) hintEl.textContent = "该组数字无法起卦。请换一组正整数重试。";
      if (paramsEl) paramsEl.textContent = "等待输入";
      clearHexagramPair("number");
    }
  }

  byId<HTMLInputElement>("num-1")?.addEventListener("input", updateNumberPreview);
  byId<HTMLInputElement>("num-2")?.addEventListener("input", updateNumberPreview);

  byId("btn-number-complete")?.addEventListener("click", () => {
    if (!numberResult) return;
    goToResult(numberResult.lines, "number");
  });

  return updateNumberPreview;
}

/** 时间起卦：读取当下农历 → 成卦；唯一主按钮三态切换，避免「永远转圈」与死按钮。 */
function initTimeCast(nameOf: (id: number) => string): () => void {
  let timeResult: Awaited<ReturnType<typeof castByTime>> | null = null;
  let timeState: "loading" | "ready" | "error" = "loading";

  function setTimeButton(state: "loading" | "ready" | "error"): void {
    const btn = byId<HTMLButtonElement>("btn-time-complete");
    if (!btn) return;
    if (state === "loading") {
      btn.disabled = true;
      btn.textContent = "⏱️ 正在读取此刻时空…";
    } else if (state === "ready") {
      btn.disabled = false;
      btn.textContent = "⏱️ 成卦 · 查看卦象详解 →";
    } else {
      btn.disabled = false;
      btn.textContent = "↻ 重新读取此刻时空";
    }
  }

  function updateTimePreview(): void {
    const labelEl = byId("time-now-label");
    const hintEl = byId("time-formula");
    const paramsEl = byId("time-params");
    const at = new Date();

    timeResult = null;
    timeState = "loading";
    setTimeButton("loading");
    if (labelEl) labelEl.textContent = "正在读取此刻时空…";
    if (hintEl) {
      hintEl.textContent = "依当下农历年月日时取数：年支序＋月＋日 → 上卦；再＋时辰序 → 下卦与动爻。";
    }
    if (paramsEl) paramsEl.textContent = "等待起卦";
    clearHexagramPair("time");

    castByTime(at)
      .then((result) => {
        timeResult = result;
        timeState = "ready";
        renderHexagramPair(result, "time", nameOf);
        const p = result.timeParams;
        const gregorian = at.toLocaleString("zh-CN", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        if (labelEl) labelEl.textContent = `农历 ${p.monthInChinese}月${p.dayInChinese} ${p.timeZhi}时 · 公历 ${gregorian}`;
        if (hintEl) hintEl.textContent = timeFormulaText(p);
        if (paramsEl) paramsEl.textContent = trigramPairText(p.upperNum, p.lowerNum);
        setTimeButton("ready");
      })
      .catch(() => {
        timeResult = null;
        timeState = "error";
        clearHexagramPair("time");
        if (labelEl) labelEl.textContent = "此刻时空读取失败";
        if (hintEl) hintEl.textContent = "农历换算组件未能加载。请检查网络后重试，或改用数字起卦。";
        if (paramsEl) paramsEl.textContent = "等待起卦";
        setTimeButton("error");
      });
  }

  // 就绪时推进到详解，失败时即重试（文案随之切换）
  byId("btn-time-complete")?.addEventListener("click", () => {
    if (timeState === "ready" && timeResult) {
      goToResult(timeResult.lines, "time");
      return;
    }
    updateTimePreview();
  });

  return updateTimePreview;
}

/**
 * 初始化数字与时间两个模式面板，返回各自的「进入面板时刷新」回调。
 * 与旧版一致：这两个预览不在首屏计算，避免用户没打开面板就发起农历换算。
 */
export function initNumberAndTimeCast(nameOf: (id: number) => string): {
  number: () => void;
  time: () => void;
} {
  return { number: initNumberCast(nameOf), time: initTimeCast(nameOf) };
}
