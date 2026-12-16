// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createSakinaBackup, parseSakinaBackup, restoreSakinaBackup } from "@/lib/backup";
import { QURAN_NOTES_STORAGE_KEY } from "@/lib/quran-study";

function memoryStorage(initial?: string): Storage {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set(QURAN_NOTES_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
    key: (index: number) => [...map.keys()][index] ?? null,
    get length() { return map.size; },
  } as Storage;
}

beforeEach(() => vi.stubGlobal("indexedDB", new IDBFactory()));
afterEach(() => vi.unstubAllGlobals());

describe("Quran notes backup coverage", () => {
  it("includes validated Quran study notes in the encrypted-backup payload", async () => {
    const raw = JSON.stringify({ "2:255": "فائدة تدبرية" });
    const backup = await createSakinaBackup(memoryStorage(raw));
    expect(backup.localData[QURAN_NOTES_STORAGE_KEY]).toBe(raw);
    expect(parseSakinaBackup(JSON.stringify(backup)).localData[QURAN_NOTES_STORAGE_KEY]).toBe(raw);
    const target = memoryStorage();
    await restoreSakinaBackup(backup, target);
    expect(target.getItem(QURAN_NOTES_STORAGE_KEY)).toBe(raw);
  });

  it.each([
    "{broken",
    JSON.stringify({ "1:8": "آية غير موجودة" }),
    JSON.stringify({ "2:255": "x".repeat(5001) }),
  ])("refuses to export malformed Quran notes without silently omitting them", async (raw) => {
    await expect(createSakinaBackup(memoryStorage(raw))).rejects.toThrow("بيانات محلية تالفة");
  });
});
