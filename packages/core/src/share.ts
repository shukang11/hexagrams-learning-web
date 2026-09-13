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
  if (payload.src !== "manual" && payload.src !== "random" && payload.src !== "number" && payload.src !== "time") {
    throw new Error("src 必须是 random/manual/number/time");
  }
  const v = payload.v ?? 1;
  if (!Number.isInteger(v) || v < 1) {
    throw new Error("v 必须是正整数");
  }
  if (v !== 1) {
    throw new Error(`暂不支持复现协议版本 v${v}`);
  }
  return `?h=${h}&m=${mValue}&src=${payload.src}&v=${v}`;
}

export function decodeShare(search: URLSearchParams): SharePayload | null {
  const hValue = Number(search.get("h"));
  if (!Number.isInteger(hValue) || hValue < 1 || hValue > 64) {
    return null;
  }

  const src = search.get("src");
  if (src !== "manual" && src !== "random" && src !== "number" && src !== "time") {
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

  // 版本：缺省按 v1 解读（兼容历史链接）；未知版本拒绝，防还原错误
  const vValue = search.get("v");
  let v = 1;
  if (vValue !== null) {
    v = Number(vValue);
    if (!Number.isInteger(v) || v < 1) {
      return null;
    }
  }
  if (v !== 1) {
    return null;
  }

  return {
    h: hValue,
    m: normalized,
    src,
    v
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
