import { z } from "zod/v3";
import quranJson from "@/data/quran/quran.json";
import { VERIFIED_ADHKAR } from "@/lib/adhkar";
import { recordingMetaSchema, reviewListSchema, validRange } from "@/lib/memorization";
import { readingSchema } from "@/lib/quran-storage";
import { validateQuran, validPosition } from "@/lib/quran";
import { SETTINGS_STORAGE_KEY, settingsSchema } from "@/lib/settings";
import { khatmaSchema, tasbihSchema } from "@/lib/worship";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";
import { recordingAudioToBlob } from "@/lib/recording-audio";

export const LOCAL_BACKUP_FORMAT = "sakina-local-backup";
export const LOCAL_BACKUP_VERSION = 1;
export const MAX_BACKUP_AUDIO_BYTES = 32 * 1024 * 1024;

const STORAGE_KEYS = [
  "sakina.quran.reading.v1",
  SETTINGS_STORAGE_KEY,
  "sakina.memorization.review.v1",
  "sakina.khatma.v1",
  "sakina.tasbih.v1",
  "sakina.adhkar.progress.v1",
] as const;

const quran = validateQuran(quranJson);
const adhkarIds = new Set(VERIFIED_ADHKAR.map((item) => item.id));

export type LocalBackup = {
  format: typeof LOCAL_BACKUP_FORMAT;
  version: typeof LOCAL_BACKUP_VERSION;
  createdAt: string;
  localData: Record<(typeof STORAGE_KEYS)[number], unknown | null>;
  recordings: Array<{
    meta: z.infer<typeof recordingMetaSchema>;
    audio: { type: string; size: number; base64: string };
  }>;
};

function isValidCalendarDate(value: string): boolean {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function parseStoredValue(storage: Pick<Storage, "getItem">, key: string): unknown | null {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`تعذّرت قراءة بيانات ${key}؛ لم تُنشأ نسخة احتياطية ناقصة.`);
  }
}

function validateLocalData(storage: Pick<Storage, "getItem">): LocalBackup["localData"] {
  const values = Object.fromEntries(STORAGE_KEYS.map((key) => [key, parseStoredValue(storage, key)])) as LocalBackup["localData"];

  if (values["sakina.quran.reading.v1"] !== null) {
    const reading = readingSchema.parse(values["sakina.quran.reading.v1"]);
    if (reading.last && !validPosition(quran, reading.last)) throw new Error("موضع القراءة المحفوظ لا يطابق بيانات المصحف الحالية.");
    if (reading.bookmarks.some((bookmark) => !validPosition(quran, bookmark))) throw new Error("توجد علامة مرجعية خارج نطاق آيات المصحف.");
  }
  if (values[SETTINGS_STORAGE_KEY] !== null) settingsSchema.parse(values[SETTINGS_STORAGE_KEY]);
  if (values["sakina.memorization.review.v1"] !== null) {
    const review = reviewListSchema.parse(values["sakina.memorization.review.v1"]);
    for (const item of review) {
      const surah = quran.surahs[item.surah - 1];
      if (!surah || item.to > surah.count) throw new Error("توجد مراجعة محفوظة خارج نطاق آيات السورة.");
    }
  }
  if (values["sakina.khatma.v1"] !== null) {
    const plan = khatmaSchema.parse(values["sakina.khatma.v1"]);
    if (!isValidCalendarDate(plan.start) || new Set(plan.done).size !== plan.done.length || plan.done.some((day) => day >= plan.days)) {
      throw new Error("بيانات الختمة غير مكتملة أو غير متسقة.");
    }
  }
  if (values["sakina.tasbih.v1"] !== null) tasbihSchema.parse(values["sakina.tasbih.v1"]);
  if (values["sakina.adhkar.progress.v1"] !== null) {
    const progress = values["sakina.adhkar.progress.v1"];
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) throw new Error("بيانات متابعة الأذكار غير صالحة.");
    const record = progress as Record<string, unknown>;
    if (typeof record.date !== "string" || !isValidCalendarDate(record.date) || !record.counts || typeof record.counts !== "object" || Array.isArray(record.counts)) {
      throw new Error("بيانات تاريخ متابعة الأذكار غير صالحة.");
    }
    for (const [key, count] of Object.entries(record.counts as Record<string, unknown>)) {
      const match = /^(morning|evening):(.+)$/.exec(key);
      const dhikr = match ? VERIFIED_ADHKAR.find((item) => item.id === match[2]) : undefined;
      if (!dhikr || !adhkarIds.has(dhikr.id) || !Number.isInteger(count) || (count as number) < 0 || (count as number) > dhikr.repeat) {
        throw new Error("توجد قيمة غير صالحة في متابعة الأذكار.");
      }
    }
  }
  return values;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

function openRecordingDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open("sakina.memorization.v1", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذّر فتح مكتبة التسجيلات."));
  });
}

async function readRecordingRows(factory: IDBFactory): Promise<{ meta: unknown[]; audioKeys: IDBValidKey[]; audio: unknown[] }> {
  const db = await openRecordingDb(factory);
  try {
    const tx = db.transaction(["meta", "audio"], "readonly");
    const completed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    const metaRequest = tx.objectStore("meta").getAll();
    const keysRequest = tx.objectStore("audio").getAllKeys();
    const audioRequest = tx.objectStore("audio").getAll();
    try {
      const [meta, audioKeys, audio] = await Promise.all([
        new Promise<unknown[]>((resolve, reject) => { metaRequest.onsuccess = () => resolve(metaRequest.result); metaRequest.onerror = () => reject(metaRequest.error); }),
        new Promise<IDBValidKey[]>((resolve, reject) => { keysRequest.onsuccess = () => resolve(keysRequest.result); keysRequest.onerror = () => reject(keysRequest.error); }),
        new Promise<unknown[]>((resolve, reject) => { audioRequest.onsuccess = () => resolve(audioRequest.result); audioRequest.onerror = () => reject(audioRequest.error); }),
      ]);
      await completed;
      const metadataById = new Map(meta.flatMap((item) => {
        if (!item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string") return [];
        const row = item as { id: string; mimeType?: unknown };
        return [[row.id, typeof row.mimeType === "string" ? row.mimeType : ""] as const];
      }));
      const normalizedAudio = audio.map((value, index) => {
        const id = audioKeys[index];
        const mimeType = typeof id === "string" ? metadataById.get(id) ?? "" : "";
        return recordingAudioToBlob(value, mimeType) ?? value;
      });
      return { meta, audioKeys, audio: normalizedAudio };
    } catch (error) {
      await completed.catch(() => undefined);
      throw error;
    }
  } finally {
    db.close();
  }
}

/** Builds a complete, allowlisted, device-only backup. No network requests are made. */
async function createLocalBackupUnlocked(
  storage: Pick<Storage, "getItem">,
  factory: IDBFactory,
): Promise<Blob> {
  const localData = validateLocalData(storage);
  const rows = await readRecordingRows(factory);
  const metadata = rows.meta.map((item) => recordingMetaSchema.parse(item));
  for (const meta of metadata) {
    if (!validRange(quran, { surah: meta.surah, from: meta.from, to: meta.to })) {
      throw new Error(`بيانات نطاق التسجيل «${meta.title}» لا تطابق عدد آيات السورة.`);
    }
  }
  const metadataById = new Map(metadata.map((item) => [item.id, item]));
  const audioById = new Map(rows.audioKeys.map((key, index) => [String(key), rows.audio[index]]));
  if (metadataById.size !== metadata.length || audioById.size !== rows.audioKeys.length) throw new Error("توجد معرفات تسجيل مكررة؛ أُوقفت النسخة الاحتياطية لحماية بياناتك.");
  if (metadataById.size !== audioById.size || [...metadataById.keys()].some((id) => !audioById.has(id))) {
    throw new Error("بعض التسجيلات تفتقد ملفها الصوتي أو بياناتها؛ لم تُنشأ نسخة ناقصة.");
  }

  let totalAudioBytes = 0;
  const recordings: LocalBackup["recordings"] = [];
  const exportedAudioBytes = new Map<string, Uint8Array>();
  for (const meta of metadata) {
    const value = audioById.get(meta.id) as { size?: unknown; type?: unknown; arrayBuffer?: () => Promise<ArrayBuffer> } | undefined;
    if (!value || typeof value.arrayBuffer !== "function" || typeof value.size !== "number" || value.size <= 0 || !Number.isFinite(value.size) || typeof value.type !== "string") {
      throw new Error(`التسجيل «${meta.title}» يحتوي على ملف صوتي غير صالح.`);
    }
    totalAudioBytes += value.size;
    if (totalAudioBytes > MAX_BACKUP_AUDIO_BYTES) {
      throw new Error("حجم التسجيلات يتجاوز الحد الآمن للنسخة الواحدة (٣٢ ميجابايت). احذف بعض التسجيلات أو صدّرها منفردة أولاً.");
    }
    if (meta.mimeType && value.type && meta.mimeType.split(";")[0] !== value.type.split(";")[0]) {
      throw new Error(`نوع الملف الصوتي للتسجيل «${meta.title}» لا يطابق بياناته.`);
    }
    const bytes = new Uint8Array(await value.arrayBuffer());
    if (bytes.byteLength !== value.size) throw new Error(`تعذّرت قراءة كامل الملف الصوتي للتسجيل «${meta.title}».`);
    exportedAudioBytes.set(meta.id, bytes);
    recordings.push({ meta, audio: { type: value.type, size: value.size, base64: bytesToBase64(bytes) } });
  }

  // Reject a mixed-time backup if any allowlisted data or recording changed
  // while the export was reading and encoding the local stores.
  const finalLocalData = validateLocalData(storage);
  if (JSON.stringify(finalLocalData) !== JSON.stringify(localData)) {
    throw new Error("تغيّرت بيانات سكينة أثناء إنشاء النسخة؛ أعد المحاولة بعد توقف التعديلات.");
  }
  const finalRows = await readRecordingRows(factory);
  const finalMetadata = finalRows.meta.map((item) => recordingMetaSchema.parse(item));
  const finalMetadataById = new Map(finalMetadata.map((item) => [item.id, item]));
  const finalAudioById = new Map(finalRows.audioKeys.map((key, index) => [String(key), finalRows.audio[index]]));
  if (finalMetadataById.size !== metadataById.size ||
      metadata.some((item) => JSON.stringify(finalMetadataById.get(item.id)) !== JSON.stringify(item)) ||
      finalAudioById.size !== audioById.size ||
      [...audioById.keys()].some((id) => !finalAudioById.has(id))) {
    throw new Error("تغيّرت مكتبة التسجيلات أثناء إنشاء النسخة؛ أعد المحاولة بعد توقف التعديلات.");
  }
  for (const [id, originalBytes] of exportedAudioBytes) {
    const finalAudio = finalAudioById.get(id);
    if (!(finalAudio instanceof Blob) || finalAudio.size !== originalBytes.byteLength ||
        finalAudio.type !== recordings.find((item) => item.meta.id === id)?.audio.type) {
      throw new Error("تغيّر أحد الملفات الصوتية أثناء إنشاء النسخة؛ أعد المحاولة.");
    }
    const finalBytes = new Uint8Array(await finalAudio.arrayBuffer());
    if (finalBytes.length !== originalBytes.length ||
        finalBytes.some((byte, index) => byte !== originalBytes[index])) {
      throw new Error("تغيّر أحد الملفات الصوتية أثناء إنشاء النسخة؛ أعد المحاولة.");
    }
  }

  const backup: LocalBackup = {
    format: LOCAL_BACKUP_FORMAT,
    version: LOCAL_BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    localData,
    recordings,
  };
  return new Blob([JSON.stringify(backup)], { type: "application/json;charset=utf-8" });
}

/** Builds a consistent device-only snapshot while excluding all coordinated writers and restore. */
export async function createLocalBackup(
  storage: Pick<Storage, "getItem"> = window.localStorage,
  factory: IDBFactory = indexedDB,
): Promise<Blob> {
  return withLocalDataWriteLock(() => createLocalBackupUnlocked(storage, factory));
}

/** Starts a browser download after the user explicitly requests an export. */
export async function downloadLocalBackup(): Promise<void> {
  const blob = await createLocalBackup();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `sakina-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}


export type LocalBackupPreview = {
  createdAt: string;
  bookmarks: number;
  reviewItems: number;
  completedKhatmaDays: number;
  tasbihCounters: number;
  adhkarCounters: number;
  recordings: number;
  totalAudioBytes: number;
  existingRecordingConflicts: number;
};

/**
 * Reads and validates an imported backup without writing to localStorage or IndexedDB.
 * The returned value is a preview only; it is not a restore operation.
 */
export async function previewLocalBackupFile(
  file: Pick<File, "size" | "text">,
  factory: IDBFactory = indexedDB,
): Promise<LocalBackupPreview> {
  const maxFileBytes = Math.ceil(MAX_BACKUP_AUDIO_BYTES * 1.5) + 2 * 1024 * 1024;
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > maxFileBytes) {
    throw new Error("حجم ملف النسخة غير مقبول أو يتجاوز الحد الآمن.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text()) as unknown;
  } catch {
    throw new Error("الملف ليس JSON صالحًا أو تعذّرت قراءته.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("بنية ملف النسخة الاحتياطية غير صالحة.");
  }
  const candidate = parsed as Record<string, unknown>;
  if (candidate.format !== LOCAL_BACKUP_FORMAT) throw new Error("هذا الملف ليس نسخة احتياطية معتمدة من سكينة.");
  if (candidate.version !== LOCAL_BACKUP_VERSION) throw new Error("إصدار النسخة الاحتياطية غير مدعوم.");
  if (typeof candidate.createdAt !== "string" || !Number.isFinite(Date.parse(candidate.createdAt))) {
    throw new Error("تاريخ إنشاء النسخة الاحتياطية غير صالح.");
  }
  if (!candidate.localData || typeof candidate.localData !== "object" || Array.isArray(candidate.localData)) {
    throw new Error("قسم البيانات المحلية في النسخة غير صالح.");
  }
  const rawLocalData = candidate.localData as Record<string, unknown>;
  if (Object.keys(rawLocalData).some((key) => !STORAGE_KEYS.includes(key as (typeof STORAGE_KEYS)[number])) ||
      STORAGE_KEYS.some((key) => !Object.prototype.hasOwnProperty.call(rawLocalData, key))) {
    throw new Error("مفاتيح البيانات داخل النسخة لا تطابق إصدار التطبيق.");
  }

  const localDataStorage = {
    getItem(key: string) {
      const value = rawLocalData[key];
      return value === null ? null : JSON.stringify(value);
    },
  };
  const localData = validateLocalData(localDataStorage);
  if (!Array.isArray(candidate.recordings)) throw new Error("قائمة التسجيلات داخل النسخة غير صالحة.");

  const ids = new Set<string>();
  let totalAudioBytes = 0;
  for (const row of candidate.recordings) {
    if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("توجد بيانات تسجيل غير صالحة.");
    const item = row as Record<string, unknown>;
    const meta = recordingMetaSchema.parse(item.meta);
    if (!validRange(quran, { surah: meta.surah, from: meta.from, to: meta.to })) {
      throw new Error("يوجد تسجيل بنطاق آيات لا يطابق بيانات المصحف الحالية.");
    }
    if (ids.has(meta.id)) throw new Error("توجد معرفات تسجيل مكررة داخل النسخة.");
    ids.add(meta.id);

    if (!item.audio || typeof item.audio !== "object" || Array.isArray(item.audio)) {
      throw new Error("ملف صوتي مفقود من أحد التسجيلات.");
    }
    const audio = item.audio as Record<string, unknown>;
    if (typeof audio.type !== "string" || !audio.type.startsWith("audio/") ||
        typeof audio.size !== "number" || !Number.isSafeInteger(audio.size) || audio.size <= 0 ||
        typeof audio.base64 !== "string" || audio.base64.length === 0) {
      throw new Error("بيانات الملف الصوتي داخل النسخة غير صالحة.");
    }
    totalAudioBytes += audio.size;
    if (totalAudioBytes > MAX_BACKUP_AUDIO_BYTES) throw new Error("إجمالي التسجيلات الصوتية يتجاوز ٣٢ ميجابايت.");
    if (meta.mimeType && meta.mimeType.split(";")[0] !== audio.type.split(";")[0]) {
      throw new Error("نوع الملف الصوتي لا يطابق بيانات التسجيل.");
    }
    let decoded: string;
    try {
      decoded = atob(audio.base64);
    } catch {
      throw new Error("تعذّر فك ترميز أحد الملفات الصوتية.");
    }
    if (btoa(decoded) !== audio.base64 || decoded.length !== audio.size) {
      throw new Error("حجم أو ترميز أحد الملفات الصوتية غير متطابق.");
    }
  }

  const reading = localData["sakina.quran.reading.v1"] === null
    ? null
    : readingSchema.parse(localData["sakina.quran.reading.v1"]);
  const review = localData["sakina.memorization.review.v1"] === null
    ? []
    : reviewListSchema.parse(localData["sakina.memorization.review.v1"]);
  const khatma = localData["sakina.khatma.v1"] === null
    ? null
    : khatmaSchema.parse(localData["sakina.khatma.v1"]);
  const tasbih = localData["sakina.tasbih.v1"] === null
    ? {}
    : tasbihSchema.parse(localData["sakina.tasbih.v1"]);
  const adhkar = localData["sakina.adhkar.progress.v1"] as { counts?: Record<string, number> } | null;
  // A preview must not describe a restore as safe when the destination
  // already contains broken recording pairs. The actual restore will recheck
  // this under the cross-tab lock; this read-only check catches known damage
  // early without changing either store.
  const existingRows = await readRecordingRows(factory);
  const existingMetadata = existingRows.meta.map((item) => recordingMetaSchema.parse(item));
  const existingMetadataIds = existingMetadata.map((meta) => meta.id);
  const existingAudioIds = existingRows.audioKeys.map((key) => {
    if (typeof key !== "string" || !key.trim()) {
      throw new Error("تحتوي مكتبة التسجيلات الحالية على مفتاح ملف صوتي غير صالح؛ أُوقفت المعاينة لحماية بياناتك.");
    }
    return key;
  });
  const existingAudioById = new Map(existingAudioIds.map((id, index) => [id, existingRows.audio[index]]));
  if (new Set(existingMetadataIds).size !== existingMetadataIds.length ||
      new Set(existingAudioIds).size !== existingAudioIds.length ||
      existingMetadataIds.length !== existingAudioIds.length ||
      existingMetadataIds.some((id) => !existingAudioById.has(id))) {
    throw new Error("مكتبة التسجيلات الحالية غير مكتملة أو تحتوي ملفات يتيمة؛ أصلحها قبل استعادة نسخة احتياطية.");
  }
  for (const meta of existingMetadata) {
    if (!validRange(quran, { surah: meta.surah, from: meta.from, to: meta.to })) {
      throw new Error("تحتوي مكتبة التسجيلات الحالية على نطاق آيات غير صالح؛ أُوقفت المعاينة.");
    }
    const storedAudio = existingAudioById.get(meta.id);
    const audio = recordingAudioToBlob(storedAudio, meta.mimeType);
    if (!audio || !Number.isSafeInteger(audio.size) || audio.size <= 0 ||
        typeof audio.type !== "string" || !audio.type.startsWith("audio/") ||
        (meta.mimeType && audio.type && meta.mimeType.split(";")[0] !== audio.type.split(";")[0])) {
      throw new Error("تحتوي مكتبة التسجيلات الحالية على ملف صوتي تالف أو غير مطابق؛ أُوقفت المعاينة.");
    }
  }
  const existingIds = new Set(existingMetadataIds);
  const existingRecordingConflicts = [...ids].filter((id) => existingIds.has(id)).length;

  return {
    createdAt: candidate.createdAt,
    bookmarks: reading?.bookmarks.length ?? 0,
    reviewItems: review.length,
    completedKhatmaDays: khatma?.done.length ?? 0,
    tasbihCounters: Object.keys(tasbih).length,
    adhkarCounters: Object.keys(adhkar?.counts ?? {}).length,
    recordings: ids.size,
    totalAudioBytes,
    existingRecordingConflicts,
  };
}
