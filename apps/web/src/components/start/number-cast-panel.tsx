"use client";

import { useMemo, useState } from "react";
import { castByNumbers } from "@hlw/core";
import { SaCard } from "@/components/sa-primitives";
import { HexagramPairPreviewView } from "@/components/start/hexagram-pair-preview-view";
import { hexagramPairFromLines } from "@/lib/start-hexagram-pair";
import { hexagramNameOf } from "@/lib/start-hexagram-names";
import { numberFormulaText, trigramPairText } from "@/lib/start-number-time-formulas";
import { goToResult } from "@/lib/start-cast-navigation";

export function NumberCastPanel({ question }: { question: string }) {
  const [n1, setN1] = useState("38");
  const [n2, setN2] = useState("15");

  const parsed = useMemo(() => {
    const a = parseInt(n1, 10);
    const b = parseInt(n2, 10);
    const valid = Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0;
    if (!valid) return { valid: false as const };
    try {
      const result = castByNumbers(a, b);
      return { valid: true as const, result };
    } catch {
      return { valid: false as const, error: true as const };
    }
  }, [n1, n2]);

  const formulaText =
    !parsed.valid
      ? parsed.error
        ? "该组数字无法起卦。请换一组正整数重试。"
        : "两数都需为大于 0 的整数。请重新输入后再起卦。"
      : numberFormulaText(parsed.result.numberParams);

  const paramsText =
    parsed.valid ? trigramPairText(parsed.result.numberParams.upperNum, parsed.result.numberParams.lowerNum) : "等待输入";

  const pair = parsed.valid ? hexagramPairFromLines(parsed.result.lines) : null;

  return (
    <div className="cast-grid">
      <SaCard variant="glow" className="coin-stage-card">
        <div className="stage-header">
          <span className="stage-step-tag">数字起卦</span>
          <span className="stage-target-tag">先天八卦数：一乾 二兑 三离 四震 五巽 六坎 七艮 八坤</span>
        </div>

        <div className="roll-result-box">
          <div className="roll-summary">心中默念两个数字（如车牌尾号、随想之数）</div>
          <div className="roll-line-desc" id="number-formula">{formulaText}</div>
        </div>

        <div className="number-inputs">
          <label className="number-field">
            <span className="number-field-label">第一个数（上卦）</span>
            <input
              type="number"
              id="num-1"
              min={1}
              max={9999}
              value={n1}
              className="number-input"
              autoComplete="off"
              onChange={(e) => setN1(e.target.value)}
            />
          </label>
          <label className="number-field">
            <span className="number-field-label">第二个数（下卦）</span>
            <input
              type="number"
              id="num-2"
              min={1}
              max={9999}
              value={n2}
              className="number-input"
              autoComplete="off"
              onChange={(e) => setN2(e.target.value)}
            />
          </label>
        </div>

        <div className="stage-actions">
          <button
            type="button"
            id="btn-number-complete"
            className="sa-btn sa-btn--primary sa-btn--lg toss-btn"
            disabled={!parsed.valid}
            onClick={() => {
              if (parsed.valid) goToResult(parsed.result.lines, "number", question);
            }}
          >
            🔢 成卦 · 查看卦象详解 →
          </button>
        </div>
      </SaCard>

      <SaCard variant="default" className="manual-preview-card">
        <div className="ladder-header">
          <h3>卦象预览</h3>
          <span className="ladder-hint" id="number-params">{paramsText}</span>
        </div>

        <HexagramPairPreviewView pair={pair} nameOf={hexagramNameOf} empty={!parsed.valid} />
      </SaCard>
    </div>
  );
}
