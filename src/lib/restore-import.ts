import { previewLocalBackupFile, type LocalBackupPreview } from "@/lib/backup";
import { recordingMetaSchema } from "@/lib/memorization";
import { runWithLocalRestoreJournal } from "@/lib/restore-journal";
import { blobToStoredRecordingAudio, recordingAudioToBlob } from "@/lib/recording-audio";

const RECORDINGS_DB = "sakina.memorization.v1";
const STORAGE_KEYS = [
  "sakina.quran.reading.v1",
  "sakina.settings.v1",
  "sakina.memorization.review.v1",
  "sakina.khatma.v1",
  "sakina.tasbih.v1",
  "sakina.adhkar.progress.v1",
] as const;

export type RecordingConflictPolicy = "replace-recordings" | "preserve-existing-recordings";

export type LocalRestoreResult = {
  preview: LocalBackupPreview;
  importedRecordings: number;
  skippedConflicts: number;
};

/** Read-only IndexedDB snapshot used only while the restore lock is held. */
async function readRecordingStores(factory: IDBFactory): Promise<{
  metadata: unknown[];
  keys: IDBValidKey[];
  audio: unknown[];
}> {
  const db = await openRecordings(factory);
  try {
    const tx = db.transaction(["meta", "audio"], "readonly");
    const done = transactionDone(tx);
    const [metadata, keys, audio] = await Promise.all([
      requestValue<unknown[]>(tx.objectStore("meta").getAll()),
      requestValue<IDBValidKey[]>(tx.objectStore("audio").getAllKeys()),
      requestValue<unknown[]>(tx.objectStore("audio").getAll()),
    ]);
    await done;
    return { metadata, keys, audio };
  } finally {
    db.close();
  }
}

function openRecordings(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(RECORDINGS_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذّر فتح مكتبة التسجيلات."));
    request.onblocked = () => reject(new Error("هناك نافذة أخرى تستخدم مكتبة التسجيلات؛ أغلق نوافذ سكينة الأخرى ثم أعد المحاولة."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("فشلت معاملة مكتبة التسجيلات."));
    tx.onabort = () => reject(tx.error ?? new Error("أُلغيت معاملة مكتبة التسجيلات."));
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذّرت قراءة مكتبة التسجيلات."));
  });
}

function decodeAudio(base64: string, type: string, expectedSize: number): Blob {
  const binary = atob(base64);
  if (btoa(binary) !== base64 || binary.length !== expectedSize) {
    throw new Error("تعذّر التحقق من أحد الملفات الصوتية أثناء الاستعادة.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes.buffer], { type });
}

async function writeRecordingStores(
  factory: IDBFactory,
  metadata: unknown[],
  audioById: Map<string, Blob>,
): Promise<void> {
  const storedAudio = new Map<string, ArrayBuffer>();
  for (const [id, blob] of audioById) storedAudio.set(id, await blobToStoredRecordingAudio(blob));
  const db = await openRecordings(factory);
  try {
    const tx = db.transaction(["meta", "audio"], "readwrite");
    const done = transactionDone(tx);
    const metaStore = tx.objectStore("meta");
    const audioStore = tx.objectStore("audio");
    metaStore.clear();
    audioStore.clear();
    try {
      for (const item of metadata) metaStore.put(item);
      for (const [id, bytes] of storedAudio) audioStore.put(bytes, id);
    } catch (error) {
      tx.abort();
      throw error;
    }
    await done;
  } finally {
    db.close();
  }
}

async function verifyRestoredData(
  storage: Storage,
  factory: IDBFactory,
  localData: Record<string, unknown>,
  expectedMetadata: unknown[],
  expectedAudio: Map<string, Blob>,
): Promise<void> {
  for (const key of STORAGE_KEYS) {
    const expected = localData[key] === null ? null : JSON.stringify(localData[key]);
    if (storage.getItem(key) !== expected) {
      throw new Error("لم تتطابق بيانات سكينة بعد الاستعادة؛ يجري التراجع إلى بياناتك السابقة.");
    }
  }

  const actual = await readRecordingStores(factory);
  const actualMetadata = actual.metadata.map((item) => recordingMetaSchema.parse(item));
  const expectedCanonical = expectedMetadata
    .map((item) => recordingMetaSchema.parse(item))
    .sort((left, right) => left.id.localeCompare(right.id));
  const actualCanonical = actualMetadata.sort((left, right) => left.id.localeCompare(right.id));
  const actualAudio = new Map(actual.keys.map((key, index) => [String(key), actual.audio[index]]));
  const actualMetaById = new Map(actualCanonical.map((item) => [item.id, item]));
  if (JSON.stringify(expectedCanonical) !== JSON.stringify(actualCanonical) ||
      actualAudio.size !== expectedAudio.size ||
      [...expectedAudio.keys()].some((id) => !actualAudio.has(id))) {
    throw new Error("لم تتطابق بيانات التسجيلات بعد الاستعادة؛ يجري التراجع إلى بياناتك السابقة.");
  }

  for (const [id, expected] of expectedAudio) {
    const actualBlob = recordingAudioToBlob(actualAudio.get(id), actualMetaById.get(id)?.mimeType ?? "");
    if (!actualBlob || actualBlob.size !== expected.size || actualBlob.type !== expected.type) {
      throw new Error("لم تتطابق بيانات أحد الملفات الصوتية بعد الاستعادة؛ يجري التراجع إلى بياناتك السابقة.");
    }
    const [expectedBytes, actualBytes] = await Promise.all([expected.arrayBuffer(), actualBlob.arrayBuffer()]);
    const left = new Uint8Array(expectedBytes);
    const right = new Uint8Array(actualBytes);
    if (left.length !== right.length || left.some((byte, index) => byte !== right[index])) {
      throw new Error("لم يتطابق محتوى أحد الملفات الصوتية بعد الاستعادة؛ يجري التراجع إلى بياناتك السابقة.");
    }
  }
}

/**
 * Restores a validated local backup under one browser-wide lock and a durable
 * rollback journal. The caller must choose a recording conflict policy
 * explicitly; there is intentionally no default and no UI is wired to this yet.
 */
export async function restoreLocalBackupFile(
  file: Pick<File, "size" | "text">,
  policy: RecordingConflictPolicy,
  storage: Storage = window.localStorage,
  factory: IDBFactory = indexedDB,
): Promise<LocalRestoreResult> {
  if (policy !== "replace-recordings" && policy !== "preserve-existing-recordings") {
    throw new Error("يجب اختيار سياسة واضحة للتسجيلات المتعارضة قبل الاستعادة.");
  }

  return runWithLocalRestoreJournal(async () => {
    const sourceText = await file.text();
    const stableFile = { size: file.size, text: async () => sourceText };
    const preview = await previewLocalBackupFile(stableFile, factory);
    let parsed: unknown;
    try {
      parsed = JSON.parse(sourceText) as unknown;
    } catch {
      throw new Error("تعذّرت إعادة قراءة ملف النسخة الاحتياطية.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("بنية ملف النسخة الاحتياطية غير صالحة.");
    }

    const candidate = parsed as {
      localData: Record<string, unknown>;
      recordings: Array<{
        meta: unknown;
        audio: { type: string; size: number; base64: string };
      }>;
    };
    const incomingMetadata: unknown[] = [];
    const incomingAudio = new Map<string, Blob>();
    for (const row of candidate.recordings) {
      const meta = recordingMetaSchema.parse({
        ...(row.meta as Record<string, unknown>),
        mimeType: (row.meta as Record<string, unknown>).mimeType || row.audio.type,
      });
      incomingMetadata.push(meta);
      incomingAudio.set(meta.id, decodeAudio(row.audio.base64, row.audio.type, row.audio.size));
    }

    let finalMetadata = incomingMetadata;
    let finalAudio = incomingAudio;
    let skippedConflicts = 0;
    if (policy === "preserve-existing-recordings") {
      const existing = await readRecordingStores(factory);
      const existingMetadata = existing.metadata.map((item) => recordingMetaSchema.parse(item));
      const existingAudio = new Map(existing.keys.map((key, index) => [String(key), existing.audio[index]]));
      const existingMetaById = new Map(existingMetadata.map((meta) => [meta.id, meta]));
      const mergedMetadata = [...existingMetadata];
      const mergedAudio = new Map<string, Blob>();
      for (const [id, value] of existingAudio) {
        const blob = recordingAudioToBlob(value, existingMetaById.get(id)?.mimeType ?? "");
        if (!blob) throw new Error("توجد ملفات صوتية غير صالحة في المكتبة الحالية؛ أُوقفت الاستعادة.");
        mergedAudio.set(id, blob);
      }
      const existingIds = new Set(existingMetadata.map((meta) => meta.id));
      for (const meta of incomingMetadata) {
        if (existingIds.has(recordingMetaSchema.parse(meta).id)) {
          skippedConflicts += 1;
          continue;
        }
        mergedMetadata.push(meta);
      }
      for (const [id, blob] of incomingAudio) {
        if (!existingIds.has(id)) mergedAudio.set(id, blob);
      }
      finalMetadata = mergedMetadata;
      finalAudio = mergedAudio;
    }

    for (const key of STORAGE_KEYS) {
      const value = candidate.localData[key];
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify(value));
    }
    await writeRecordingStores(factory, finalMetadata, finalAudio);
    await verifyRestoredData(storage, factory, candidate.localData, finalMetadata, finalAudio);

    return {
      preview,
      importedRecordings: incomingMetadata.length - skippedConflicts,
      skippedConflicts,
    };
  }, storage, factory);
}
