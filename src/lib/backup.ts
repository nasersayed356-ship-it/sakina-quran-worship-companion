import { z } from "zod/v3";
import quranJson from "@/data/quran/quran.json";
import { VERIFIED_ADHKAR } from "@/lib/adhkar";
import { recordingMetaSchema, reviewListSchema } from "@/lib/memorization";
import { readingSchema } from "@/lib/quran-storage";
import { validateQuran, validPosition, validRange } from "@/lib/quran";
import { SETTINGS_STORAGE_KEY, settingsSchema } from "@/lib/settings";
import { khatmaSchema, tasbihSchema } from "@/lib/worship";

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
    if (Number.isNaN(Date.parse(`${plan.start}T00:00:00`)) || new Set(plan.done).size !== plan.done.length || plan.done.some((day) => day >= plan.days)) {
      throw new Error("بيانات الختمة غير مكتملة أو غير متسقة.");
    }
  }
  if (values["sakina.tasbih.v1"] !== null) tasbihSchema.parse(values["sakina.tasbih.v1"]);
  if (values["sakina.adhkar.progress.v1"] !== null) {
    const progress = values["sakina.adhkar.progress.v1"];
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) throw new Error("بيانات متابعة الأذكار غير صالحة.");
    const record = progress as Record<string, unknown>;
    if (typeof record.date !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(record.date) || !record.counts || typeof record.counts !== "object" || Array.isArray(record.counts)) {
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
      return { meta, audioKeys, audio };
    } catch (error) {
      await completed.catch(() => undefined);
      throw error;
    }
  } finally {
    db.close();
  }
}

/** Builds a complete, allowlisted, device-only backup. No network requests are made. */
export async function createLocalBackup(
  storage: Pick<Storage, "getItem"> = window.localStorage,
  factory: IDBFactory = indexedDB,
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
    recordings.push({ meta, audio: { type: value.type, size: value.size, base64: bytesToBase64(bytes) } });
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
