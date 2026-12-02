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

export function loadReading(storage: Pick<Storage, "getItem">): ReadingState {
  try {
    const raw = storage.getItem(READING_STORAGE_KEY);
    if (!raw) return emptyReading;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyReading;

    const record = parsed as Record<string, unknown>;
    const lastResult = positionSchema.nullable().safeParse(record.last ?? null);
    const last = lastResult.success ? lastResult.data : null;
    const bookmarks: VersePosition[] = [];
    const seen = new Set<string>();
    if (Array.isArray(record.bookmarks)) {
      for (const candidate of record.bookmarks.slice(0, 6236)) {
        const result = positionSchema.safeParse(candidate);
        if (!result.success) continue;
        const key = verseKey(result.data);
        if (seen.has(key)) continue;
        seen.add(key);
        bookmarks.push(result.data);
      }
    }
    return { last, bookmarks };
  } catch {
    return emptyReading;
  }
}

export function saveReading(storage: Pick<Storage, "setItem">, state: ReadingState): boolean {
  try {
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