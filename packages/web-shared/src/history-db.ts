import type { HistoryEntry } from "./storage";

// IndexedDB 薄封装：历史记录主存储（替代 localStorage）。
// DB: hlw-history / version 1 / store "entries"，keyPath=id。
// 仅在浏览器可用；SSG/测试环境由调用方守卫。

const DB_NAME = "hlw-history";
const DB_VERSION = 1;
const STORE = "entries";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

export async function dbGetAll(): Promise<HistoryEntry[]> {
  const db = await openDb();
  try {
    return await new Promise<HistoryEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result ?? []) as HistoryEntry[]);
      req.onerror = () => reject(req.error ?? new Error("getAll failed"));
    });
  } finally {
    db.close();
  }
}

export async function dbPutMany(entries: HistoryEntry[]): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("putMany failed"));
    });
  } finally {
    db.close();
  }
}

export async function dbClear(): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("clear failed"));
    });
  } finally {
    db.close();
  }
}