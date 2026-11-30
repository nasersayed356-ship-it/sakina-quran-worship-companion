import { z } from "zod";
import { recordingMetaSchema, type RecordingMeta } from "./memorization";

/**
 * Binary audio lives in IndexedDB (not localStorage): recordings stay on this
 * device and are never uploaded. Version 2 adds crash-recoverable draft chunks.
 */
const DB_NAME = "sakina.memorization.v1";
const DB_VERSION = 2;
const META_STORE = "meta";
const AUDIO_STORE = "audio";
const DRAFT_STORE = "drafts";
const DRAFT_CHUNK_STORE = "draftChunks";

export type RecordingDraft = {
  id: string;
  surah: number;
  surahName: string;
  from: number;
  to: number;
  startedAt: string;
  mimeType: string;
};

const draftSchema = recordingMetaSchema.pick({
  id: true,
  surah: true,
  surahName: true,
  from: true,
  to: true,
}).extend({
  startedAt: z.string().datetime(),
  mimeType: z.string().max(200),
});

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
  if (err instanceof DOMException && (err.name === "QuotaExceededError" || err.code === 22)) return new QuotaExceeded();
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
    const request = factory.open(DB_NAME, DB_VERSION);
    let settled = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(AUDIO_STORE)) db.createObjectStore(AUDIO_STORE);
      if (!db.objectStoreNames.contains(DRAFT_STORE)) db.createObjectStore(DRAFT_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(DRAFT_CHUNK_STORE)) db.createObjectStore(DRAFT_CHUNK_STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      if (settled) {
        db.close();
        return;
      }
      // Close this connection when another tab requests a schema upgrade.
      db.onversionchange = () => db.close();
      settled = true;
      resolve(db);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(wrapError(request.error));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("تعذّر فتح قاعدة التسجيلات؛ أغلق نسخ سكينة الأخرى ثم أعد المحاولة"));
    };
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(wrapError(tx.error));
    tx.onabort = () => reject(wrapError(tx.error));
  });
}

export async function listRecordings(factory?: IDBFactory): Promise<RecordingMeta[]> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction(META_STORE, "readonly");
    const raw = await req(tx.objectStore(META_STORE).getAll());
    const metas: RecordingMeta[] = [];
    for (const item of raw) {
      const parsed = recordingMetaSchema.safeParse(item);
      if (parsed.success) metas.push(parsed.data);
    }
    return metas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } finally {
    db.close();
  }
}

export async function saveRecording(meta: RecordingMeta, audio: Blob, factory?: IDBFactory): Promise<void> {
  const parsed = recordingMetaSchema.parse(meta);
  if (!audio || typeof audio.size !== "number" || audio.size <= 0 || typeof audio.type !== "string") {
    throw new Error("لا يمكن حفظ تسجيل صوتي فارغ أو غير صالح");
  }
  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE], "readwrite");
    tx.objectStore(META_STORE).put(parsed);
    tx.objectStore(AUDIO_STORE).put(audio, parsed.id);
    await txDone(tx);
  } finally {
    db.close();
  }
}

/** Create a draft before MediaRecorder starts, so a page crash is recoverable. */
export async function createRecordingDraft(draft: RecordingDraft, factory?: IDBFactory): Promise<void> {
  const parsed = draftSchema.parse(draft);
  const db = await openDb(factory);
  try {
    const tx = db.transaction(DRAFT_STORE, "readwrite");
    tx.objectStore(DRAFT_STORE).put(parsed);
    await txDone(tx);
  } finally {
    db.close();
  }
}

/** Persist each non-empty MediaRecorder timeslice under a stable sequence number. */
export async function appendRecordingDraftChunk(
  id: string,
  sequence: number,
  chunk: Blob,
  factory?: IDBFactory,
): Promise<void> {
  if (!id || !Number.isSafeInteger(sequence) || sequence < 0 || !(chunk instanceof Blob) || chunk.size <= 0) {
    throw new Error("جزء التسجيل المرحلي غير صالح");
  }
  const db = await openDb(factory);
  try {
    const tx = db.transaction([DRAFT_STORE, DRAFT_CHUNK_STORE], "readwrite");
    const draftRequest = tx.objectStore(DRAFT_STORE).get(id);
    draftRequest.onsuccess = () => {
      if (!draftSchema.safeParse(draftRequest.result).success) {
        tx.abort();
        return;
      }
      tx.objectStore(DRAFT_CHUNK_STORE).put(chunk, [id, sequence]);
    };
    await txDone(tx);
  } finally {
    db.close();
  }
}

/** Return only validated draft descriptors; corrupt entries are not offered for recovery. */
export async function listRecordingDrafts(factory?: IDBFactory): Promise<RecordingDraft[]> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction(DRAFT_STORE, "readonly");
    const raw = await req(tx.objectStore(DRAFT_STORE).getAll());
    return raw.flatMap((item) => {
      const parsed = draftSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  } finally {
    db.close();
  }
}

/** Rebuild the draft audio in sequence order without promoting it to the library. */
export async function getRecordingDraftAudio(id: string, factory?: IDBFactory): Promise<Blob | null> {
  if (!id) return null;
  const db = await openDb(factory);
  try {
    const tx = db.transaction([DRAFT_STORE, DRAFT_CHUNK_STORE], "readonly");
    const draftPromise = req(tx.objectStore(DRAFT_STORE).get(id));
    const range = IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
    const chunkStore = tx.objectStore(DRAFT_CHUNK_STORE);
    const keysPromise = req(chunkStore.getAllKeys(range));
    const chunksPromise = req(chunkStore.getAll(range));
    const [rawDraft, keys, chunks] = await Promise.all([draftPromise, keysPromise, chunksPromise]);
    const draft = draftSchema.safeParse(rawDraft);
    if (!draft.success || !chunks.length || chunks.some((chunk) => !(chunk instanceof Blob) || chunk.size <= 0)) return null;
    const contiguous = keys.every((key, index) =>
      Array.isArray(key) && key[0] === id && key[1] === index,
    );
    if (!contiguous || keys.length !== chunks.length) return null;
    return new Blob(chunks as Blob[], { type: draft.data.mimeType || (chunks[0] as Blob).type || "application/octet-stream" });
  } finally {
    db.close();
  }
}

/** Discard a draft and all its chunks atomically. */
export async function discardRecordingDraft(id: string, factory?: IDBFactory): Promise<void> {
  if (!id) return;
  const db = await openDb(factory);
  try {
    const tx = db.transaction([DRAFT_STORE, DRAFT_CHUNK_STORE], "readwrite");
    tx.objectStore(DRAFT_STORE).delete(id);
    const chunks = tx.objectStore(DRAFT_CHUNK_STORE);
    const range = IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
    const cursor = chunks.openKeyCursor(range);
    cursor.onsuccess = () => {
      const key = cursor.result;
      if (key) {
        chunks.delete(key.primaryKey);
        key.continue();
      }
    };
    await txDone(tx);
  } finally {
    db.close();
  }
}

/** Promote a verified non-empty draft to a completed recording in one transaction. */
export async function completeRecordingDraft(
  meta: RecordingMeta,
  audio: Blob,
  factory?: IDBFactory,
): Promise<void> {
  const parsed = recordingMetaSchema.parse(meta);
  if (!(audio instanceof Blob) || audio.size <= 0) throw new Error("لا يمكن اعتماد تسجيل مرحلي فارغ");
  const db = await openDb(factory);
  try {
    const tx = db.transaction([META_STORE, AUDIO_STORE, DRAFT_STORE, DRAFT_CHUNK_STORE], "readwrite");
    const draftRequest = tx.objectStore(DRAFT_STORE).get(parsed.id);
    draftRequest.onsuccess = () => {
      if (!draftSchema.safeParse(draftRequest.result).success) {
        tx.abort();
        return;
      }
      tx.objectStore(META_STORE).put(parsed);
      tx.objectStore(AUDIO_STORE).put(audio, parsed.id);
      tx.objectStore(DRAFT_STORE).delete(parsed.id);
      const chunks = tx.objectStore(DRAFT_CHUNK_STORE);
      const range = IDBKeyRange.bound([parsed.id, 0], [parsed.id, Number.MAX_SAFE_INTEGER]);
      const cursor = chunks.openKeyCursor(range);
      cursor.onsuccess = () => {
        const key = cursor.result;
        if (key) {
          chunks.delete(key.primaryKey);
          key.continue();
        }
      };
    };
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function getRecordingAudio(id: string, factory?: IDBFactory): Promise<Blob | null> {
  const db = await openDb(factory);
  try {
    const tx = db.transaction(AUDIO_STORE, "readonly");
    const blob: unknown = await req(tx.objectStore(AUDIO_STORE).get(id));
    // Loose check: some environments clone Blob into a plain blob-like object.
    return blob && typeof blob === "object" && "size" in blob && "type" in blob ? (blob as Blob) : null;
  } finally {
    db.close();
  }
}

export async function updateRecordingMeta(meta: RecordingMeta, factory?: IDBFactory): Promise<void> {
  const parsed = recordingMetaSchema.parse(meta);
  const db = await openDb(factory);
  try {
    const tx = db.transaction(META_STORE, "readwrite");
    tx.objectStore(META_STORE).put(parsed);
    await txDone(tx);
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
