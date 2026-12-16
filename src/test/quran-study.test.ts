import { describe, expect, it } from "vitest";
import { QURAN_NOTES_STORAGE_KEY, readQuranNotes, saveQuranNote } from "@/lib/quran-study";

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(QURAN_NOTES_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("Quran study notes", () => {
  it("saves and reloads a valid note for a canonical Quran position", () => {
    const storage = memoryStorage();
    expect(saveQuranNote(storage, { surah: 2, ayah: 255 }, "فائدة تدبرية")).toBe(true);
    expect(readQuranNotes(storage)).toEqual({ notes: { "2:255": "فائدة تدبرية" }, status: "ok" });
  });

  it("removes a note when its content is cleared", () => {
    const storage = memoryStorage(JSON.stringify({ "1:1": "ملاحظة" }));
    expect(saveQuranNote(storage, { surah: 1, ayah: 1 }, "   ")).toBe(true);
    expect(readQuranNotes(storage)).toEqual({ notes: {}, status: "ok" });
  });

  it.each([
    ["invalid JSON", "{broken"],
    ["impossible verse", JSON.stringify({ "1:8": "ملاحظة" })],
    ["invalid key", JSON.stringify({ "0:1": "ملاحظة" })],
    ["oversized note", JSON.stringify({ "1:1": "x".repeat(5001) })],
  ])("marks %s as corrupt without treating it as empty writable storage", (_label, raw) => {
    const storage = memoryStorage(raw);
    expect(readQuranNotes(storage).status).toBe("corrupt");
    expect(saveQuranNote(storage, { surah: 1, ayah: 1 }, "بديل")).toBe(false);
    expect(storage.getItem(QURAN_NOTES_STORAGE_KEY)).toBe(raw);
  });

  it("rejects impossible verse positions and storage write failures", () => {
    const storage = memoryStorage();
    expect(saveQuranNote(storage, { surah: 1, ayah: 8 }, "غير صحيح")).toBe(false);
    const unavailable = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(saveQuranNote(unavailable, { surah: 1, ayah: 1 }, "ملاحظة")).toBe(false);
  });
});
