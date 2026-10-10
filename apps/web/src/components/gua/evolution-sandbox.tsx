"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { linePosName, type HexagramDetail, type LinePos } from "@hlw/core";
import type { MiniHexagramLookup, ParsedYao } from "@/lib/gua-detail-helper";

interface EvolutionSandboxProps {
  hexagram: HexagramDetail;
  unicodeChar: string;
  yaoList: ParsedYao[];
  lookupMap: Record<string, MiniHexagramLookup>;
}

export function EvolutionSandbox({ hexagram, unicodeChar, yaoList, lookupMap }: EvolutionSandboxProps) {
  const originalBits = useMemo(() => {
    const bits = new Array<number>(6).fill(0);
    for (const y of yaoList) {
      bits[y.pos - 1] = y.isYang ? 1 : 0;
    }
    return bits;
  }, [yaoList]);
  const [currentBits, setCurrentBits] = useState<number[]>(() => [...originalBits]);

  useEffect(() => {
    setCurrentBits([...originalBits]);
  }, [originalBits]);

  const changingPositions: number[] = [];
  for (let i = 0; i < 6; i++) {
    if (currentBits[i] !== originalBits[i]) changingPositions.push(i + 1);
  }

  const key = currentBits.join("");
  const target = lookupMap[key];
  const hasChanges = changingPositions.length > 0;
  const changedNames = changingPositions.map((p) => linePosName(p as LinePos)).join("、");

  const reset = () => setCurrentBits([...originalBits]);
  const toggleLine = (pos: number) => {
    const idx = pos - 1;
    setCurrentBits((prev) => {
      const next = [...prev];
      next[idx] = next[idx] === 1 ? 0 : 1;
      return next;
    });
  };

  return (
    <div className="detail-section sandbox-section">
      <div className="section-head">
        <div>
          <h2 className="section-title">爻变推演沙盒 · 演化试验场</h2>
          <p className="section-subtitle">点击下方任意一爻翻转阴阳（动爻变爻），实时推导产生的“之卦/变卦”演变轨迹</p>
        </div>
        <button id="sandbox-reset-btn" className="btn-reset" type="button" onClick={reset}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span>一键复位</span>
        </button>
      </div>

      <div className="sandbox-container">
        <div className="sandbox-interactive-ladder">
          <div className="sandbox-ladder-header">
            <span>点击爻线模拟动变 (初爻在下，上爻在上)</span>
            <span className="active-changes-count" id="active-changes-text">
              {hasChanges
                ? `动爻：${changedNames}（共 ${changingPositions.length} 爻动）`
                : "当前无动爻（静卦）"}
            </span>
          </div>

          <div className="sandbox-lines-list" id="sandbox-lines-group">
            {yaoList.slice().reverse().map((y) => {
              const idx = y.pos - 1;
              const bitVal = currentBits[idx];
              const isChanged = bitVal !== originalBits[idx];
              return (
                <div
                  key={y.pos}
                  className={`sandbox-line-item${isChanged ? " is-changed" : ""}`}
                  data-pos={y.pos}
                  role="button"
                  tabIndex={0}
                  title={`点击使【${y.posName} ${y.name}】动变`}
                  onClick={() => toggleLine(y.pos)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleLine(y.pos);
                    }
                  }}
                >
                  <div className="line-meta">
                    <span className="pos-tag">{y.posName}</span>
                    <span className="name-tag">{y.name}</span>
                    <span className={`change-indicator${isChanged ? " active" : ""}`} id={`change-ind-${y.pos}`}>
                      {isChanged ? "动爻" : "静"}
                    </span>
                  </div>
                  <div
                    className={`line-visual-wrap${bitVal === 0 ? " is-yin" : ""}`}
                    id={`line-vis-${y.pos}`}
                  >
                    <div className="yao-bar-yang" />
                    <div className="yao-bar-yin">
                      <span /><span />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="sandbox-tips">
            💡 提示：在实际断卦中，一爻动通常看本卦动爻爻辞；二爻动看两动爻辞（以上爻为主）；三爻动看本卦与变卦卦辞；六爻全动看乾用九/坤用六或变卦。
          </div>
        </div>

        <div className="sandbox-result-card" id="sandbox-target-card">
          <div className={`sb-result-badge${hasChanges ? " changed" : ""}`} id="sb-status-badge">
            {hasChanges ? `演化之卦 · ${changingPositions.length} 爻动` : "本卦原样（无动爻）"}
          </div>
          <div className="sb-gua-display">
            <div className="sb-unicode" id="sb-result-unicode">
              {hasChanges && target ? target.symbol || "☯" : unicodeChar}
            </div>
            <div className="sb-gua-info">
              <div className="sb-title-row">
                <h3 className="sb-name" id="sb-result-name">
                  {hasChanges && target ? `${target.name}卦` : `${hexagram.name}卦`}
                </h3>
              </div>
              <div className="sb-trigrams" id="sb-result-trigrams">
                {hasChanges && target
                  ? `${target.upperTrigram}${target.lowerTrigram} · 变卦`
                  : `${hexagram.upperTrigram}${hexagram.lowerTrigram} · 本卦`}
              </div>
            </div>
          </div>

          <p className="sb-summary" id="sb-result-desc">
            {hasChanges && target
              ? `当本卦【${hexagram.name}】在${changedNames}生发质变，将演变为第 ${target.id} 卦【${target.name}】。`
              : hasChanges
                ? "点击左侧任一爻线翻转阴阳，右侧将实时推演出对应的变卦（之卦），并给出走向提示。"
                : "点击左侧任一爻线翻转阴阳，右侧将实时推演出对应的变卦（之卦），并给出走向提示。"}
          </p>

          <div className="sb-actions">
            {hasChanges && target ? (
              <Link href={`/gua/${target.slug}/`} id="sb-goto-link" className="sb-link-btn">
                <span>进入该变卦研读 ➔</span>
              </Link>
            ) : (
              <span id="sb-goto-link" className="sb-link-btn disabled">
                <span>进入该变卦研读 ➔</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
