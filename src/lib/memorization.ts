import { z } from "zod";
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

const recordingMetaObjectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  surah: z.number().int().min(1).max(114),
  surahName: z.string().min(1),
  from: z.number().int().min(1).max(286),
  to: z.number().int().min(1).max(286),
  createdAt: z.string().min(1),
  durationMs: z.number().nonnegative().nullable().default(null),
  mimeType: z.string().default(""),
});

const validRecordingRange = (recording: { from: number; to: number }) => recording.to >= recording.from;
const recordingRangeIssue = {
  message: "Recording end verse must not precede its start verse",
  path: ["to"] as const,
};

export const recordingMetaSchema = recordingMetaObjectSchema.refine(validRecordingRange, recordingRangeIssue);
export type RecordingMeta = z.infer<typeof recordingMetaSchema>;

export const recordingDraftMetaSchema = recordingMetaObjectSchema.extend({
  chunkCount: z.number().int().min(0).max(100_000),
  updatedAt: z.string().datetime(),
}).refine(validRecordingRange, recordingRangeIssue);
export type RecordingDraftMeta = z.infer<typeof recordingDraftMetaSchema>;

export type RecordingSelection = Pick<RecordingMeta, "surah" | "surahName" | "from" | "to">;

/** Capture the exact Quran range at microphone-start time, before async permission prompts. */
export function captureRecordingSelection(
  surah: { id: number; name: string },
  range: VerseRange,
): RecordingSelection {
  return Object.freeze({
    surah: surah.id,
    surahName: surah.name,
    from: range.from,
    to: range.to,
  });
}

/** Prefer a browser-confirmed audio container; never assume WebM on every platform. */
const RECORDING_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/webm",
  "audio/ogg",
] as const;

export function preferredRecordingMimeType(
  isTypeSupported?: (mimeType: string) => boolean,
): string | undefined {
  if (!isTypeSupported) return undefined;
  for (const mimeType of RECORDING_MIME_CANDIDATES) {
    try {
      if (isTypeSupported(mimeType)) return mimeType;
    } catch {
      // A broken capability probe must not prevent the browser-default path.
    }
  }
  return undefined;
}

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
});
export type ReviewItem = z.infer<typeof reviewItemSchema>;

const reviewListSchema = z.array(reviewItemSchema).max(2000).superRefine((items, context) => {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (seen.has(item.id)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Review list contains duplicate item IDs",
        path: [index, "id"],
      });
    }
    seen.add(item.id);
  });
});

export type ReviewListLoadStatus = "missing" | "ok" | "corrupt" | "unavailable";
export type ReviewListLoadResult = { items: ReviewItem[]; status: ReviewListLoadStatus };

export function readReviewList(storage: Pick<Storage, "getItem">): ReviewListLoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(REVIEW_STORAGE_KEY);
  } catch {
    return { items: [], status: "unavailable" };
  }
  if (raw === null) return { items: [], status: "missing" };
  try {
    const result = reviewListSchema.safeParse(JSON.parse(raw));
    return result.success ? { items: result.data, status: "ok" } : { items: [], status: "corrupt" };
  } catch {
    return { items: [], status: "corrupt" };
  }
}

export function loadReviewList(storage: Pick<Storage, "getItem">): ReviewItem[] {
  return readReviewList(storage).items;
}

export function saveReviewList(storage: Pick<Storage, "getItem" | "setItem">, items: ReviewItem[]): boolean {
  try {
    const existing = readReviewList(storage);
    if (existing.status !== "missing" && existing.status !== "ok") return false;
    storage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviewListSchema.parse(items)));
    return true;
  } catch {
    return false;
  }
}

export function setReviewStatus(items: ReviewItem[], id: string, status: ReviewItem["status"]): ReviewItem[] {
  return items.map((item) => (item.id === id ? { ...item, status } : item));
}
