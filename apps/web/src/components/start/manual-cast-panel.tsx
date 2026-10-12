"use client";

import { useMemo, useState } from "react";
import { isMovingLine, type LinePos, type LineValue } from "@hlw/core";
import { SaCard } from "@/components/sa-primitives";
import { HexagramPairPreviewView } from "@/components/start/hexagram-pair-preview-view";
import {
  DEFAULT_MANUAL_LINES,
  hexagramPairFromLines,
} from "@/lib/start-hexagram-pair";
import { hexagramNameOf } from "@/lib/start-hexagram-names";
import { goToResult } from "@/lib/start-cast-navigation";

const MANUAL_VALUES: LineValue[] = [7, 8, 9, 6];
const ROW_ORDER: LinePos[] = [6, 5, 4, 3, 2, 1];

const MANUAL_OPTION_META: Record<
  LineValue,
  {
    icon: string;
    name: string;
    coin: string;
    tone: "yang" | "yin" | "moving-yang" | "moving-yin";
  }
> = {
  7: { icon: "⚊", name: "少阳", coin: "单背 (—)", tone: "yang" },
  8: { icon: "⚋", name: "少阴", coin: "双背 (--)", tone: "yin" },
  9: { icon: "○", name: "老阳", coin: "三背 (○)", tone: "moving-yang" },
  6: { icon: "✕", name: "老阴", coin: "三字 (✕)", tone: "moving-yin" },
};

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
    <div className="cast-grid cast-grid--manual">
      <SaCard variant="glow" className="manual-matrix-card">
        <div className="stage-header manual-stage-header">
          <span className="stage-step-tag">六爻指定</span>
          <span className="stage-target-tag">点击对应爻位（老变少不变）</span>
        </div>

        <div className="manual-matrix" id="manual-rows-container">
          <div className="manual-matrix-row manual-matrix-head">
            <span className="manual-matrix-corner">爻位</span>
            {MANUAL_VALUES.map((optValue) => {
              const meta = MANUAL_OPTION_META[optValue];
              return (
                <div key={`head-${optValue}`} className={`manual-matrix-head-cell ${meta.tone}`}>
                  <span className="head-primary">
                    <span className="head-icon">{meta.icon}</span>
                    <span className="head-name">{meta.name}</span>
                    <span className="head-num">{optValue}</span>
                  </span>
                  <span className="head-coin">{meta.coin}</span>
                </div>
              );
            })}
          </div>

          {ROW_ORDER.map((pos) => {
            const value = lines[pos - 1]!;
            const moving = isMovingLine(value);
            return (
              <div
                key={pos}
                className={`manual-matrix-row manual-matrix-body-row${moving ? " has-moving" : ""}`}
                data-pos={pos}
              >
                <span className="manual-pos-label">{posLabel(pos)}</span>
                <div
                  className="manual-matrix-cells"
                  role="radiogroup"
                  aria-label={posLabel(pos)}
                >
                  {MANUAL_VALUES.map((optValue) => {
                    const meta = MANUAL_OPTION_META[optValue];
                    const checked = value === optValue;
                    return (
                      <label
                        key={optValue}
                        className={`manual-yao-btn ${meta.tone}${checked ? " active" : ""}`}
                      >
                        <input
                          type="radio"
                          name={`manual-line-${pos}`}
                          value={optValue}
                          checked={checked}
                          aria-label={`${meta.name} ${optValue}，${meta.coin}`}
                          onChange={() => setLine(pos, optValue)}
                        />
                        <span className="yao-icon" aria-hidden="true">{meta.icon}</span>
                        <span className="yao-num" aria-hidden="true">{optValue}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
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
