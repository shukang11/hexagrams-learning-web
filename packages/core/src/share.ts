import {
  applyChanges,
  bitsToId,
  idToBaseLines,
  linesToBits,
  normalizeChangingLines
} from "./hexagram";
import type { CastingResult, LinePos, LineValue, SharePayload } from "./types";

function toChangingLineValues(baseLines: LineValue[], changingLines: LinePos[]): LineValue[] {
  const lineSet = new Set(changingLines);
  return baseLines.map((line, idx) => {
    const pos = (idx + 1) as LinePos;
    if (!lineSet.has(pos)) {
      return line;
    }
    return line === 7 ? 9 : 6;
  });
}

export function encodeShare(payload: SharePayload): string {
  const moving = normalizeChangingLines(payload.m);
  const mValue = moving.join(",");
  const h = Math.trunc(payload.h);
  if (h < 1 || h > 64) {
    throw new Error("h 必须在 1..64");
  }
  if (payload.src !== "manual" && payload.src !== "random") {
    throw new Error("src 必须是 random 或 manual");
  }
  return `?h=${h}&m=${mValue}&src=${payload.src}`;
}

export function decodeShare(search: URLSearchParams): SharePayload | null {
  const hValue = Number(search.get("h"));
  if (!Number.isInteger(hValue) || hValue < 1 || hValue > 64) {
    return null;
  }

  const src = search.get("src");
  if (src !== "manual" && src !== "random") {
    return null;
  }

  const rawM = (search.get("m") ?? "").trim();
  const lines = rawM.length
    ? rawM.split(",").map((chunk) => Number(chunk.trim()))
    : [];
  if (lines.some((line) => !Number.isInteger(line))) {
    return null;
  }

  const normalized = normalizeChangingLines(lines);
  if (normalized.length !== lines.length) {
    return null;
  }

  return {
    h: hValue,
    m: normalized,
    src
  };
}

export function sharePayloadToCastingResult(payload: SharePayload): CastingResult {
  const baseLines = idToBaseLines(payload.h);
  const moving = normalizeChangingLines(payload.m);
  const lines = toChangingLineValues(baseLines, moving);
  const changedBits = applyChanges(linesToBits(lines), moving);
  return {
    primaryHexagramId: payload.h,
    changingLines: moving,
    changedHexagramId: bitsToId(changedBits),
    source: payload.src,
    lines
  };
}
