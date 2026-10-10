import { isYangLine, type LineValue } from "@hlw/core";
import { cn } from "@/lib/utils";

interface HexagramFigureProps {
  lines: number[];
  size?: "sm" | "md" | "lg";
  className?: string;
  shi?: number;
}

export function HexagramFigure({ lines, size = "md", className, shi }: HexagramFigureProps) {
  const boolLines = lines.map((val) =>
    isYangLine((val === 1 ? 7 : val === 0 ? 8 : val) as LineValue)
  );
  const displayLines = boolLines
    .map((isYang, idx) => ({ isYang, position: idx + 1 }))
    .reverse();

  return (
    <div
      className={cn(`hexagram-figure hexagram-figure--${size}`, className)}
      aria-hidden="true"
    >
      {displayLines.map(({ isYang, position }) => (
        <div
          key={position}
          className={cn(
            "figure-line",
            isYang ? "is-yang" : "is-yin",
            shi === position && "is-shi"
          )}
        >
          {isYang ? (
            <span className="seg" />
          ) : (
            <>
              <span className="seg" />
              <span className="gap" />
              <span className="seg" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}
