import { describe, expect, it } from "vitest";
import { DAILY_ADHKAR, EVENING_DUA, MORNING_DUA, loadDailyAdhkar, saveDailyAdhkar } from "@/lib/adhkar";

describe("Verified daily adhkar", () => {
  it("includes the three Quls with the reported morning/evening count and source", () => {
    const quls = DAILY_ADHKAR.find((item) => item.id === "three-quls");
    expect(quls).toMatchObject({ kind: "quran", surahs: [112, 113, 114], target: 3, source: "سنن أبي داود 5082 — حسن" });
  });

  it("includes the one-hundred morning/evening tasbih with its Sahih Muslim source", () => {
    const tasbih = DAILY_ADHKAR.find((item) => item.id === "subhan-allah-wa-bihamdih");
    expect(tasbih).toMatchObject({ kind: "dhikr", target: 100, source: "صحيح مسلم 2692", text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" });
  });

  it("stores separate morning and evening progress for each local date", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
    const today = new Date(2026, 11, 7, 22);
    const tomorrow = new Date(2026, 11, 8, 1);
    expect(saveDailyAdhkar(storage, "morning", { "three-quls": 2 }, today)).toBe(true);
    expect(saveDailyAdhkar(storage, "evening", { "three-quls": 1 }, today)).toBe(true);
    expect(loadDailyAdhkar(storage, "morning", today)).toEqual({ "three-quls": 2 });
    expect(loadDailyAdhkar(storage, "evening", today)).toEqual({ "three-quls": 1 });
    expect(loadDailyAdhkar(storage, "morning", tomorrow)).toEqual({});
  });

  it("rejects impossible counts and ignores corrupted stored data", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
    const today = new Date(2026, 11, 7);
    expect(saveDailyAdhkar(storage, "morning", { "three-quls": 4 }, today)).toBe(false);
    values.set("sakina.daily-adhkar.v1.2026-12-07.morning", JSON.stringify({ "three-quls": -1 }));
    expect(loadDailyAdhkar(storage, "morning", today)).toEqual({});
  });
});


describe("Sourced evening supplication", () => {
  it("keeps the full Muslim 2723a text and does not invent a repetition count", () => {
    expect(EVENING_DUA.source).toBe("صحيح مسلم 2723أ");
    expect(EVENING_DUA.sourceUrl).toBe("https://sunnah.com/muslim:2723a");
    expect(EVENING_DUA.countSpecified).toBe(false);
    expect(EVENING_DUA.text).toContain("أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ");
    expect(EVENING_DUA.text).toContain("وَعَذَابٍ فِي الْقَبْرِ");
  });
});


describe("Sourced morning supplication", () => {
  it("uses the morning opening and preserves the narrator qualification in Muslim 2723b", () => {
    expect(MORNING_DUA.source).toBe("صحيح مسلم 2723ب");
    expect(MORNING_DUA.sourceUrl).toBe("https://sunnah.com/muslim:2723b");
    expect(MORNING_DUA.countSpecified).toBe(false);
    expect(MORNING_DUA.text).toContain("أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ");
    expect(MORNING_DUA.text).toContain("خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ");
    expect(MORNING_DUA.note).toContain("شكّ الراوي");
  });
});
