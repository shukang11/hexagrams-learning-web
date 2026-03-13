import { describe, expect, test } from "bun:test";
import { trimHistory, type HistoryEntry } from "./storage";

function makeEntry(idx: number): HistoryEntry {
  return {
    id: `id-${idx}`,
    createdAt: new Date(2026, 1, idx + 1).toISOString(),
    signature: `sig-${idx}`,
    result: {
      primaryHexagramId: idx + 1,
      changingLines: [],
      changedHexagramId: idx + 1,
      source: "random",
      lines: [7, 8, 7, 8, 7, 8]
    }
  };
}

describe("trimHistory", () => {
  test("keeps max 20 items", () => {
    const entries = Array.from({ length: 21 }, (_, idx) => makeEntry(idx));
    const trimmed = trimHistory(entries);
    expect(trimmed).toHaveLength(20);
  });
});
