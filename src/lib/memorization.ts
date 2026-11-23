import { notifyLocalDataChanged } from "@/lib/local-events";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";
import { z } from "zod/v3";
import type { QuranData } from "./quran";

export const REVIEW_STORAGE_KEY = "sakina.memorization.review.v1";

export const rangeSchema = z.object({
  surah: z.number().int().min(1).max(114),
  from: z.number().int().min(1).max(286),
  to: z.number().int().min(1).max(286),
});
export type VerseRange = z.infer<typeof rangeSchema>;

/** Range is valid only against the verified dataset (real surah verse counts). */
export function validRange(data: QuranData, r: VerseRange): boolean {
  const s = data.surahs[r.surah - 1];
  return Boolean(s && r.from >= 1 && r.to >= r.from && r.to <= s.count);
}

export const recordingMetaSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  surah: z.number().int().min(1).max(114),
  surahName: z.string().min(1),
  from: z.number().int().min(1).max(286),
  to: z.number().int().min(1).max(286),
  createdAt: z.string().min(1),
  durationMs: z.number().nonnegative().nullable().default(null),
  mimeType: z.string().default(""),
}).refine((recording) => recording.from <= recording.to, {
  message: "يجب أن تكون بداية التسجيل قبل نهايته",
  path: ["to"],
});
export type RecordingMeta = z.infer<typeof recordingMetaSchema>;

export function defaultRecordingTitle(surahName: string, from: number, to: number): string {
  return `تلاوة ${surahName} (${from}–${to})`;
}

export function formatDuration(ms: number | null): string {
  if (ms == null || !Number.isFinite(ms)) return "غير معروفة";
  const total = Math.max(0, Math.round(ms / 1000));
  const digits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(Number(d)));
  const m = digits(Math.floor(total / 60));
  const s = digits(total % 60).padStart(2, "٠");
  return `${m}:${s} دقيقة`;
}

export const reviewItemSchema = z.object({
  id: z.string().min(1),
  surah: z.number().int().min(1).max(114),
  surahName: z.string().min(1),
  from: z.number().int().min(1).max(286),
  to: z.number().int().min(1).max(286),
  note: z.string().max(1000).default(""),
  createdAt: z.string().min(1),
  status: z.enum(["needs-review", "reviewed"]).default("needs-review"),
}).refine((item) => item.from <= item.to, {
  message: "يجب أن تكون بداية المراجعة قبل نهايتها",
  path: ["to"],
});
export type ReviewItem = z.infer<typeof reviewItemSchema>;

export const reviewListSchema = z.array(reviewItemSchema).max(2000);

export function loadReviewList(storage: Pick<Storage, "getItem">): ReviewItem[] {
  try {
    const raw = storage.getItem(REVIEW_STORAGE_KEY);
    if (!raw) return [];
    const result = reviewListSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

export async function saveReviewList(storage: Pick<Storage, "setItem">, items: ReviewItem[]): Promise<boolean> {
  try {
    return await withLocalDataWriteLock(() => {
      try {
        storage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviewListSchema.parse(items)));
        notifyLocalDataChanged();
        return true;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

export function setReviewStatus(items: ReviewItem[], id: string, status: ReviewItem["status"]): ReviewItem[] {
  return items.map((item) => (item.id === id ? { ...item, status } : item));
}

export function recordingFileName(title: string, mimeType: string): string {
  const base = title
    // eslint-disable-next-line no-control-regex -- Remove control characters from user-provided export filenames.
    .replace(/[\u0000-\u001f<>:"/\\|?*]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80) || "sakina-recording";
  const normalized = mimeType.toLowerCase().split(";")[0]?.trim();
  const extension: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "m4a",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/mpeg": "mp3",
  };
  return `${base}.${extension[normalized ?? ""] ?? "audio"}`;
}

/** A recorder may stop without yielding any audio bytes (permission/device interruptions). */
export function hasRecordingPayload(blob: Pick<Blob, "size">): boolean {
  return Number.isFinite(blob.size) && blob.size > 0;
}


export type StoragePersistenceResult = "granted" | "denied" | "unsupported" | "error";

/** Request browser protection against automatic eviction; this never uploads local data. */
export async function requestStoragePersistence(
  storage?: Pick<StorageManager, "persist" | "persisted">,
): Promise<StoragePersistenceResult> {
  if (!storage || typeof storage.persist !== "function" || typeof storage.persisted !== "function") return "unsupported";
  try {
    if (await storage.persisted()) return "granted";
    return (await storage.persist()) ? "granted" : "denied";
  } catch {
    return "error";
  }
}

/** Read the current protection state without prompting or changing browser settings. */
export async function readStoragePersistence(
  storage?: Pick<StorageManager, "persisted">,
): Promise<StoragePersistenceResult> {
  if (!storage || typeof storage.persisted !== "function") return "unsupported";
  try {
    return (await storage.persisted()) ? "granted" : "denied";
  } catch {
    return "error";
  }
}
