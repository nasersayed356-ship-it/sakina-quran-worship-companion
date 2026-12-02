import { z } from "zod";

export const READING_STORAGE_KEY = "sakina.quran.reading.v1";
export const positionSchema = z.object({
  surah: z.number().int().min(1).max(114),
  ayah: z.number().int().min(1).max(286),
});
export type VersePosition = z.infer<typeof positionSchema>;
const readingSchema = z.object({
  last: positionSchema.nullable().default(null),
  bookmarks: z.array(positionSchema).max(6236).default([]),
});
export type ReadingState = z.infer<typeof readingSchema>;
export const emptyReading: ReadingState = { last: null, bookmarks: [] };

export type ReadingLoadStatus = "missing" | "ok" | "recovered" | "corrupt" | "unavailable";
export type ReadingLoadResult = { state: ReadingState; status: ReadingLoadStatus };

export function readReading(storage: Pick<Storage, "getItem">): ReadingLoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(READING_STORAGE_KEY);
  } catch {
    return { state: emptyReading, status: "unavailable" };
  }
  if (raw === null) return { state: emptyReading, status: "missing" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: emptyReading, status: "corrupt" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { state: emptyReading, status: "corrupt" };
  }

  const record = parsed as Record<string, unknown>;
  let recovered = false;
  const lastResult = positionSchema.nullable().safeParse(record.last ?? null);
  const last = lastResult.success ? lastResult.data : null;
  if (!lastResult.success) recovered = true;

  const bookmarks: VersePosition[] = [];
  const seen = new Set<string>();
  if (record.bookmarks !== undefined && !Array.isArray(record.bookmarks)) recovered = true;
  if (Array.isArray(record.bookmarks)) {
    if (record.bookmarks.length > 6236) recovered = true;
    for (const candidate of record.bookmarks.slice(0, 6236)) {
      const result = positionSchema.safeParse(candidate);
      if (!result.success) {
        recovered = true;
        continue;
      }
      const key = verseKey(result.data);
      if (seen.has(key)) {
        recovered = true;
        continue;
      }
      seen.add(key);
      bookmarks.push(result.data);
    }
  }

  return {
    state: { last, bookmarks },
    status: recovered ? "recovered" : "ok",
  };
}

export function loadReading(storage: Pick<Storage, "getItem">): ReadingState {
  return readReading(storage).state;
}

export function saveReading(
  storage: Pick<Storage, "setItem"> & Partial<Pick<Storage, "getItem">>,
  state: ReadingState,
): boolean {
  try {
    // Never overwrite an unreadable or structurally invalid existing value.
    if (storage.getItem) {
      const raw = storage.getItem(READING_STORAGE_KEY);
      if (raw !== null) {
        const existing: unknown = JSON.parse(raw);
        if (!existing || typeof existing !== "object" || Array.isArray(existing)) return false;
        const record = existing as Record<string, unknown>;
        const hasValidLast = "last" in record && (record.last === null || positionSchema.safeParse(record.last).success);
        const hasValidBookmarks = "bookmarks" in record && Array.isArray(record.bookmarks);
        if (!hasValidLast && !hasValidBookmarks) return false;
      }
    }
    storage.setItem(READING_STORAGE_KEY, JSON.stringify(readingSchema.parse(state)));
    return true;
  } catch {
    return false;
  }
}

export function verseKey(position: VersePosition) {
  return `${position.surah}:${position.ayah}`;
}

export function toggleBookmark(state: ReadingState, position: VersePosition): ReadingState {
  const key = verseKey(position);
  return {
    ...state,
    bookmarks: state.bookmarks.some((b) => verseKey(b) === key)
      ? state.bookmarks.filter((b) => verseKey(b) !== key)
      : [...state.bookmarks, position],
  };
}