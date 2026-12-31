import { describe, expect, it } from "vitest";
import { DAILY_WARD_STORAGE_KEY, emptyDailyWard, loadDailyWard, localDayKey, pagesCompletedOn, recordCompletedPage, saveDailyWard, setDailyGoal } from "@/lib/daily-ward";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("daily Quran ward", () => {
  it("uses the device-local calendar date", () => {
    expect(localDayKey(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it("loads defaults and safely recovers malformed data", () => {
    const storage = memoryStorage();
    expect(loadDailyWard(storage)).toEqual(emptyDailyWard);
    storage.setItem(DAILY_WARD_STORAGE_KEY, "{broken");
    expect(loadDailyWard(storage)).toEqual(emptyDailyWard);
  });

  it("persists a bounded daily goal and restores it", () => {
    const storage = memoryStorage();
    const next = setDailyGoal(emptyDailyWard, 5);
    expect(saveDailyWard(storage, next)).toBe(true);
    expect(loadDailyWard(storage).goalPages).toBe(5);
    expect(() => setDailyGoal(next, 31)).toThrow();
  });

  it("counts only explicit confirmations and supports undo", () => {
    const day = "2026-12-31";
    const one = recordCompletedPage(emptyDailyWard, day, 1);
    const two = recordCompletedPage(one, day, 1);
    expect(pagesCompletedOn(two, day)).toBe(2);
    expect(pagesCompletedOn(recordCompletedPage(two, day, -1), day)).toBe(1);
  });

  it("keeps day records separate and caps the page count", () => {
    const first = recordCompletedPage(emptyDailyWard, "2026-12-30", 1);
    const second = recordCompletedPage(first, "2026-12-31", 1);
    expect(pagesCompletedOn(second, "2026-12-30")).toBe(1);
    expect(pagesCompletedOn(second, "2026-12-31")).toBe(1);
    let capped = second;
    for (let i = 0; i < 605; i++) capped = recordCompletedPage(capped, "2026-12-31", 1);
    expect(pagesCompletedOn(capped, "2026-12-31")).toBe(604);
  });
});
