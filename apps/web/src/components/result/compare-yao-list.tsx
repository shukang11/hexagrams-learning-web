import { isYangLine, lineTitle, type LinePos, type LineValue } from "@hlw/core";

export function CompareYaoList({
  lines,
  changing,
}: {
  lines: LineValue[];
  changing: readonly LinePos[];
}) {
  return (
    <div className="compare-yao-list">
      {[5, 4, 3, 2, 1, 0].map((i) => {
        const value = lines[i]!;
        const position = (i + 1) as LinePos;
        const isYang = isYangLine(value);
        const isMoving = changing.includes(position);
        return (
          <div key={position} className={`yao-strip-item${isMoving ? " is-moving" : ""}`}>
            <span className="yao-pos-tag">{lineTitle(value, position)}</span>
            <div className={`yao-graphic${isYang ? "" : " is-broken"}`}>
              {isYang ? <span /> : <><span /><span /></>}
            </div>
            <span className="yao-motion-tag">{isMoving ? "动爻" : ""}</span>
          </div>
        );
      })}
    </div>
  );
}
