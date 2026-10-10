"use client";

import { linePosName, type LinePos } from "@hlw/core";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { buildHexagramLookupMap } from "@/lib/gua-detail-helper";

interface YaoSandboxViewProps {
  initialLines?: string;
  caption?: string;
}

export function YaoSandboxView({
  initialLines = "111111",
  caption = "点击任意爻位翻转阴阳，观察卦象演化"
}: YaoSandboxViewProps) {
  const lookup = useMemo(() => buildHexagramLookupMap(), []);
  const [bits, setBits] = useState(() => initialLines.split("").map((c) => c === "1"));

  const key = bits.map((b) => (b ? "1" : "0")).join("");
  const gua = lookup[key];
  const changes = bits.filter((b, i) => b !== (initialLines[i] === "1")).length;

  const toggle = useCallback((idx: number) => {
    setBits((prev) => prev.map((b, i) => (i === idx ? !b : b)));
  }, []);

  const reset = () => setBits(initialLines.split("").map((c) => c === "1"));

  return (
    <div className="yao-sandbox-wrapper">
      <div className="sandbox-header">
        <div className="header-main">
          <span className="sandbox-badge">六爻推演沙盒</span>
          <span className="sandbox-caption">{caption}</span>
        </div>
        <button type="button" className="btn-reset" onClick={reset}>一键复位</button>
      </div>
      <div className="sandbox-body">
        <div className="sandbox-ladder">
          {[5, 4, 3, 2, 1, 0].map((idx) => (
            <button
              key={idx}
              type="button"
              className="yao-row-btn"
              onClick={() => toggle(idx)}
            >
              <span className="pos-name">{linePosName((idx + 1) as LinePos)}</span>
              <span>{bits[idx] ? "阳" : "阴"}</span>
            </button>
          ))}
        </div>
        <div className="sandbox-result">
          <span>{changes === 0 ? "本卦状态" : `${changes} 处动变`}</span>
          {gua && (
            <>
              <div className="symbol-display">{gua.symbol}</div>
              <h4>{gua.name}卦</h4>
              <p>{gua.nature}</p>
              <Link href={`/gua/${gua.slug}/`}>查看该卦全解</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
