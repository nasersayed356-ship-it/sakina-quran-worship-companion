import { describe, expect, it } from "vitest";
import raw from "@/data/quran/quran.json";
import { validateQuran } from "@/lib/quran";
import { adhkarProgressSummary, khatmaProgress, verseOfTheDay } from "@/lib/daily";
import { defaultSettings, effectiveUiScale, parseSettings } from "@/lib/settings";

const data = validateQuran(raw);

describe("daily companion", () => {
  it("verse of the day is verbatim from the dataset and stable within a day", () => {
    const a = verseOfTheDay(data, new Date(2026, 10, 4, 1));
    const b = verseOfTheDay(data, new Date(2026, 10, 4, 23));
    expect(a).toEqual(b);
    expect(data.surahs[a.surah - 1]!.verses[a.ayah - 1]!.text).toBe(a.text);
    expect(verseOfTheDay(data, new Date(2026, 10, 5))).not.toEqual(a);
  });
  it("khatma progress counts unique done days", () => {
    expect(khatmaProgress({ days: 30, done: [0, 1, 1, 2] })).toEqual({ done: 3, total: 30, percent: 10 });
  });

  it("summarizes morning and evening adhkar independently using verified repeat limits", () => {
    const counts = {
      "morning:sayyid-al-istighfar": 1,
      "morning:subhan-allah-wa-bihamdih": 100,
      "evening:sayyid-al-istighfar": 0,
      "evening:subhan-allah-wa-bihamdih": 100,
    };
    expect(adhkarProgressSummary(counts, "morning")).toEqual({ completed: 2, total: 6 });
    expect(adhkarProgressSummary(counts, "evening")).toEqual({ completed: 1, total: 6 });
  });
});

describe("senior mode and onboarding settings", () => {
  it("defaults off and old saved settings still load", () => {
    const old = parseSettings({ theme: "dark", uiFontScale: 1.1 });
    expect(old.theme).toBe("dark");
    expect(old.seniorMode).toBe(false);
    expect(old.onboardingDone).toBe(false);
  });
  it("senior mode enforces at least 125% text but keeps larger choices", () => {
    expect(effectiveUiScale({ ...defaultSettings, seniorMode: true })).toBe(1.25);
    expect(effectiveUiScale({ ...defaultSettings, seniorMode: true, uiFontScale: 1.4 })).toBe(1.4);
    expect(effectiveUiScale({ ...defaultSettings, uiFontScale: 0.9 })).toBe(0.9);
  });
});
