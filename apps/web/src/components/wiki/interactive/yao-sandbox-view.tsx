"use client";

import { linePosName, type LinePos } from "@hlw/core";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { HexagramFigure } from "@/components/hexagram-figure";
import { buildHexagramLookupMap } from "@/lib/gua-detail-helper";

interface YaoSandboxViewProps {
  initialLines?: string;
  caption?: string;
  /** cast：起卦推演（默认）；balance：只数阴阳，不讲动爻。 */
  mode?: "cast" | "balance";
}

const LINE_ORDER = [5, 4, 3, 2, 1, 0] as const;

function parseInitialBits(initialLines: string): boolean[] {
  return initialLines.split("").map((c) => c === "1");
}

function balanceJudgment(yangCount: number): string {
  if (yangCount === 6) return "纯阳，已经顶到头。";
  if (yangCount === 5) return "阳多。";
  if (yangCount === 4) return "偏阳。";
  if (yangCount === 3) return "阴阳差不多。";
  if (yangCount === 2) return "偏阴。";
  if (yangCount === 1) return "阴多。";
  return "纯阴，已经沉到底。";
}

export function YaoSandboxView({
  initialLines = "111111",
  caption = "点击任意爻位翻转阴阳，观察卦象演化",
  mode = "cast",
}: YaoSandboxViewProps) {
  const lookup = useMemo(() => buildHexagramLookupMap(), []);
  const initialBits = useMemo(() => parseInitialBits(initialLines), [initialLines]);
  const [bits, setBits] = useState(() => parseInitialBits(initialLines));

  const key = bits.map((b) => (b ? "1" : "0")).join("");
  const gua = lookup[key];
  const lineValues = bits.map((b) => (b ? 7 : 8)) as (7 | 8)[];

  const changedPositions = useMemo(() => {
    const out: number[] = [];
    bits.forEach((b, i) => {
      if (b !== initialBits[i]) out.push(i);
    });
    return out;
  }, [bits, initialBits]);

  const changes = changedPositions.length;
  const isAtInitial = changes === 0;
  const yangCount = bits.filter(Boolean).length;
  const yinCount = 6 - yangCount;
  const isBalance = mode === "balance";

  const toggle = useCallback((idx: number) => {
    setBits((prev) => prev.map((b, i) => (i === idx ? !b : b)));
  }, []);

  const reset = () => setBits(parseInitialBits(initialLines));

  return (
    <div className="yao-sandbox-wrapper">
      <div className="sandbox-header">
        <div className="header-main">
          <span className="sandbox-badge">{isBalance ? "阴阳排布" : "六爻推演沙盒"}</span>
          <span className="sandbox-caption">{caption}</span>
        </div>
        <button type="button" className="btn-reset" onClick={reset}>
          一键复位
        </button>
      </div>

      <div className="sandbox-body">
        <div className="sandbox-ladder">
          <div className="ladder-header">
            <span className="ladder-hint">爻位阶梯</span>
            <span className="ladder-polarity">点击行内翻转阴阳</span>
          </div>
          <div className="ladder-items">
            {LINE_ORDER.map((idx) => {
              const isYang = bits[idx]!;
              const isChanged = bits[idx] !== initialBits[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  className={[
                    "yao-row-btn",
                    isYang ? "is-yang" : "is-yin",
                    isChanged ? "is-changed" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => toggle(idx)}
                  aria-pressed={isYang}
                  aria-label={`${linePosName((idx + 1) as LinePos)}，当前${isYang ? "阳" : "阴"}${isChanged ? "，相对初卦已动" : ""}`}
                >
                  <div className="yao-meta">
                    <span className="pos-name">{linePosName((idx + 1) as LinePos)}</span>
                    <span className="state-tag">{isYang ? "阳" : "阴"}</span>
                  </div>
                  <div className="line-visual" aria-hidden="true">
                    <span className="bar bar-yang" />
                    <span className="bar bar-yin">
                      <span />
                      <span />
                    </span>
                  </div>
                  <span className="action-tip">{isChanged ? "已动" : "点击翻转"}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sandbox-result" aria-live="polite" aria-atomic="true">
          <div className="result-top">
            <span
              className={`status-indicator${isBalance || isAtInitial ? "" : " is-changed"}`}
            >
              {isBalance
                ? `阳 ${yangCount} · 阴 ${yinCount}`
                : isAtInitial
                  ? "本卦状态"
                  : "动变推演中"}
            </span>
            {!isBalance && !isAtInitial && <span className="active-count">{changes} 爻已动</span>}
          </div>

          {gua ? (
            <>
              <div className="result-card">
                <div className="sandbox-result-figure">
                  <HexagramFigure lines={lineValues} size="md" />
                </div>
                <div className="info-content">
                  {isBalance ? (
                    <p className="nature-desc">{balanceJudgment(yangCount)}</p>
                  ) : (
                    <>
                      <div className="name-row">
                        <span className="gua-id">#{String(gua.id).padStart(2, "0")}</span>
                        <h4 className="gua-name">{gua.name}</h4>
                      </div>
                      <p className="trigrams-label">
                        {gua.upperTrigram}上 · {gua.lowerTrigram}下
                      </p>
                      <p className="nature-desc">{gua.nature}</p>
                    </>
                  )}
                </div>
              </div>
              {!isBalance && (
                <div className="result-footer">
                  <Link href={`/gua/${gua.slug}/`} className="view-detail-link">
                    查看该卦全解 →
                  </Link>
                </div>
              )}
            </>
          ) : (
            <p className="nature-desc">当前爻组合未对应六十四卦，请继续调整。</p>
          )}
        </div>
      </div>
    </div>
  );
}
