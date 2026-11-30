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

/** Validate persisted JSON before allowing a later write to replace it. */
export function isValidReadingPayload(raw: string | null): boolean {
  if (raw === null || raw === "") return true;
  try {
    return readingSchema.safeParse(JSON.parse(raw)).success;
  } catch {
    return false;
  }
}

export function loadReading(storage: Pick<Storage, "getItem">): ReadingState {
  try {
    const raw = storage.getItem(READING_STORAGE_KEY);
    if (!raw) return emptyReading;
    const result = readingSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : emptyReading;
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
/** Apply an explicitly requested verse as the last reading position. */
export function withLastPosition(state: ReadingState, position: VersePosition): ReadingState {
  return { ...state, last: position };
}
