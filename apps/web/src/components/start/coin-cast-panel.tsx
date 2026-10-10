"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getTrigramMeta,
  isMovingLine,
  linePosName,
  lineTitle,
  trigramNameOf,
  type LinePos,
  type LineValue,
} from "@hlw/core";
import { SaCard } from "@/components/sa-primitives";
import { coinLineTagText, coinMathText } from "@/components/start/hexagram-pair-preview-view";
import { MiniYaoLine } from "@/components/start/mini-yao-line";
import { goToResult } from "@/lib/start-cast-navigation";

const TOSS_DELAY_MS = 450;
const LADDER_POSITIONS: LinePos[] = [6, 5, 4, 3, 2, 1];

type CoinFace = 2 | 3;

function tossCoins(): { faces: [CoinFace, CoinFace, CoinFace]; sum: LineValue } {
  const c1 = (Math.random() < 0.5 ? 2 : 3) as CoinFace;
  const c2 = (Math.random() < 0.5 ? 2 : 3) as CoinFace;
  const c3 = (Math.random() < 0.5 ? 2 : 3) as CoinFace;
  return { faces: [c1, c2, c3], sum: (c1 + c2 + c3) as LineValue };
}

function CoinFaceView({ face }: { face: CoinFace }) {
  if (face === 2) {
    return (
      <div className="coin-inner front">
        <span className="coin-char top">乾</span>
        <span className="coin-char right">隆</span>
        <span className="coin-char bottom">通</span>
        <span className="coin-char left">宝</span>
        <div className="coin-hole" />
      </div>
    );
  }
  return (
    <div className="coin-inner back" aria-label="满文背">
      <span className="coin-char top">满</span>
      <span className="coin-char left">文</span>
      <span className="coin-char right">背</span>
      <div className="coin-hole" />
    </div>
  );
}

function rollDescription(sum: LineValue): string {
  if (sum === 9) return "【老阳】三个背面，极阳而动，本爻为阳，变爻为阴 (○)";
  if (sum === 6) return "【老阴】三个字面，极阴而动，本爻为阴，变爻为阳 (✕)";
  if (sum === 7) return "【少阳】单背双字，静态阳爻，不变 (—)";
  return "【少阴】双背单字，静态阴爻，不变 (--)";
}

export function CoinCastPanel({ active, question }: { active: boolean; question: string }) {
  const [lines, setLines] = useState<LineValue[]>([]);
  const [isTossing, setIsTossing] = useState(false);
  const [coinFaces, setCoinFaces] = useState<[CoinFace, CoinFace, CoinFace]>([2, 2, 3]);
  const [rollSummary, setRollSummary] = useState("字面（阴）= 2，背面（阳）= 3");
  const [rollLineDesc, setRollLineDesc] = useState("点击按钮或按空格键，摇掷出本卦初爻");

  const complete = lines.length === 6;

  const lowerHint = (() => {
    if (lines.length < 3) return "";
    const lowerBits = lines.slice(0, 3).map((v) => (v === 7 || v === 9 ? 1 : 0));
    const lowerMeta = getTrigramMeta(trigramNameOf(lowerBits));
    return lowerMeta ? ` · 内卦已定 ${lowerMeta.name}${lowerMeta.symbol}${lowerMeta.nature}` : "";
  })();

  const progressText =
    complete ? `六爻齐备 6/6${lowerHint}` : `进度 ${lines.length}/6${lowerHint}`;

  const tossOneLine = useCallback(() => {
    if (lines.length >= 6 || isTossing) return;
    setIsTossing(true);
    const { faces, sum } = tossCoins();
    setTimeout(() => {
      setCoinFaces(faces);
      const backs = faces.filter((c) => c === 3).length;
      const fronts = 3 - backs;
      setRollSummary(`${fronts} 面为字 (各2) + ${backs} 面为背 (各3) = 合计 ${sum}`);
      setRollLineDesc(rollDescription(sum));
      setLines((prev) => [...prev, sum]);
      setIsTossing(false);
    }, TOSS_DELAY_MS);
  }, [isTossing, lines.length]);

  const undoLast = () => {
    if (lines.length === 0 || isTossing) return;
    setLines((prev) => {
      const next = prev.slice(0, -1);
      setRollSummary("↩ 已撤销上一爻");
      setRollLineDesc(
        `可继续摇掷${linePosName((next.length + 1) as LinePos)}，或点撤销退回更前`,
      );
      return next;
    });
  };

  const autoToss = () => {
    const next: LineValue[] = [];
    while (next.length < 6) next.push(tossCoins().sum);
    setLines(next);
    setRollSummary("全卦 6 爻已快速摇掷生成完毕");
    setRollLineDesc("所有爻位已就绪，可直接进入卦象详解。");
  };

  const reset = () => {
    setLines([]);
    setCoinFaces([2, 2, 3]);
    setRollSummary("铜钱已归位");
    setRollLineDesc("点击上方按钮，摇掷出本卦初爻");
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const el = document.activeElement;
      const inInput =
        !!el
        && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable);
      if (inInput) return;
      e.preventDefault();
      if (lines.length < 6 && !isTossing) tossOneLine();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, isTossing, lines.length, tossOneLine]);

  return (
    <div className="cast-grid">
      <SaCard variant="glow" className="coin-stage-card">
        <div className="stage-header">
          <span className="stage-step-tag" id="coin-step-badge">
            {complete ? "六爻齐备" : `第 ${lines.length + 1} / 6 次摇掷`}
          </span>
          <span className="stage-target-tag" id="coin-target-pos">
            {complete
              ? "已成全卦"
              : `目标：${linePosName((lines.length + 1) as LinePos)}（第 ${lines.length + 1} 爻）`}
          </span>
        </div>

        <div className={`coins-plate${isTossing ? " is-tossing" : ""}`} id="coins-plate" aria-label="三枚铜钱展示台">
          {coinFaces.map((face, idx) => (
            <div key={idx} className="coin-item" id={`coin-${idx + 1}`}>
              <CoinFaceView face={face} />
            </div>
          ))}
        </div>

        <div className="roll-result-box" id="roll-result-box">
          <div className="roll-summary" id="roll-summary">{rollSummary}</div>
          <div className="roll-line-desc" id="roll-line-desc">{rollLineDesc}</div>
        </div>

        <div className="stage-actions">
          <button
            type="button"
            id="btn-toss-coin"
            className="sa-btn sa-btn--primary sa-btn--lg toss-btn"
            disabled={complete || isTossing}
            onClick={tossOneLine}
          >
            <span className="btn-sparkle">🪙</span> 掷铜钱摇此爻 <span className="kbd-hint">(空格)</span>
          </button>
          <button
            type="button"
            id="btn-undo-coin"
            className="sa-btn sa-btn--secondary"
            disabled={lines.length === 0 || isTossing}
            title="撤销最近一次摇掷"
            onClick={undoLast}
          >
            ↩ 撤销上一爻
          </button>
          <button type="button" id="btn-auto-toss" className="sa-btn sa-btn--secondary" onClick={autoToss}>
            ⚡ 一键摇完全卦
          </button>
          <button type="button" id="btn-reset-coin" className="sa-btn sa-btn--ghost" onClick={reset}>
            重置重来
          </button>
        </div>
      </SaCard>

      <SaCard variant="default" className="lines-ladder-card">
        <div className="ladder-header">
          <h3>成卦画板</h3>
          <span className="ladder-hint" id="coin-progress-badge">{progressText}</span>
        </div>

        <div className="ladder-slots" id="coin-ladder-slots">
          {LADDER_POSITIONS.map((pos) => {
            const lineVal = lines[pos - 1];
            const isCurrent = lines.length === pos - 1;
            const filled = lineVal !== undefined;
            return (
              <div
                key={pos}
                className={`ladder-row${isCurrent ? " current" : ""}${filled ? " filled" : ""}`}
                data-pos={pos}
              >
                <span className="pos-label">
                  {lineVal === undefined ? linePosName(pos) : lineTitle(lineVal, pos)}
                </span>
                <div className="line-display slot-empty">
                  {filled ? (
                    <>
                      <MiniYaoLine value={lineVal} moving={isMovingLine(lineVal)} />
                      <span className="line-status-label">{coinLineTagText(lineVal)}</span>
                    </>
                  ) : (
                    isCurrent ? "当前摇掷爻位" : "等待掷爻"
                  )}
                </div>
                <span className="line-math">{filled ? coinMathText(lineVal) : ""}</span>
              </div>
            );
          })}
        </div>

        <div className="ladder-footer sa-btn-group">
          <button
            type="button"
            id="btn-coin-complete"
            className="sa-btn sa-btn--primary sa-btn--lg full-w"
            disabled={!complete}
            onClick={() => goToResult(lines, "random", question)}
          >
            六爻已毕 · 查看卦象详解 →
          </button>
        </div>
      </SaCard>
    </div>
  );
}
