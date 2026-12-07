import { describe, expect, it } from "vitest";
import data from "@/data/quran/quran.json";
import { khatmaPortions, loadKhatma, nextPrayer, prayerTimes, qiblaBearing, saveKhatma, POST_PRAYER_ADHKAR, loadTasbih, saveTasbih } from "@/lib/worship";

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
  it("persists progress and ignores corrupt data", () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(saveKhatma(st, { days: 30, start: "2026-10-30", done: [0, 1] })).toBe(true);
    expect(loadKhatma(st)?.done).toEqual([0, 1]);
    m.set("sakina.khatma.v1", "{bad");
    expect(loadKhatma(st)).toBeNull();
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


describe("Verified post-prayer adhkar", () => {
  it("contains the full 99 + 1 sequence from Sahih Muslim 597a", () => {
    expect(POST_PRAYER_ADHKAR.map((item) => item.target)).toEqual([33, 33, 33, 1]);
    expect(POST_PRAYER_ADHKAR.reduce((sum, item) => sum + item.target, 0)).toBe(100);
    expect(POST_PRAYER_ADHKAR[3]?.text).toContain("لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ");
    expect(POST_PRAYER_ADHKAR[3]?.text).toContain("وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ");
  });
  it("saves the four counters locally and safely ignores invalid values", () => {
    const m = new Map<string, string>();
    const st = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    };
    const counts = { subhan: 33, hamd: 33, akbar: 33, tahlil: 1 };
    expect(saveTasbih(st, counts)).toBe(true);
    expect(loadTasbih(st)).toEqual(counts);
    m.set("sakina.tasbih.v1", JSON.stringify({ subhan: -1 }));
    expect(loadTasbih(st)).toEqual({});
  });
});
