"use client";

import type { TeachingPayload } from "@/lib/gua-teaching";
import { useTeachingDrawer } from "./gua-detail-teaching";

export function HeroTeachingPills({ teaching }: { teaching: TeachingPayload }) {
  const { openDrawer } = useTeachingDrawer();

  return (
    <div className="hex-meta-strip">
      {teaching.modules.map((mod) => (
        <button
          key={mod.key}
          type="button"
          className="meta-pill js-meta-pill"
          data-dim={mod.key}
          aria-label={`查看${mod.label}教学解释`}
          onClick={(e) => openDrawer(mod.key, e.currentTarget)}
        >
          <span className="meta-pill-header">
            <span className="meta-pill-label">{mod.label}</span>
            <span className="meta-help-icon" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
          </span>
          <span className="meta-pill-val">{mod.value}</span>
          <span className="meta-pill-sub">{mod.sub}</span>
        </button>
      ))}

      <button
        type="button"
        className="meta-pill meta-pill--more js-meta-pill"
        data-dim="more"
        aria-label="查看更多象数维度：错卦、综卦、互卦、十二辟卦与文王序位"
        onClick={(e) => openDrawer("more", e.currentTarget)}
      >
        <span className="meta-pill-header">
          <span className="meta-pill-label">更多维度</span>
          <span className="meta-help-icon meta-help-icon--more" aria-hidden="true">＋</span>
        </span>
        <span className="meta-pill-val">错 · 综 · 互 · 辟卦</span>
        <span className="meta-pill-sub">关系网络与序位</span>
      </button>
    </div>
  );
}
