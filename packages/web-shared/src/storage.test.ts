import { describe, expect, test } from "bun:test";
import {
  buildBackupText,
  isValidEntry,
  makeHistorySignature,
  parseBackup,
  sortByNewest,
  trimHistory,
  type HistoryEntry
} from "./storage";

function makeEntry(idx: number, overrides: Partial<HistoryEntry> = {}): HistoryEntry {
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
    },
    ...overrides
  };
}

describe("trimHistory", () => {
  test("keeps max 20 items", () => {
    const entries = Array.from({ length: 21 }, (_, idx) => makeEntry(idx));
    const trimmed = trimHistory(entries);
    expect(trimmed).toHaveLength(20);
  });

  test("dedupes by signature（保留前者）", () => {
    const a = makeEntry(1, { signature: "same" });
    const b = makeEntry(2, { signature: "same" });
    const trimmed = trimHistory([a, b]);
    expect(trimmed).toHaveLength(1);
    expect(trimmed[0]!.id).toBe("id-1");
  });
});

describe("sortByNewest", () => {
  test("createdAt 倒序", () => {
    const older = makeEntry(1, { createdAt: "2026-01-01T00:00:00.000Z" });
    const newer = makeEntry(2, { createdAt: "2026-02-01T00:00:00.000Z" });
    expect(sortByNewest([older, newer])[0]!.id).toBe("id-2");
  });
});

describe("备份导出/导入（纯逻辑）", () => {
  test("buildBackupText → parseBackup 往返一致", () => {
    const entries = [makeEntry(1), makeEntry(2)];
    const parsed = parseBackup(buildBackupText(entries));
    expect(parsed).toHaveLength(2);
    expect(parsed[0]!.signature).toBe("sig-2"); // 导出时按 newest 排序
    expect(parsed[1]!.signature).toBe("sig-1");
  });

  test("parseBackup 拒绝非备份格式", () => {
    expect(parseBackup("not json")).toEqual([]);
    expect(parseBackup('[{"id":1}]')).toEqual([]); // 缺 format 头
    expect(parseBackup('{"format":"other","entries":[]}')).toEqual([]);
  });

  test("parseBackup 过滤非法条目并限长", () => {
    const backup = {
      format: "hlw-history-backup",
      version: 1,
      exportedAt: "2026-09-02T00:00:00.000Z",
      entries: [makeEntry(1), { junk: true }, ...Array.from({ length: 19 }, (_, i) => makeEntry(i + 2))]
    } as never;
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed).toHaveLength(20); // 21 条候选 - 1 非法 = 20 有效，全部保留
    expect(parsed.every((e) => typeof e.result?.primaryHexagramId === "number")).toBe(true);
  });

  test("旧 localStorage 数组格式（无 backup 头）不被当作备份", () => {
    expect(parseBackup(JSON.stringify([makeEntry(1)]))).toEqual([]);
  });
});

describe("占时签名", () => {
  const result = {
    primaryHexagramId: 1,
    changingLines: [] as number[],
    changedHexagramId: 1,
    source: "manual" as const,
    lines: [7, 7, 7, 7, 7, 7] as HistoryEntry["result"]["lines"]
  };

  test("没有占时的旧记录沿用原来的签名，并且能过校验", () => {
    const signature = makeHistorySignature(result);
    expect(signature).toBe("1||manual");
    const entry = makeEntry(1, { signature, result });
    expect(isValidEntry(entry)).toBe(true);
    expect(entry.zhanShiAt).toBeUndefined();
    const parsed = parseBackup(buildBackupText([entry]));
    expect(parsed).toHaveLength(1);
    expect(parsed[0]!.zhanShiAt).toBeUndefined();
  });

  test("同一卦两个占时都留得住", () => {
    const early = "2026-02-03T15:00:00.000Z";
    const later = "2026-02-04T15:00:00.000Z";
    const a = makeEntry(1, {
      result,
      zhanShiAt: early,
      signature: makeHistorySignature(result, early)
    });
    const b = makeEntry(2, {
      result,
      zhanShiAt: later,
      signature: makeHistorySignature(result, later)
    });
    expect(a.signature).not.toBe(b.signature);
    const kept = trimHistory([a, b]);
    expect(kept).toHaveLength(2);
    const parsed = parseBackup(buildBackupText(kept));
    expect(parsed.map((entry) => entry.zhanShiAt).sort()).toEqual([early, later]);
  });
});
