import { idToBits } from "@hlw/core";
import { HexagramFigure } from "@/components/hexagram-figure";
import { buildHexagramLookupMap } from "@/lib/gua-detail-helper";

interface HexagramViewProps {
  name?: string;
  id?: number | string;
  lines?: string | number[];
  moving?: number[];
  size?: "sm" | "md" | "lg";
  caption?: string;
}

export function HexagramView({
  name,
  id,
  lines: rawLines,
  moving = [],
  size = "md",
  caption
}: HexagramViewProps) {
  let lineNumbers: number[] = [1, 1, 1, 1, 1, 1];
  if (rawLines) {
    if (typeof rawLines === "string") lineNumbers = rawLines.split("").map((c) => (c === "1" ? 1 : 0));
    else lineNumbers = rawLines;
  } else if (id) {
    // idToBits 对越界/非整数会抛错，先自行校验（见 packages/core/src/hexagram.ts）。
    const n = Number(id);
    if (Number.isInteger(n) && n >= 1 && n <= 64) lineNumbers = idToBits(n);
  }
  const lookupMap = buildHexagramLookupMap();
  const key = lineNumbers.map((b) => (b ? "1" : "0")).join("");
  const gua = lookupMap[key];
  const displayName =
    caption ||
    (name ? name : gua ? `${gua.name}（第 ${String(gua.id).padStart(2, "0")} 卦）` : id ? `第 ${id} 卦` : "");
  const movingSet = new Set(moving);

  return (
    <figure className={`interactive-hexagram interactive-hexagram--${size}`}>
      <HexagramFigure lines={lineNumbers} size={size} />
      {displayName && (
        <figcaption className="hexagram-caption">
          <span>{displayName}</span>
          {gua && <span className="caption-trigram">{gua.upperTrigram}上{gua.lowerTrigram}下</span>}
        </figcaption>
      )}
      {movingSet.size > 0 && (
        <div className="moving-markers" aria-label="动爻标注">
          {[6, 5, 4, 3, 2, 1].map((pos) => (
            <span key={pos} className={movingSet.has(pos) ? "marker-dot is-active" : "marker-dot"}>
              {movingSet.has(pos) ? "动" : ""}
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}
