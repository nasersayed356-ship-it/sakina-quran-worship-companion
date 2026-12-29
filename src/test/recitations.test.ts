import { describe, expect, it } from "vitest";
import { RECITERS, audioUrl, nextAvailableSurah, reciterById, searchReciters } from "@/lib/recitations";

describe("Verified recitation catalog", () => {
  it("contains the catalogued reciters, including the teaching mushaf", () => {
    expect(RECITERS.map((r) => r.id)).toEqual(["sudais", "shuraim", "maher", "afasy", "abdulbasit", "minshawi", "husary", "mustafa-ismail", "shatri", "fares", "minshawi-muallim", "tablawi", "banna", "naina", "ajmi", "saad-ghamdi", "qatami", "yasser-dosari", "hazza"]);
    const r = reciterById("sudais");
    if (!r) throw new Error("Missing reciter");
    expect(audioUrl(r, 1)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/001.mp3");
    expect(audioUrl(r, 114)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3");
  });
  it("maps the teaching mushaf to its dedicated source and exposes all 114 surahs", () => {
    const r = reciterById("minshawi-muallim");
    if (!r) throw new Error("Missing teaching mushaf");
    expect(r.surahs).toHaveLength(114);
    expect(audioUrl(r, 1)).toBe("https://server10.mp3quran.net/minsh/Almusshaf-Al-Mo-lim/001.mp3");
    expect(audioUrl(r, 114)).toBe("https://server10.mp3quran.net/minsh/Almusshaf-Al-Mo-lim/114.mp3");
  });
  it("keeps every reciter catalog internally consistent", () => {
    for (const reciter of RECITERS) {
      expect(reciter.surahs.length, reciter.id).toBeGreaterThan(0);
      expect(new Set(reciter.surahs).size, reciter.id).toBe(reciter.surahs.length);
      expect(reciter.surahs, reciter.id).toEqual([...reciter.surahs].sort((a, b) => a - b));
      for (const surah of reciter.surahs) {
        expect(surah, reciter.id).toBeGreaterThanOrEqual(1);
        expect(surah, reciter.id).toBeLessThanOrEqual(114);
        expect(audioUrl(reciter, surah), `${reciter.id} / ${surah}`).toMatch(/^https:\/\//);
      }
    }
  });
  it("never substitutes audio when a surah is unavailable", () => {
    const r = RECITERS[0];
    if (!r) throw new Error("Missing reciter");
    expect(audioUrl({ ...r, surahs: [1] }, 2)).toBeNull();
    expect(audioUrl(r, 115)).toBeNull();
    expect(audioUrl(r, 1.5)).toBeNull();
  });
  it("navigates only available recordings without wrapping", () => {
    const r = RECITERS[0];
    if (!r) throw new Error("Missing reciter");
    expect(nextAvailableSurah(r, 1, -1)).toBeNull();
    expect(nextAvailableSurah(r, 114, 1)).toBeNull();
    expect(nextAvailableSurah({ ...r, surahs: [1, 3] }, 1, 1)).toBe(3);
  });
  it("lists only the 91 surahs the catalog publishes for Hazza al-Balushi", () => {
    const r = reciterById("hazza");
    if (!r) throw new Error("Missing reciter");
    expect(r.surahs.length).toBe(91);
    expect(audioUrl(r, 2)).toBeNull();
    expect(nextAvailableSurah(r, 1, 1)).toBe(6);
  });
  it("finds Arabic names despite diacritics", () => {
    expect(searchReciters("العَفاسي").map((r) => r.id)).toEqual(["afasy"]);
  });
});