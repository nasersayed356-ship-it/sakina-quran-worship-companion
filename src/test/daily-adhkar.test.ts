import { describe, expect, it } from "vitest";
import {
  DAILY_ADHKAR, DAILY_ADHKAR_STORAGE_KEY, EVENING_DUA, MORNING_DUA,
  loadDailyAdhkar, readDailyAdhkarProgress, saveDailyAdhkar,
} from "@/lib/adhkar";

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(DAILY_ADHKAR_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("verified daily adhkar", () => {
  it("lists the sourced morning/evening adhkar with their reported counts", () => {
    expect(DAILY_ADHKAR.map((item) => item.target)).toEqual([3, 100]);
    expect(DAILY_ADHKAR[0]?.sourceUrl).toBe("https://sunnah.com/abudawud:5082");
    expect(DAILY_ADHKAR[1]?.sourceUrl).toBe("https://sunnah.com/muslim:2692");
    expect(MORNING_DUA.sourceUrl).toBe("https://sunnah.com/muslim:2723b");
    expect(MORNING_DUA.sourceUrl).toBe(EVENING_DUA.sourceUrl);
    expect(MORNING_DUA.text.startsWith("أَصْبَحْنَا وَأَصْبَحَ")).toBe(true);
    expect(EVENING_DUA.text.startsWith("أَمْسَيْنَا وَأَمْسَى")).toBe(true);
  });

  it("stores morning and evening counts separately under one backup-safe key", () => {
    const storage = memoryStorage();
    const date = new Date(2026, 11, 16);
    expect(saveDailyAdhkar(storage, "morning", { "three-quls": 2 }, date)).toBe(true);
    expect(saveDailyAdhkar(storage, "evening", { "subhan-allah-wa-bihamdih": 10 }, date)).toBe(true);
    expect(loadDailyAdhkar(storage, "morning", date)).toEqual({ counts: { "three-quls": 2 }, status: "ok" });
    expect(loadDailyAdhkar(storage, "evening", date)).toEqual({ counts: { "subhan-allah-wa-bihamdih": 10 }, status: "ok" });
    expect(readDailyAdhkarProgress(storage).status).toBe("ok");
  });

  it("does not overwrite malformed or unavailable saved progress", () => {
    const malformed = memoryStorage("{broken");
    expect(loadDailyAdhkar(malformed, "morning").status).toBe("corrupt");
    expect(saveDailyAdhkar(malformed, "morning", { "three-quls": 1 })).toBe(false);
    expect(malformed.getItem(DAILY_ADHKAR_STORAGE_KEY)).toBe("{broken");
    expect(readDailyAdhkarProgress({ getItem: () => { throw new Error("blocked"); } }).status).toBe("unavailable");
  });

  it("rejects invalid counts and impossible dates", () => {
    const storage = memoryStorage();
    expect(saveDailyAdhkar(storage, "morning", { "three-quls": 4 }, new Date(2026, 11, 16))).toBe(false);
    expect(saveDailyAdhkar(storage, "evening", { "unknown": 1 }, new Date(2026, 11, 16))).toBe(false);
    expect(saveDailyAdhkar(storage, "morning", { "three-quls": 1 }, new Date("invalid"))).toBe(false);
    expect(storage.getItem(DAILY_ADHKAR_STORAGE_KEY)).toBeNull();
  });
});
