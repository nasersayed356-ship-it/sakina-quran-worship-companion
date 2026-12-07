import { recordingMetaSchema, type RecordingMeta } from "./memorization";

/**
 * Binary audio lives in IndexedDB (not localStorage): recordings stay on this
 * device and are never uploaded. Metadata and audio are stored in two object
 * stores of one database so listing the library does not load audio bytes.
 */
const DB_NAME = "sakina.memorization.v1";
const META_STORE = "meta";
const AUDIO_STORE = "audio";

export function recordingsSupported(): boolean {
  return typeof indexedDB !== "undefined";
}

export class QuotaExceeded extends Error {
  constructor() {
    super("مساحة التخزين على الجهاز غير كافية");
    this.name = "QuotaExceeded";
  }
}

function wrapError(err: unknown): Error {
  if (typeof err === "object" && err !== null) {
    const candidate = err as { name?: unknown; code?: unknown };
    // IndexedDB errors may originate in another realm (or a test/runtime shim),
    // so do not depend on this realm's DOMException constructor.
    if (candidate.name === "QuotaExceededError" || candidate.code === 22) return new QuotaExceeded();
  }
  return err instanceof Error ? err : new Error("تعذّر الوصول إلى التخزين المحلي");
}

function req<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(wrapError(request.error));
  });
}

async function openDb(factory: IDBFactory = indexedDB): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME, 1);
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(wrapError(error));
    };
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      // A blocked open can later succeed after another tab closes. If the
      // caller has already received the blocked error, do not leak the handle.
      if (settled) {
        db.close();
        return;
      }
      settled = true;
      resolve(db);
    };
    request.onerror = () => fail(request.error);
    request.onblocked = () => fail(new Error("Database upgrade is blocked by another open tab"));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(wrapError(tx.error));
    tx.onabort = () => reject(wrapError(tx.error));
  });
}

export type RecordingListStatus = "ok" | "partial";
export type RecordingListResult = { items: RecordingMeta[]; status: RecordingListStatus; invalidRows: number };

export async function listRecordingsWithStatus(factory?: IDBFactory): Promise<RecordingListResult> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction(META_STORE, "readonly");
    const done = txDone(tx);
    let raw: unknown[];
    try {
      raw = await req(tx.objectStore(META_STORE).getAll());
    } catch (error) {
      try {
        await done;
      } catch {
        // The transaction failure is expected after the request has failed.
      }
      throw error;
    }
    await done;
    const metas: RecordingMeta[] = [];
    let invalidRows = 0;
    for (const item of raw) {
      const parsed = recordingMetaSchema.safeParse(item);
      if (parsed.success) metas.push(parsed.data);
      else invalidRows += 1;
    }
    return {
      items: metas.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      status: invalidRows ? "partial" : "ok",
      invalidRows,
    };
  } finally {
    db.close();
  }
}

export async function listRecordings(factory?: IDBFactory): Promise<RecordingMeta[]> {
  return (await listRecordingsWithStatus(factory)).items;
}

export async function saveRecording(meta: RecordingMeta, audio: Blob, factory?: IDBFactory): Promise<void> {
  const parsed = recordingMetaSchema.parse(meta);
  if (audio.size === 0) throw new Error("Recording audio is empty");
  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE], "readwrite");
    const done = txDone(tx);
    try {
      // add(), unlike put(), refuses an existing ID so an accidental
      // collision cannot silently replace a previously saved recording.
      tx.objectStore(META_STORE).add(parsed);
      tx.objectStore(AUDIO_STORE).add(audio, parsed.id);
      await done;
    } catch (error) {
      // A synchronous put() failure must not leave the earlier metadata write
      // committed. Abort the shared transaction and consume its completion error.
      try {
        tx.abort();
      } catch {
        // The transaction may already have aborted or completed.
      }
      try {
        await done;
      } catch {
        // Preserve the original request/clone error below.
      }
      throw wrapError(error);
    }
  } finally {
    db.close();
  }
}

export type RecordingBackupItem = { meta: RecordingMeta; audio: Blob };
export type RecordingBackupImportResult = { imported: number; skipped: number; incompleteSkipped: number };

export async function exportRecordingsForBackup(factory?: IDBFactory): Promise<RecordingBackupItem[]> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE], "readonly");
    const done = txDone(tx);
    let rawMeta: unknown[];
    let rawAudio: unknown[];
    let audioKeys: IDBValidKey[];
    try {
      [rawMeta, rawAudio, audioKeys] = await Promise.all([
        req(tx.objectStore(META_STORE).getAll()),
        req(tx.objectStore(AUDIO_STORE).getAll()),
        req(tx.objectStore(AUDIO_STORE).getAllKeys()),
      ]);
    } catch (error) {
      try { await done; } catch { /* consume the aborted transaction */ }
      throw error;
    }
    await done;
    const audioById = new Map<string, unknown>();
    audioKeys.forEach((key, index) => {
      if (typeof key === "string") audioById.set(key, rawAudio[index]);
    });
    const items: RecordingBackupItem[] = [];
    for (const raw of rawMeta) {
      const parsed = recordingMetaSchema.safeParse(raw);
      if (!parsed.success) throw new Error("لا يمكن إنشاء نسخة كاملة: توجد بيانات تسجيل تالفة.");
      const audio = audioById.get(parsed.data.id);
      if (!(audio instanceof Blob) || audio.size <= 0) {
        throw new Error("لا يمكن إنشاء نسخة كاملة: يوجد ملف صوتي مفقود أو تالف.");
      }
      items.push({ meta: parsed.data, audio });
    }
    if (audioKeys.length !== items.length || audioById.size !== items.length) {
      throw new Error("لا يمكن إنشاء نسخة كاملة: توجد ملفات صوتية يتيمة أو غير مرتبطة بسجل.");
    }
    return items;
  } finally {
    db.close();
  }
}

export async function importRecordingsWithoutOverwrite(
  items: RecordingBackupItem[],
  factory?: IDBFactory,
): Promise<RecordingBackupImportResult> {
  const validated = items.map((item) => {
    const meta = recordingMetaSchema.parse(item.meta);
    if (!(item.audio instanceof Blob) || item.audio.size <= 0) {
      throw new Error("ملف صوتي غير صالح في النسخة الاحتياطية.");
    }
    return { meta, audio: item.audio };
  });
  const ids = new Set<string>();
  for (const item of validated) {
    if (ids.has(item.meta.id)) throw new Error("النسخة الاحتياطية تحتوي معرّفات تسجيل مكررة.");
    ids.add(item.meta.id);
  }

  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE], "readwrite");
    const done = txDone(tx);
    const metaStore = tx.objectStore(META_STORE);
    const audioStore = tx.objectStore(AUDIO_STORE);
    let existingMeta: IDBValidKey[];
    let existingAudio: IDBValidKey[];
    try {
      [existingMeta, existingAudio] = await Promise.all([
        req(metaStore.getAllKeys()),
        req(audioStore.getAllKeys()),
      ]);
    } catch (error) {
      try { await done; } catch { /* consume transaction failure */ }
      throw error;
    }
    const existingMetaIds = new Set(existingMeta.filter((key): key is string => typeof key === "string"));
    const existingAudioIds = new Set(existingAudio.filter((key): key is string => typeof key === "string"));
    const existing = new Set([...existingMetaIds, ...existingAudioIds]);
    let imported = 0;
    let skipped = 0;
    let incompleteSkipped = 0;
    try {
      for (const item of validated) {
        if (existing.has(item.meta.id)) {
          skipped += 1;
          if (!existingMetaIds.has(item.meta.id) || !existingAudioIds.has(item.meta.id)) incompleteSkipped += 1;
          continue;
        }
        metaStore.add(item.meta);
        audioStore.add(item.audio, item.meta.id);
        imported += 1;
      }
      await done;
      return { imported, skipped, incompleteSkipped };
    } catch (error) {
      try { tx.abort(); } catch { /* transaction already settled */ }
      try { await done; } catch { /* preserve original failure */ }
      throw wrapError(error);
    }
  } finally {
    db.close();
  }
}

export async function getRecordingAudio(id: string, factory?: IDBFactory): Promise<Blob | null> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction(AUDIO_STORE, "readonly");
    const done = txDone(tx);
    let blob: unknown;
    try {
      blob = await req(tx.objectStore(AUDIO_STORE).get(id));
    } catch (error) {
      // Consume the transaction failure that normally accompanies a failed
      // request, while preserving the original request error for the caller.
      try {
        await done;
      } catch {
        // The transaction failure is expected after the request has failed.
      }
      throw error;
    }
    await done;
    // IndexedDB may return a Blob or a compatible structured-clone object.
    // Reject malformed and zero-byte entries so the UI never offers an empty
    // or unusable recording as playable audio.
    if (!blob || typeof blob !== "object" || !("size" in blob) || !("type" in blob)) return null;
    const candidate = blob as { size: unknown; type: unknown };
    if (typeof candidate.size !== "number" || !Number.isFinite(candidate.size) || candidate.size <= 0) return null;
    if (typeof candidate.type !== "string") return null;
    return blob as Blob;
  } finally {
    db.close();
  }
}

export async function updateRecordingMeta(meta: RecordingMeta, factory?: IDBFactory): Promise<void> {
  const parsed = recordingMetaSchema.parse(meta);
  const db = await openDb(factory);
  try {
    const tx = db.transaction(META_STORE, "readwrite");
    const done = txDone(tx);
    const store = tx.objectStore(META_STORE);
    let existing: unknown;
    try {
      existing = await req(store.get(parsed.id));
    } catch (error) {
      try {
        await done;
      } catch {
        // The transaction has already failed; preserve the original request error.
      }
      throw error;
    }
    if (existing === undefined || !recordingMetaSchema.safeParse(existing).success) {
      tx.abort();
      try {
        await done;
      } catch {
        // The abort is expected: do not create or overwrite invalid metadata.
      }
      throw new Error(existing === undefined ? "Recording metadata does not exist" : "Recording metadata is corrupt");
    }
    try {
      store.put(parsed);
      await done;
    } catch (error) {
      // A synchronous write failure must abort the transaction; otherwise a
      // partially queued operation could remain pending or commit unexpectedly.
      try {
        tx.abort();
      } catch {
        // The transaction may already have completed or aborted.
      }
      try {
        await done;
      } catch {
        // Consume the transaction rejection while preserving the write error.
      }
      throw wrapError(error);
    }
  } finally {
    db.close();
  }
}

export async function deleteRecording(id: string, factory?: IDBFactory): Promise<void> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE], "readwrite");
    tx.objectStore(META_STORE).delete(id);
    tx.objectStore(AUDIO_STORE).delete(id);
    await txDone(tx);
  } finally {
    db.close();
  }
}
