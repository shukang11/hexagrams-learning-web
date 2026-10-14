"use client";

import { useState } from "react";

const MIN = -3;
const MAX = 3;

type BalanceLevel = typeof MIN | -2 | -1 | 0 | 1 | 2 | typeof MAX;

const READOUT: Record<BalanceLevel, { title: string; body: string }> = {
  [-3]: { title: "过柔", body: "睡过头了。该起来了。" },
  [-2]: { title: "偏阴", body: "阴更重。" },
  [-1]: { title: "略偏阴", body: "歇的一侧稍重。" },
  0: { title: "中间", body: "醒着，也睡得着。" },
  1: { title: "略偏阳", body: "动的一侧稍重。" },
  2: { title: "偏阳", body: "阳更重。" },
  3: { title: "过刚", body: "醒太久了。该睡了。" },
};

function clampLevel(value: number): BalanceLevel {
  const n = Math.max(MIN, Math.min(MAX, Math.round(value)));
  return n as BalanceLevel;
}

export function YinYangBalanceView() {
  const [level, setLevel] = useState<BalanceLevel>(0);
  const copy = READOUT[level];

  return (
    <div className="yinyang-balance">
      <div className="yinyang-balance-header">
        <span className="yinyang-balance-badge">两端</span>
        <span className="yinyang-balance-caption">左右推。</span>
      </div>

      <div className="yinyang-track">
        <span className="yinyang-track-label is-yin">阴</span>
        <div className="yinyang-track-main">
          <input
            className="yinyang-slider"
            type="range"
            min={MIN}
            max={MAX}
            step={1}
            value={level}
            aria-valuemin={MIN}
            aria-valuemax={MAX}
            aria-valuenow={level}
            aria-valuetext={`${copy.title}。${copy.body}`}
            aria-label="阴阳两端"
            onChange={(event) => setLevel(clampLevel(Number(event.target.value)))}
          />
          <div className="yinyang-scale" aria-hidden="true">
            {([MIN, -2, -1, 0, 1, 2, MAX] as const).map((mark) => (
              <button
                key={mark}
                type="button"
                className={mark === level ? "yinyang-scale-mark is-active" : "yinyang-scale-mark"}
                onClick={() => setLevel(mark)}
                tabIndex={-1}
              >
                {mark === MIN ? "极阴" : mark === MAX ? "极阳" : mark === 0 ? "中" : ""}
              </button>
            ))}
          </div>
        </div>
        <span className="yinyang-track-label is-yang">阳</span>
      </div>

      <div className="yinyang-nudge">
        <button
          type="button"
          className="yinyang-nudge-btn"
          onClick={() => setLevel(clampLevel(level - 1))}
          disabled={level === MIN}
        >
          更阴
        </button>
        <button
          type="button"
          className="yinyang-nudge-btn"
          onClick={() => setLevel(clampLevel(level + 1))}
          disabled={level === MAX}
        >
          更阳
        </button>
      </div>

      <div className="yinyang-readout" aria-live="polite">
        <p className="yinyang-readout-title">{copy.title}</p>
        <p className="yinyang-readout-body">{copy.body}</p>
      </div>
    </div>
  );
}
