import type { CastingResult } from "@hlw/core";

export const HISTORY_KEY = "hlw.history.v1";
export const HISTORY_LIMIT = 20;

export interface HistoryEntry {
  id: string;
  createdAt: string;
  signature: string;
  result: CastingResult;
}

export function makeHistorySignature(result: CastingResult): string {
  return `${result.primaryHexagramId}|${result.changingLines.join(",")}|${result.source}`;
}

export function trimHistory(entries: HistoryEntry[], limit = HISTORY_LIMIT): HistoryEntry[] {
  const deduped: HistoryEntry[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.signature)) {
      continue;
    }
    seen.add(entry.signature);
    deduped.push(entry);
  }
  return deduped.slice(0, limit);
}

export function safeParseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const valid = parsed.filter((item) => {
      return (
        item &&
        typeof item.id === "string" &&
        typeof item.signature === "string" &&
        typeof item.createdAt === "string" &&
        item.result &&
        typeof item.result.primaryHexagramId === "number"
      );
    }) as HistoryEntry[];
    return trimHistory(valid);
  } catch {
    return [];
  }
}

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  return safeParseHistory(window.localStorage.getItem(HISTORY_KEY));
}

export function saveHistory(result: CastingResult): HistoryEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  const signature = makeHistorySignature(result);
  const next: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    signature,
    result
  };
  const merged = trimHistory([next, ...readHistory()]);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(merged));
  return merged;
}
