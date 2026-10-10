import { changedHexagramId, linesToHexagramId, type LinePos, type LineValue } from "@hlw/core";
import type { HexagramPairModel } from "@/components/start/hexagram-pair-preview-view";

export const LINE_POSITIONS: readonly LinePos[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_MANUAL_LINES: LineValue[] = [7, 7, 7, 7, 7, 7];

export function hexagramPairFromLines(lines: readonly LineValue[]): HexagramPairModel {
  const movingPositions = lines
    .map((val, idx) => (val === 6 || val === 9 ? ((idx + 1) as LinePos) : null))
    .filter((p): p is LinePos => p !== null);
  return {
    primaryHexagramId: linesToHexagramId([...lines]),
    changedHexagramId: changedHexagramId([...lines], movingPositions),
    changingLines: movingPositions,
    lines: [...lines],
  };
}
