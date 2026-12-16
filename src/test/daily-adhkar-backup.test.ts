// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createSakinaBackup, parseSakinaBackup, restoreSakinaBackup } from "@/lib/backup";
import { DAILY_ADHKAR_STORAGE_KEY } from "@/lib/adhkar";

function memoryStorage(initial: string): Storage {
  const map = new Map([[DAILY_ADHKAR_STORAGE_KEY, initial]]);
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

describe("daily adhkar backup coverage", () => {
  it("exports and parses the validated daily progress history", async () => {
    const raw = JSON.stringify({ "2026-12-16": { morning: { "three-quls": 2 }, evening: { "subhan-allah-wa-bihamdih": 45 } } });
    const backup = await createSakinaBackup(memoryStorage(raw));
    expect(backup.localData[DAILY_ADHKAR_STORAGE_KEY]).toBe(raw);
    expect(parseSakinaBackup(JSON.stringify(backup)).localData[DAILY_ADHKAR_STORAGE_KEY]).toBe(raw);
    const target = memoryStorage();
    await restoreSakinaBackup(backup, target);
    expect(target.getItem(DAILY_ADHKAR_STORAGE_KEY)).toBe(raw);
  });

  it.each([
    "{broken",
    JSON.stringify({ "2026-02-30": { morning: { "three-quls": 1 } } }),
    JSON.stringify({ "2026-12-16": { morning: { "three-quls": 4 } } }),
  ])("refuses to export corrupt daily adhkar progress", async (raw) => {
    await expect(createSakinaBackup(memoryStorage(raw))).rejects.toThrow("بيانات محلية تالفة");
  });
});
