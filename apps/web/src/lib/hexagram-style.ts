export type HexagramFigureSize = "sm" | "md" | "lg";

export interface HexagramFigurePreset {
  width: number;
  rowGap: number;
  segmentHeight: number;
  yinGap: number;
  positionWidth: number;
  lineMinWidth: number;
}

export interface HexagramFigureTheme {
  lineColor: string;
  movingStart: string;
  movingEnd: string;
  tagColor: string;
}

export const HEXAGRAM_SIZE_PRESETS: Record<HexagramFigureSize, HexagramFigurePreset> = {
  sm: {
    width: 168,
    rowGap: 5,
    segmentHeight: 10,
    yinGap: 10,
    positionWidth: 34,
    lineMinWidth: 88
  },
  md: {
    width: 240,
    rowGap: 7,
    segmentHeight: 11,
    yinGap: 15,
    positionWidth: 36,
    lineMinWidth: 112
  },
  lg: {
    width: 288,
    rowGap: 8,
    segmentHeight: 12,
    yinGap: 16,
    positionWidth: 40,
    lineMinWidth: 132
  }
};

export const HEXAGRAM_THEME_DEFAULT: HexagramFigureTheme = {
  lineColor: "#1b1a17",
  movingStart: "var(--accent-soft)",
  movingEnd: "var(--accent)",
  tagColor: "var(--accent)"
};

export interface HexagramFigureStyleOptions {
  size?: HexagramFigureSize;
  preset?: Partial<HexagramFigurePreset>;
  theme?: Partial<HexagramFigureTheme>;
}

export function mergeHexagramPreset(
  size: HexagramFigureSize,
  preset?: Partial<HexagramFigurePreset>
): HexagramFigurePreset {
  return {
    ...HEXAGRAM_SIZE_PRESETS[size],
    ...(preset ?? {})
  };
}

export function mergeHexagramTheme(theme?: Partial<HexagramFigureTheme>): HexagramFigureTheme {
  return {
    ...HEXAGRAM_THEME_DEFAULT,
    ...(theme ?? {})
  };
}

export function buildHexagramFigureStyleVars({
  size = "md",
  preset,
  theme
}: HexagramFigureStyleOptions = {}): string {
  const mergedPreset = mergeHexagramPreset(size, preset);
  const mergedTheme = mergeHexagramTheme(theme);
  return [
    `--hf-width:${mergedPreset.width}px`,
    `--hf-row-gap:${mergedPreset.rowGap}px`,
    `--hf-segment-height:${mergedPreset.segmentHeight}px`,
    `--hf-yin-gap:${mergedPreset.yinGap}px`,
    `--hf-position-width:${mergedPreset.positionWidth}px`,
    `--hf-line-min-width:${mergedPreset.lineMinWidth}px`,
    `--hf-line-color:${mergedTheme.lineColor}`,
    `--hf-moving-start:${mergedTheme.movingStart}`,
    `--hf-moving-end:${mergedTheme.movingEnd}`,
    `--hf-tag-color:${mergedTheme.tagColor}`
  ].join(";");
}
