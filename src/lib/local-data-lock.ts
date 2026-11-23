/**
 * Coordinates app-owned local writes with a future full-dataset restore.
 *
 * In browsers with Web Locks, every writer and restore uses the same exclusive
 * lock. Browsers without Web Locks may continue normal local writes, but the
 * restore path is fail-closed and must remain unavailable there.
 */
export const LOCAL_DATA_LOCK_NAME = "sakina-local-restore-v1";

let inProcessQueue: Promise<void> = Promise.resolve();

export async function withLocalDataWriteLock<T>(operation: () => Promise<T> | T): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(LOCAL_DATA_LOCK_NAME, { mode: "exclusive" }, operation);
  }

  // Without cross-tab Web Locks, restore is disabled. Existing app writes may
  // proceed normally; an in-process queue is used only outside the browser.
  if (typeof window !== "undefined") return operation();

  const previous = inProcessQueue;
  let release!: () => void;
  inProcessQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
}

/** Restore requires a real browser-wide lock; it must never fall back to local-only serialization. */
export async function withLocalDataRestoreLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(LOCAL_DATA_LOCK_NAME, { mode: "exclusive" }, operation);
  }
  if (typeof window !== "undefined") {
    throw new Error("متصفحك لا يدعم قفل الاستعادة الآمن بين النوافذ. حدّث المتصفح قبل متابعة استعادة البيانات.");
  }
  return withLocalDataWriteLock(operation);
}
