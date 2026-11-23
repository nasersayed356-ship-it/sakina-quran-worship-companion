import { notifyLocalDataChanged } from "@/lib/local-events";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";
import { z } from "zod/v3";

export const READING_STORAGE_KEY = "sakina.quran.reading.v1";
export const positionSchema = z.object({
  surah: z.number().int().min(1).max(114),
  ayah: z.number().int().min(1).max(286),
});
export type VersePosition = z.infer<typeof positionSchema>;
export const readingSchema = z.object({
  last: positionSchema.nullable().default(null),
  bookmarks: z.array(positionSchema).max(6236).default([]),
});
export type ReadingState = z.infer<typeof readingSchema>;
export const emptyReading: ReadingState = { last: null, bookmarks: [] };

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

export async function saveReading(storage: Pick<Storage, "setItem">, state: ReadingState): Promise<boolean> {
  try {
    return await withLocalDataWriteLock(() => {
      try {
        storage.setItem(READING_STORAGE_KEY, JSON.stringify(readingSchema.parse(state)));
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