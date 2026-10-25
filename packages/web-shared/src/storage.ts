import type { CastingResult } from "@hlw/core";
import { dbClear, dbGetAll, dbPutMany } from "./history-db";

export const HISTORY_KEY = "hlw.history.v1";
export const HISTORY_LIMIT = 20;

export interface HistoryEntry {
  id: string;
  createdAt: string;
  signature: string;
  result: CastingResult;
  /** 占时的 ISO 时刻。不存月柱日柱，读的时候再算。旧记录没有这一项。 */
  zhanShiAt?: string;
}

export function makeHistorySignature(result: CastingResult, zhanShiAt?: string): string {
  const base = `${result.primaryHexagramId}|${result.changingLines.join(",")}|${result.source}`;
  return zhanShiAt ? `${base}|${zhanShiAt}` : base;
}

/** 去重（按 signature）+ 限长（默认 20）。纯函数，可测试。 */
export function trimHistory(entries: HistoryEntry[], limit = HISTORY_LIMIT): HistoryEntry[] {
  const deduped: HistoryEntry[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!entry || typeof entry.signature !== "string") {
      continue;
    }
    if (seen.has(entry.signature)) {
      continue;
    }
    seen.add(entry.signature);
    deduped.push(entry);
  }
  return deduped.slice(0, limit);
}

/** 按 createdAt 倒序（新在前）。纯函数，可测试。 */
export function sortByNewest(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

export function isValidEntry(item: unknown): item is HistoryEntry {
  const e = item as HistoryEntry | null | undefined;
  return !!(
    e &&
    typeof e.id === "string" &&
    typeof e.signature === "string" &&
    typeof e.createdAt === "string" &&
    e.result &&
    typeof e.result.primaryHexagramId === "number" &&
    (e.zhanShiAt == null || typeof e.zhanShiAt === "string")
  );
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
    return trimHistory(parsed.filter(isValidEntry));
  } catch {
    return [];
  }
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof indexedDB !== "undefined";
}

/** 一次性迁移：localStorage 旧数据 → IndexedDB 后清除 localStorage。幂等。 */
export async function initHistory(): Promise<void> {
  if (!isBrowser()) return;
  const raw = window.localStorage.getItem(HISTORY_KEY);
  if (!raw) return;
  const legacy = safeParseHistory(raw);
  if (legacy.length) {
    const existing = await dbGetAll();
    await dbPutMany(trimHistory([...legacy, ...existing]));
  }
  window.localStorage.removeItem(HISTORY_KEY);
}

export async function readHistory(): Promise<HistoryEntry[]> {
  if (!isBrowser()) return [];
  await initHistory();
  return sortByNewest(trimHistory(await dbGetAll()));
}

export async function saveHistory(result: CastingResult, zhanShiAt?: string): Promise<HistoryEntry[]> {
  if (!isBrowser()) return [];
  await initHistory();
  const next: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    signature: makeHistorySignature(result, zhanShiAt),
    result,
    ...(zhanShiAt ? { zhanShiAt } : {})
  };
  const merged = trimHistory([next, ...(await dbGetAll())]);
  await dbClear();
  await dbPutMany(merged);
  return sortByNewest(merged);
}

export interface HistoryBackup {
  format: "hlw-history-backup";
  version: 1;
  exportedAt: string;
  entries: HistoryEntry[];
}

/** 备份文本：format + version 元信息 + 全量条目。 */
export function buildBackupText(entries: HistoryEntry[]): string {
  const backup: HistoryBackup = {
    format: "hlw-history-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    entries: sortByNewest(entries)
  };
  return JSON.stringify(backup, null, 2);
}

/** 解析备份文本；非本格式/损坏 → 空数组（不抛）。 */
export function parseBackup(text: string): HistoryEntry[] {
  try {
    const obj = JSON.parse(text) as Partial<HistoryBackup> | null;
    if (!obj || obj.format !== "hlw-history-backup" || !Array.isArray(obj.entries)) {
      return [];
    }
    return trimHistory(obj.entries.filter(isValidEntry));
  } catch {
    return [];
  }
}

/** 导出：全量记录 → 备份 JSON 文本（供下载）。 */
export async function exportHistory(): Promise<string> {
  return buildBackupText(await readHistory());
}

/** 导入：解析备份文本并合并（去重 + 限长）。返回导入的条目数。 */
export async function importHistory(text: string): Promise<{ count: number }> {
  if (!isBrowser()) return { count: 0 };
  const incoming = parseBackup(text);
  if (!incoming.length) return { count: 0 };
  await initHistory();
  const existing = await dbGetAll();
  const merged = trimHistory([...incoming, ...existing]);
  await dbClear();
  await dbPutMany(merged);
  return { count: incoming.length };
}