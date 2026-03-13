import type { HexagramFigurePreset, HexagramFigureSize, HexagramFigureTheme } from "./hexagram-style";
import { buildHexagramFigureStyleVars } from "./hexagram-style";

function normalizeBits(bits: number[]): number[] {
  const normalized = Array.isArray(bits) ? bits.slice(0, 6) : [];
  while (normalized.length < 6) {
    normalized.push(0);
  }
  return normalized.map((bit) => (bit ? 1 : 0));
}

interface RenderHexagramFigureOptions {
  size?: HexagramFigureSize;
  preset?: Partial<HexagramFigurePreset>;
  theme?: Partial<HexagramFigureTheme>;
}

export function renderHexagramFigureHTML(
  bits: number[],
  { size = "md", preset, theme }: RenderHexagramFigureOptions = {}
): string {
  const rows = normalizeBits(bits)
    .map((bit, idx) => ({ bit, position: idx + 1 }))
    .reverse()
    .map(({ bit }) => {
      const shape = bit
        ? `<span class="yao-line__shape"><span class="yao-line__segment"></span></span>`
        : `<span class="yao-line__shape"><span class="yao-line__segment"></span><span class="yao-line__gap"></span><span class="yao-line__segment"></span></span>`;
      return `<div class="yao-line ${bit ? "is-yang" : "is-yin"}">${shape}</div>`;
    })
    .join("");

  const styleVars = buildHexagramFigureStyleVars({ size, preset, theme });
  return `<div class="hexagram-figure hexagram-figure--${size}" style="${styleVars}" role="img" aria-label="卦象">${rows}</div>`;
}

export function renderMovingLinesHTML(changingLines: number[], source: "random" | "manual"): string {
  const normalized = [...new Set(changingLines)]
    .filter((line) => Number.isInteger(line) && line >= 1 && line <= 6)
    .sort((a, b) => a - b);

  const badges = normalized.length
    ? normalized.map((line) => `<span class="moving-badge">第${line}爻</span>`).join("")
    : `<span class="moving-badge is-empty">无动爻</span>`;

  const sourceText = source === "random" ? "随机模拟" : "手动录入";

  return `<div class="moving-badge-list">${badges}</div><p class="moving-source">起卦方式：${sourceText}</p>`;
}
