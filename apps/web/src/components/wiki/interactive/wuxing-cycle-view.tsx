"use client";

import { useMemo, useState } from "react";
import {
  KE_EDGES,
  relationOf,
  SHENG_EDGES,
  WUXING,
  type WuxingName,
} from "./wuxing-relations";

const NODE_CLASS: Record<WuxingName, string> = {
  木: "wuxing-node--mu",
  火: "wuxing-node--huo",
  土: "wuxing-node--tu",
  金: "wuxing-node--jin",
  水: "wuxing-node--shui",
};

/** 五边形顶点，百分比坐标（木在上，顺时针生）。 */
const NODE_POS: Record<WuxingName, { x: number; y: number }> = {
  木: { x: 50, y: 12 },
  火: { x: 86, y: 38 },
  土: { x: 72, y: 82 },
  金: { x: 28, y: 82 },
  水: { x: 14, y: 38 },
};

function edgeKey(from: WuxingName, to: WuxingName): string {
  return `${from}-${to}`;
}

export function WuxingCycleView() {
  const [selected, setSelected] = useState<WuxingName | null>("木");
  const rel = selected ? relationOf(selected) : null;

  const activeSheng = useMemo(() => (rel ? new Set([edgeKey(rel.name, rel.sheng)]) : new Set<string>()), [rel]);
  const activeKe = useMemo(() => (rel ? new Set([edgeKey(rel.name, rel.ke)]) : new Set<string>()), [rel]);
  const related = useMemo(() => {
    if (!rel) return new Set<WuxingName>();
    return new Set<WuxingName>([rel.sheng, rel.ke, rel.shengBy, rel.keBy]);
  }, [rel]);

  return (
    <div className="wuxing-cycle">
      <div className="wuxing-cycle-header">
        <span className="wuxing-cycle-badge">生克</span>
        <span className="wuxing-cycle-caption">点一个。</span>
      </div>

      <div className="wuxing-cycle-stage">
        <svg className="wuxing-cycle-svg" viewBox="0 0 100 100" aria-hidden="true">
          {SHENG_EDGES.map(([from, to]) => {
            const a = NODE_POS[from];
            const b = NODE_POS[to];
            const key = edgeKey(from, to);
            const active = activeSheng.has(key);
            return (
              <line
                key={`sheng-${key}`}
                className={active ? "wuxing-edge is-sheng is-active" : "wuxing-edge is-sheng"}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
              />
            );
          })}
          {KE_EDGES.map(([from, to]) => {
            const a = NODE_POS[from];
            const b = NODE_POS[to];
            const key = edgeKey(from, to);
            const active = activeKe.has(key);
            if (!selected) return null;
            return (
              <line
                key={`ke-${key}`}
                className={active ? "wuxing-edge is-ke is-active" : "wuxing-edge is-ke"}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
              />
            );
          })}
        </svg>

        {WUXING.map((name) => {
          const pos = NODE_POS[name];
          const isSelected = selected === name;
          const isRelated = related.has(name);
          return (
            <button
              key={name}
              type="button"
              className={`wuxing-node ${NODE_CLASS[name]}${isSelected ? " is-selected" : ""}${!isSelected && isRelated ? " is-related" : ""}`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              aria-pressed={isSelected}
              aria-label={`五行${name}`}
              onClick={() => setSelected(name)}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div className="wuxing-readout" aria-live="polite">
        {rel ? (
          <>
            <p className="wuxing-readout-title">
              {rel.name}生{rel.sheng}，{rel.name}克{rel.ke}。
            </p>
            <p className="wuxing-readout-body">
              生{rel.name}的是{rel.shengBy}，克{rel.name}的是{rel.keBy}。
            </p>
            <div className="wuxing-facts">
              <div className="wuxing-fact">
                <span className="wuxing-fact-label">我生</span>
                <span className="wuxing-fact-value">{rel.sheng}</span>
              </div>
              <div className="wuxing-fact">
                <span className="wuxing-fact-label">我克</span>
                <span className="wuxing-fact-value">{rel.ke}</span>
              </div>
              <div className="wuxing-fact">
                <span className="wuxing-fact-label">生我</span>
                <span className="wuxing-fact-value">{rel.shengBy}</span>
              </div>
              <div className="wuxing-fact">
                <span className="wuxing-fact-label">克我</span>
                <span className="wuxing-fact-value">{rel.keBy}</span>
              </div>
            </div>
          </>
        ) : (
          <p className="wuxing-readout-body">点上面任意一个，关系会亮起来。</p>
        )}
      </div>
    </div>
  );
}
