import { z } from "zod";
import { QURAN_VERSE_COUNTS, validPositionByCounts } from "@/lib/quran";
import { settingsSchema } from "@/lib/settings";
import { WAKING_ADHKAR_STORAGE_KEY, wakingAdhkarProgressSchema } from "@/lib/waking-adhkar";
import { QURAN_NOTES_STORAGE_KEY, readQuranNotes } from "@/lib/quran-study";
import { DAILY_ADHKAR_STORAGE_KEY, dailyAdhkarProgressSchema } from "@/lib/adhkar";
import { readReading, READING_STORAGE_KEY } from "@/lib/quran-storage";
import { readReviewList, recordingMetaSchema, REVIEW_STORAGE_KEY } from "@/lib/memorization";
import { loadKhatmaWithStatus, loadTasbihWithStatus, KHATMA_KEY, TASBIH_KEY } from "@/lib/worship";
import {
  exportRecordingsForBackup,
  importRecordingsWithoutOverwrite,
  type RecordingBackupItem,
  exportRecordingDraftsForBackup,
  importRecordingDraftsWithoutOverwrite,
  listRecordingDrafts,
  deleteRecordingDraft,
  recordingsSupported,
} from "@/lib/recordings-db";

export const BACKUP_FORMAT = "sakina-local-backup";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_PLAINTEXT_BYTES = 36 * 1024 * 1024;

const BACKUP_KEYS = [
  "sakina.settings.v1",
  READING_STORAGE_KEY,
  KHATMA_KEY,
  TASBIH_KEY,
  REVIEW_STORAGE_KEY,
  WAKING_ADHKAR_STORAGE_KEY,
  QURAN_NOTES_STORAGE_KEY,
  DAILY_ADHKAR_STORAGE_KEY,
] as const;

const localDataSchema = z.object({
  "sakina.settings.v1": z.string().optional(),
  [READING_STORAGE_KEY]: z.string().optional(),
  [KHATMA_KEY]: z.string().optional(),
  [TASBIH_KEY]: z.string().optional(),
  [REVIEW_STORAGE_KEY]: z.string().optional(),
  [WAKING_ADHKAR_STORAGE_KEY]: z.string().optional(),
  [QURAN_NOTES_STORAGE_KEY]: z.string().optional(),
  [DAILY_ADHKAR_STORAGE_KEY]: z.string().optional(),
}).strict();

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  createdAt: z.string().datetime(),
  localData: localDataSchema,
  recordingDrafts: z.array(z.object({
    meta: z.object({ ...recordingMetaSchema.shape, chunkCount: z.number().int().min(0).max(100_000), updatedAt: z.string().datetime() }),
    chunksBase64: z.array(z.string().min(1).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/)).max(100_000),
  })).default([]).superRefine((items, context) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.meta.id)) context.addIssue({ code: z.ZodIssueCode.custom, message: "Backup contains duplicate recording draft IDs", path: [index, "meta", "id"] });
      seen.add(item.meta.id);
      if (item.chunksBase64.length !== item.meta.chunkCount) context.addIssue({ code: z.ZodIssueCode.custom, message: "Recording draft chunk count does not match metadata", path: [index, "chunksBase64"] });
      if (!validBackupVerseRange(item.meta.surah, item.meta.from, item.meta.to)) context.addIssue({ code: z.ZodIssueCode.custom, message: "Recording draft range is outside the verified surah verse count", path: [index, "meta"] });
    });
  }),
  recordings: z.array(z.object({
    meta: recordingMetaSchema,
    audioBase64: z.string().min(1).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
  })).superRefine((items, context) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.meta.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Backup contains duplicate recording IDs",
          path: [index, "meta", "id"],
        });
      }
      seen.add(item.meta.id);
      if (!validBackupVerseRange(item.meta.surah, item.meta.from, item.meta.to)) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "Recording range is outside the verified surah verse count", path: [index, "meta"] });
      }
    });
  }),
}).strict();

export type SakinaBackup = z.infer<typeof backupSchema>;
export type BackupRestoreResult = {
  restoredKeys: string[];
  skippedKeys: string[];
  importedRecordings: number;
  skippedRecordings: number;
  incompleteSkipped: number;
  importedRecordingDrafts: number;
  skippedRecordingDrafts: number;
};

function validBackupVerseRange(surah: number, from: number, to: number): boolean {
  const count = QURAN_VERSE_COUNTS[surah - 1];
  return count !== undefined && Number.isInteger(from) && Number.isInteger(to) && from >= 1 && to >= from && to <= count;
}

function parseStoredValue(key: typeof BACKUP_KEYS[number], raw: string): boolean {
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return false; }
  const storage = { getItem: (requested: string) => requested === key ? raw : null };
  switch (key) {
    case "sakina.settings.v1":
      return settingsSchema.safeParse(value).success;
    case READING_STORAGE_KEY: {
      const reading = readReading(storage);
      if (reading.status !== "ok") return false;
      const positions = [
        ...(reading.state.last ? [reading.state.last] : []),
        ...reading.state.bookmarks,
      ];
      return positions.every(validPositionByCounts);
    }
    case KHATMA_KEY:
      return loadKhatmaWithStatus(storage).status === "ok";
    case TASBIH_KEY:
      return loadTasbihWithStatus(storage).status === "ok";
    case REVIEW_STORAGE_KEY: {
      const review = readReviewList(storage);
      return review.status === "ok" && review.items.every((item) =>
        validBackupVerseRange(item.surah, item.from, item.to),
      );
    }
    case WAKING_ADHKAR_STORAGE_KEY:
      return wakingAdhkarProgressSchema.safeParse(value).success;
    case QURAN_NOTES_STORAGE_KEY:
      return readQuranNotes(storage).status === "ok";
    case DAILY_ADHKAR_STORAGE_KEY:
      return dailyAdhkarProgressSchema.safeParse(value).success;
  }
  return false;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function createSakinaBackup(storage: Pick<Storage, "getItem">): Promise<SakinaBackup> {
  const localData: Record<string, string> = {};
  for (const key of BACKUP_KEYS) {
    let raw: string | null;
    try { raw = storage.getItem(key); } catch {
      throw new Error("تعذّرت قراءة بيانات التطبيق؛ لم ننشئ نسخة احتياطية ناقصة.");
    }
    if (raw === null) continue;
    if (!parseStoredValue(key, raw)) {
      throw new Error("توجد بيانات محلية تالفة؛ أصلحها أو استعدها قبل إنشاء نسخة احتياطية كاملة.");
    }
    localData[key] = raw;
  }

  if (!recordingsSupported()) throw new Error("المتصفح لا يدعم مكتبة التسجيلات؛ لا يمكن ضمان نسخة احتياطية كاملة.");
  const recordings = await exportRecordingsForBackup();
  const recordingDrafts = await exportRecordingDraftsForBackup();
  const createdAt = new Date().toISOString();
  const encoder = new TextEncoder();
  const emptyBackupSize = encoder.encode(JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt,
    localData,
    recordings: [],
    recordingDrafts: [],
  })).byteLength;
  // The empty JSON already includes the array brackets; add each encoded item to that exact baseline.
  let projectedPlaintextBytes = emptyBackupSize;
  for (const [index, item] of recordings.entries()) {
    const metadataEntry = encoder.encode(JSON.stringify({ meta: item.meta, audioBase64: "" })).byteLength;
    projectedPlaintextBytes += (index === 0 ? 0 : 1) + metadataEntry + Math.ceil(item.audio.size / 3) * 4;
    if (projectedPlaintextBytes > MAX_BACKUP_PLAINTEXT_BYTES) {
      throw new Error("حجم النسخة يتجاوز الحد الآمن البالغ 36 ميجابايت قبل التشفير؛ لم يتم تحميل التسجيلات إلى الذاكرة.");
    }
  }
  for (const draft of recordingDrafts) {
    const metaBytes = encoder.encode(JSON.stringify({ meta: draft.meta, chunksBase64: [] })).byteLength;
    projectedPlaintextBytes += metaBytes;
    for (const chunk of draft.chunks) projectedPlaintextBytes += Math.ceil(chunk.size / 3) * 4 + 2;
    if (projectedPlaintextBytes > MAX_BACKUP_PLAINTEXT_BYTES) throw new Error("حجم النسخة يتجاوز الحد الآمن البالغ 36 ميجابايت قبل التشفير؛ لم يتم تحميل التسجيلات المرحلية إلى الذاكرة.");
  }
  if (projectedPlaintextBytes > MAX_BACKUP_PLAINTEXT_BYTES) {
    throw new Error("حجم النسخة يتجاوز الحد الآمن البالغ 36 ميجابايت قبل التشفير.");
  }
  const encodedDrafts = await Promise.all(recordingDrafts.map(async ({ meta, chunks }) => ({
    meta,
    chunksBase64: await Promise.all(chunks.map(async (chunk) => bytesToBase64(new Uint8Array(await chunk.arrayBuffer())))),
  })));
  const encoded = await Promise.all(recordings.map(async ({ meta, audio }) => ({
    meta,
    audioBase64: bytesToBase64(new Uint8Array(await audio.arrayBuffer())),
  })));
  return backupSchema.parse({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt,
    localData,
    recordings: encoded,
    recordingDrafts: encodedDrafts,
  });
}

export function serializeSakinaBackup(backup: SakinaBackup): string {
  return JSON.stringify(backup);
}

export function parseSakinaBackup(raw: string): SakinaBackup {
  if (new TextEncoder().encode(raw).byteLength > MAX_BACKUP_PLAINTEXT_BYTES) {
    throw new Error("محتوى النسخة الاحتياطية يتجاوز الحد الآمن البالغ 36 ميجابايت؛ لم نغيّر أي بيانات.");
  }
  let value: unknown;
  try { value = JSON.parse(raw); } catch {
    throw new Error("ملف النسخة الاحتياطية ليس JSON صالحًا.");
  }
  const parsed = backupSchema.safeParse(value);
  if (!parsed.success) throw new Error("صيغة النسخة الاحتياطية غير معروفة أو تحتوي بيانات غير صالحة.");
  for (const key of BACKUP_KEYS) {
    const stored = parsed.data.localData[key];
    if (stored !== undefined && !parseStoredValue(key, stored)) {
      throw new Error("تحتوي النسخة الاحتياطية بيانات محلية تالفة؛ أوقفنا الاستعادة لحماية بياناتك.");
    }
  }
  return parsed.data;
}

export async function restoreSakinaBackup(
  backup: SakinaBackup,
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): Promise<BackupRestoreResult> {
  let serializedSize: number;
  try {
    serializedSize = new TextEncoder().encode(JSON.stringify(backup)).byteLength;
  } catch {
    throw new Error("تعذّر التحقق من حجم النسخة الاحتياطية؛ لم نغيّر أي بيانات.");
  }
  if (serializedSize > MAX_BACKUP_PLAINTEXT_BYTES) {
    throw new Error("محتوى النسخة الاحتياطية يتجاوز الحد الآمن البالغ 36 ميجابايت؛ لم نغيّر أي بيانات.");
  }
  const parsed = backupSchema.parse(backup);
  for (const key of BACKUP_KEYS) {
    const stored = parsed.localData[key];
    if (stored !== undefined && !parseStoredValue(key, stored)) {
      throw new Error("تحتوي النسخة الاحتياطية بيانات غير صالحة؛ لم نغيّر بياناتك.");
    }
  }

  const restoredKeys: string[] = [];
  const skippedKeys: string[] = [];
  try {
    for (const key of BACKUP_KEYS) {
      const incoming = parsed.localData[key];
      if (incoming === undefined) continue;
      if (storage.getItem(key) !== null) {
        skippedKeys.push(key);
        continue;
      }
      storage.setItem(key, incoming);
      restoredKeys.push(key);
    }
  } catch {
    for (const key of restoredKeys) {
      try { storage.removeItem(key); } catch { /* best-effort rollback */ }
    }
    throw new Error("تعذّرت كتابة البيانات المحلية؛ أوقفنا الاستعادة وأزلنا ما أمكن من الإضافات الجزئية.");
  }

  let importedDraftIds: string[] = [];
  try {
    const existingDraftIds = new Set((await listRecordingDrafts()).map((draft) => draft.id));
    const draftItems = parsed.recordingDrafts.map(({ meta, chunksBase64 }) => ({
      meta,
      chunks: chunksBase64.map((encoded) => {
        const bytes = base64ToBytes(encoded);
        return new Blob([bytes.buffer as ArrayBuffer], { type: meta.mimeType || "application/octet-stream" });
      }),
    }));
    const draftResult = await importRecordingDraftsWithoutOverwrite(draftItems);
    importedDraftIds = draftItems.filter((item) => !existingDraftIds.has(item.meta.id)).map((item) => item.meta.id);
    const items: RecordingBackupItem[] = parsed.recordings.map(({ meta, audioBase64 }) => ({
      meta,
      audio: (() => {
        const bytes = base64ToBytes(audioBase64);
        return new Blob([bytes.buffer as ArrayBuffer], { type: meta.mimeType || "application/octet-stream" });
      })(),
    }));
    const result = await importRecordingsWithoutOverwrite(items);
    return {
      restoredKeys,
      skippedKeys,
      importedRecordings: result.imported,
      skippedRecordings: result.skipped,
      incompleteSkipped: result.incompleteSkipped,
      importedRecordingDrafts: draftResult.imported,
      skippedRecordingDrafts: draftResult.skipped,
    };
  } catch (error) {
    for (const id of importedDraftIds) {
      try { await deleteRecordingDraft(id); } catch { /* best-effort rollback */ }
    }
    for (const key of restoredKeys) {
      try { storage.removeItem(key); } catch { /* best-effort rollback */ }
    }
    throw error instanceof Error ? error : new Error("تعذّرت استعادة التسجيلات؛ ألغينا إضافات البيانات المحلية.");
  }
}
