import { describe, expect, it } from "vitest";
import data from "@/data/quran/quran.json";
import { khatmaPortions, loadKhatma, nextPrayer, normalizeHeading, prayerTimes, qiblaBearing, saveKhatma } from "@/lib/worship";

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
  it("normalizes finite compass headings and rejects invalid readings", () => {
    expect(normalizeHeading(0)).toBe(0);
    expect(normalizeHeading(360)).toBe(0);
    expect(normalizeHeading(-10)).toBe(350);
    expect(normalizeHeading(725)).toBe(5);
    expect(normalizeHeading(Number.NaN)).toBeNull();
    expect(normalizeHeading(Number.POSITIVE_INFINITY)).toBeNull();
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
  it("persists progress and ignores corrupt data", async () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    expect(await saveKhatma(st, { days: 30, start: "2026-10-30", done: [0, 1] })).toBe(true);
    expect(loadKhatma(st)?.done).toEqual([0, 1]);
    expect(await saveKhatma(st, { days: 30, start: "2026-10-30", done: Array.from({ length: 366 }, (_, i) => i) })).toBe(false);
    expect(await saveKhatma(st, { days: 30, start: "2026-02-30", done: [] })).toBe(false);
    expect(await saveKhatma(st, { days: 30, start: "2024-02-29", done: [] })).toBe(true);
    expect(await saveKhatma(st, { days: 30, start: "2026-10-30", done: [0, 0, 29, 30, 365] })).toBe(true);
    expect(loadKhatma(st)?.done).toEqual([0, 29]);
    m.set("sakina.khatma.v1", JSON.stringify({ days: 30, start: "2026-10-30", done: [2, 2, 30, 365] }));
    expect(loadKhatma(st)?.done).toEqual([2]);
    m.set("sakina.khatma.v1", JSON.stringify({ days: 30, start: "2026-02-30", done: [] }));
    expect(loadKhatma(st)).toBeNull();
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

  it("uses calendar dates across month, year and leap-day boundaries", () => {
    expect(khatmaDayIndex({ start: "2024-02-28", days: 5 }, new Date(2024, 1, 29, 23, 59))).toBe(1);
    expect(khatmaDayIndex({ start: "2024-12-31", days: 3 }, new Date(2025, 0, 1, 0, 1))).toBe(1);
  });
});
