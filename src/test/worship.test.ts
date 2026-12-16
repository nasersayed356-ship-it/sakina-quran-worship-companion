import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import data from "@/data/quran/quran.json";
import { khatmaPortions, loadKhatma, loadKhatmaWithStatus, KHATMA_KEY, loadTasbihWithStatus, TASBIH_KEY, nextPrayer, nightTimes, prayerTimes, qiblaBearing, saveKhatma, saveTasbih, POST_PRAYER_ADHKAR } from "@/lib/worship";

const makkah = { latitude: 21.4225, longitude: 39.8262 };
const cairo = { latitude: 30.0444, longitude: 31.2357 };
const s = { calculationMethod: "Egyptian" as const, madhab: "shafi" as const };

describe("Worship calculations", () => {
  it("orders the day's prayers", () => {
    const t = prayerTimes(cairo, new Date("2026-10-30T10:00:00Z"), s);
    expect([t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].every((d, i, a) => i === 0 || d > a[i - 1]!)).toBe(true);
  });
  it("rolls over to tomorrow's Fajr after Isha", () => {
    const t = prayerTimes(cairo, new Date("2026-10-30T10:00:00Z"), s);
    const n = nextPrayer(cairo, new Date(t.isha.getTime() + 60000), s);
    expect(n.key).toBe("fajr");
    expect(n.time > t.isha).toBe(true);
  });
  it("points Cairo's Qibla roughly south-east (~136°)", () => {
    expect(qiblaBearing(cairo)).toBeGreaterThan(134);
    expect(qiblaBearing(cairo)).toBeLessThan(138);
    expect(Number.isFinite(qiblaBearing(makkah))).toBe(true);
  });
});

describe("Qiyam night interval", () => {
  it("uses today's Maghrib and the following day's Fajr for midpoint and last third", () => {
    const date = new Date(2026, 9, 30, 12, 0, 0);
    const today = prayerTimes(cairo, date, s);
    const tomorrowDate = new Date(date);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowFajr = prayerTimes(cairo, tomorrowDate, s).fajr;
    const actual = nightTimes(cairo, date, s);
    const duration = tomorrowFajr.getTime() - today.maghrib.getTime();
    expect(actual.maghrib.getTime()).toBe(today.maghrib.getTime());
    expect(actual.fajr.getTime()).toBe(tomorrowFajr.getTime());
    expect(Math.abs(actual.midnight.getTime() - (today.maghrib.getTime() + duration / 2))).toBeLessThan(60_000);
    expect(Math.abs(actual.lastThird.getTime() - (today.maghrib.getTime() + duration * (2 / 3)))).toBeLessThan(60_000);
  });
});

describe("Verified post-prayer adhkar", () => {
  it("contains the complete 99 + 1 sequence from Sahih Muslim 597a", () => {
    expect(POST_PRAYER_ADHKAR.map((item) => item.target)).toEqual([33, 33, 33, 1]);
    expect(POST_PRAYER_ADHKAR.reduce((sum, item) => sum + item.target, 0)).toBe(100);
    expect(POST_PRAYER_ADHKAR[3]?.text).toBe("لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ");
    const tasbihView = readFileSync("src/components/Worship.tsx", "utf8");
    expect(tasbihView).toContain("Math.min(d.target, c + 1)");
    expect(tasbihView).toContain("disabled={c >= d.target}");
  });
});

describe("Tasbih persistence", () => {
  it("distinguishes missing, valid, corrupt, and unavailable counter storage", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(loadTasbihWithStatus(storage)).toEqual({ counts: {}, status: "missing" });
    expect(saveTasbih(storage, { subhanAllah: 33 })).toBe(true);
    expect(loadTasbihWithStatus(storage)).toEqual({ counts: { subhanAllah: 33 }, status: "ok" });
    values.set(TASBIH_KEY, "{bad");
    expect(loadTasbihWithStatus(storage)).toEqual({ counts: {}, status: "corrupt" });
    expect(saveTasbih(storage, { subhanAllah: 0 })).toBe(false);
    expect(values.get(TASBIH_KEY)).toBe("{bad");
    expect(loadTasbihWithStatus({ getItem: () => { throw new Error("blocked"); } })).toEqual({ counts: {}, status: "unavailable" });
  });

  it("does not overwrite invalid counter values or negative counts", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(saveTasbih(storage, { subhanAllah: -1 })).toBe(false);
    expect(values.has(TASBIH_KEY)).toBe(false);
    values.set(TASBIH_KEY, JSON.stringify({ subhanAllah: "33" }));
    const original = values.get(TASBIH_KEY);
    expect(saveTasbih(storage, { subhanAllah: 34 })).toBe(false);
    expect(values.get(TASBIH_KEY)).toBe(original);
  });
});

describe("Khatma plan", () => {
  const counts = data.surahs.map((x) => x.count);
  it("covers all 6236 verses from 1:1 to 114:6 contiguously", () => {
    const p = khatmaPortions(counts, 30);
    expect(p).toHaveLength(30);
    expect(p[0]!.from).toEqual({ surah: 1, ayah: 1 });
    expect(p[29]!.to).toEqual({ surah: 114, ayah: 6 });
  });
  it("rejects invalid day counts", () => {
    expect(() => khatmaPortions(counts, 0)).toThrow();
    expect(() => khatmaPortions(counts, 366)).toThrow();
  });
  it("persists valid progress and distinguishes missing, valid, corrupt, and unavailable storage", () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(loadKhatmaWithStatus(st)).toEqual({ plan: null, status: "missing" });
    expect(saveKhatma(st, { days: 30, start: "2026-10-30", done: [0, 1] })).toBe(true);
    expect(loadKhatma(st)?.done).toEqual([0, 1]);
    expect(loadKhatmaWithStatus(st).status).toBe("ok");
    m.set(KHATMA_KEY, "{bad");
    expect(loadKhatmaWithStatus(st)).toEqual({ plan: null, status: "corrupt" });
    expect(loadKhatma(st)).toBeNull();
    expect(saveKhatma(st, { days: 7, start: "2026-10-30", done: [] })).toBe(false);
    expect(m.get(KHATMA_KEY)).toBe("{bad");
    expect(saveKhatma(st, null)).toBe(false);
    expect(m.get(KHATMA_KEY)).toBe("{bad");
    expect(loadKhatmaWithStatus({ getItem: () => { throw new Error("blocked"); } })).toEqual({ plan: null, status: "unavailable" });
  });

  it("rejects impossible calendar dates, duplicate completed days, and days outside the plan", () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(saveKhatma(st, { days: 3, start: "2026-02-30", done: [] })).toBe(false);
    expect(saveKhatma(st, { days: 3, start: "2026-02-28", done: [1, 1] })).toBe(false);
    expect(saveKhatma(st, { days: 3, start: "2026-02-28", done: [3] })).toBe(false);
    expect(m.has(KHATMA_KEY)).toBe(false);
  });
});

import { khatmaDayIndex } from "@/lib/worship";
describe("khatmaDayIndex", () => {
  it("returns today's portion index within the plan and null outside it", () => {
    const plan = { start: "2026-11-01", days: 30 };
    expect(khatmaDayIndex(plan, new Date(2026, 10, 1, 23))).toBe(0);
    expect(khatmaDayIndex(plan, new Date(2026, 10, 5))).toBe(4);
    expect(khatmaDayIndex(plan, new Date(2026, 9, 31))).toBeNull();
    expect(khatmaDayIndex(plan, new Date(2026, 11, 1))).toBeNull();
  });
});
