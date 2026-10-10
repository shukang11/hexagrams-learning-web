"use client";

import { useEffect } from "react";
import { GUAXUGE_CHUNKS } from "@/lib/gua-index-data";

function syncGuaxugeHeight(): void {
  const el = document.querySelector(".guaxuge-banner");
  if (!el) return;
  if (window.matchMedia("(max-width: 640px)").matches) {
    document.documentElement.style.setProperty("--sa-guaxuge-height", "0px");
    return;
  }
  const h = el.getBoundingClientRect().height;
  if (h > 0) document.documentElement.style.setProperty("--sa-guaxuge-height", `${h}px`);
}

export type SongFocusState = { pairs: number[]; label: string } | null;

export function GuaxugeBanner({
  songFocus,
  onSongFocusChange,
}: {
  songFocus: SongFocusState;
  onSongFocusChange: (next: SongFocusState) => void;
}) {
  useEffect(() => {
    syncGuaxugeHeight();
    if (document.fonts?.ready) document.fonts.ready.then(syncGuaxugeHeight);
    window.addEventListener("resize", syncGuaxugeHeight, { passive: true });
    return () => window.removeEventListener("resize", syncGuaxugeHeight);
  }, []);

  return (
    <div className="guaxuge-banner" id="guaxuge-banner">
      <div className="guaxuge-header">
        <div className="guaxuge-title-group">
          <span className="guaxuge-icon">📜</span>
          <span className="guaxuge-title">朱熹《上下经卦序歌》伴读聚焦</span>
          <span className="guaxuge-sub">点击诗句高亮专属对偶卦对（再次点击取消）</span>
        </div>
        <div className="guaxuge-tip" id="song-active-indicator">
          {songFocus
            ? `聚焦伴读：${songFocus.label} (第 ${songFocus.pairs[0]} ~ ${songFocus.pairs[songFocus.pairs.length - 1]} 对)`
            : "当前浏览：全景 32 对"}
        </div>
      </div>

      <div className="song-lines-wrapper">
        <div className="song-line-row">
          <span className="song-tag-label">上经·天道</span>
          <div className="song-chunks-list">
            {GUAXUGE_CHUNKS.upper.map((chunk) => {
              const active =
                songFocus !== null
                && songFocus.pairs.length === chunk.pairs.length
                && songFocus.pairs.every((p, i) => p === chunk.pairs[i]);
              return (
                <button
                  key={chunk.text}
                  type="button"
                  className={`song-chunk${active ? " active" : ""}`}
                  data-pairs={chunk.pairs.join(",")}
                  title={`对偶范围：第 ${chunk.pairs[0]} ~ ${chunk.pairs[chunk.pairs.length - 1]} 对`}
                  onClick={() => {
                    if (active) onSongFocusChange(null);
                    else onSongFocusChange({ pairs: chunk.pairs, label: chunk.text });
                  }}
                >
                  {chunk.text}
                </button>
              );
            })}
          </div>
        </div>

        <div className="song-line-row">
          <span className="song-tag-label">下经·人事</span>
          <div className="song-chunks-list">
            {GUAXUGE_CHUNKS.lower.map((chunk) => {
              const active =
                songFocus !== null
                && songFocus.pairs.length === chunk.pairs.length
                && songFocus.pairs.every((p, i) => p === chunk.pairs[i]);
              return (
                <button
                  key={chunk.text}
                  type="button"
                  className={`song-chunk${active ? " active" : ""}`}
                  data-pairs={chunk.pairs.join(",")}
                  title={`对偶范围：第 ${chunk.pairs[0]} ~ ${chunk.pairs[chunk.pairs.length - 1]} 对`}
                  onClick={() => {
                    if (active) onSongFocusChange(null);
                    else onSongFocusChange({ pairs: chunk.pairs, label: chunk.text });
                  }}
                >
                  {chunk.text}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
