import { describe, expect, it } from "vitest";
import { loadQuranNotes, QURAN_NOTES_STORAGE_KEY, quranNoteKey, saveQuranNote } from "./quran-study";

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(QURAN_NOTES_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("Quran study notes", () => {
  it("uses a stable surah:ayah key", () => {
    expect(quranNoteKey({ surah: 2, ayah: 255 })).toBe("2:255");
  });

  it("saves and reloads a note without changing Quran data", () => {
    const storage = memoryStorage();
    expect(saveQuranNote(storage, { surah: 2, ayah: 255 }, "تدبر ومعنى الآية")).toBe(true);
    expect(loadQuranNotes(storage)).toEqual({ "2:255": "تدبر ومعنى الآية" });
  });

  it("removes a note when its content is cleared", () => {
    const storage = memoryStorage(JSON.stringify({ "1:1": "ملاحظة" }));
    expect(saveQuranNote(storage, { surah: 1, ayah: 1 }, "   ")).toBe(true);
    expect(loadQuranNotes(storage)).toEqual({});
  });

  it("safely ignores malformed or oversized stored notes", () => {
    expect(loadQuranNotes(memoryStorage("{broken"))).toEqual({});
    expect(loadQuranNotes(memoryStorage(JSON.stringify({ "1:1": "x".repeat(5001) })))).toEqual({});
  });

  it("reports storage failures instead of claiming a save", () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(saveQuranNote(storage, { surah: 1, ayah: 1 }, "ملاحظة")).toBe(false);
  });
});
