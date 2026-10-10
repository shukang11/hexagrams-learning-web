"use client";

import { useMemo, useState } from "react";
import type { LinePos, LineValue } from "@hlw/core";
import { SaCard } from "@/components/sa-primitives";
import {
  HexagramPairPreviewView,
  lineStatusText,
} from "@/components/start/hexagram-pair-preview-view";
import {
  DEFAULT_MANUAL_LINES,
  hexagramPairFromLines,
} from "@/lib/start-hexagram-pair";
import { hexagramNameOf } from "@/lib/start-hexagram-names";
import { goToResult } from "@/lib/start-cast-navigation";

const MANUAL_VALUES: LineValue[] = [7, 8, 9, 6];
const ROW_ORDER: LinePos[] = [6, 5, 4, 3, 2, 1];

function posLabel(pos: LinePos): string {
  if (pos === 1) return "初爻";
  if (pos === 6) return "上爻";
  return `${pos}爻`;
}

export function ManualCastPanel({ question }: { question: string }) {
  const [lines, setLines] = useState<LineValue[]>(() => [...DEFAULT_MANUAL_LINES]);

  const pair = useMemo(() => hexagramPairFromLines(lines), [lines]);

  const setLine = (pos: LinePos, value: LineValue) => {
    setLines((prev) => {
      const next = [...prev];
      next[pos - 1] = value;
      return next;
    });
  };

  const randomize = () => {
    setLines(
      ([1, 2, 3, 4, 5, 6] as LinePos[]).map(
        () => MANUAL_VALUES[Math.floor(Math.random() * MANUAL_VALUES.length)]!,
      ),
    );
  };

  const reset = () => setLines([...DEFAULT_MANUAL_LINES]);

  return (
    <div className="cast-grid">
      <SaCard variant="glow" className="manual-matrix-card">
        <div className="stage-header">
          <span className="stage-step-tag">六爻指定</span>
          <span className="stage-target-tag">点击对应爻位的状态（老变少不变）</span>
        </div>

        <div className="manual-rows" id="manual-rows-container">
          {ROW_ORDER.map((pos) => (
            <div key={pos} className="manual-row" data-pos={pos}>
              <div className="manual-pos-title">
                <span className="pos-badge">{posLabel(pos)}</span>
                <span className="pos-status-text" id={`manual-text-${pos}`}>
                  {lineStatusText(lines[pos - 1]!)}
                </span>
              </div>
              <div className="manual-options-group" role="radiogroup" aria-label={posLabel(pos)}>
                {MANUAL_VALUES.map((value) => (
                  <label key={value} className="manual-opt">
                    <input
                      type="radio"
                      name={`manual-line-${pos}`}
                      value={value}
                      checked={lines[pos - 1] === value}
                      onChange={() => setLine(pos, value)}
                    />
                    <span
                      className={`opt-box ${value === 7 ? "yang" : value === 8 ? "yin" : value === 9 ? "moving-yang" : "moving-yin"}`}
                    >
                      <strong>
                        {value === 7 ? "少阳 7" : value === 8 ? "少阴 8" : value === 9 ? "老阳 9 (动)" : "老阴 6 (动)"}
                      </strong>
                      <small>
                        {value === 7 ? "单背 (—)" : value === 8 ? "双背 (--)" : value === 9 ? "三背 (○)" : "三字 (✕)"}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="manual-actions">
          <button type="button" id="btn-manual-random" className="sa-btn sa-btn--secondary" onClick={randomize}>
            🎲 随机生成一组卦象
          </button>
          <button type="button" id="btn-manual-reset" className="sa-btn sa-btn--ghost" onClick={reset}>
            全部复位为纯阳乾卦
          </button>
        </div>
      </SaCard>

      <SaCard variant="default" className="manual-preview-card">
        <div className="ladder-header">
          <h3>即时卦象生成</h3>
          <span className="ladder-hint">本卦与变卦对照预览</span>
        </div>

        <HexagramPairPreviewView pair={pair} nameOf={hexagramNameOf} />

        <div className="ladder-footer sa-btn-group">
          <button
            type="button"
            id="btn-manual-complete"
            className="sa-btn sa-btn--primary sa-btn--lg full-w"
            onClick={() => goToResult(lines, "manual", question)}
          >
            确认排爻 · 查看卦象详解 →
          </button>
        </div>
      </SaCard>
    </div>
  );
}
