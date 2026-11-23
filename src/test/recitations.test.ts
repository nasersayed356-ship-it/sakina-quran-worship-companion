import { describe, expect, it } from "vitest";
import { RECITERS, audioTime, audioUrl, nextAvailableSurah, reciterById, searchReciters } from "@/lib/recitations";

describe("Recitation configuration", () => {
  it("contains the configured reciters and labels local coverage as unverified", () => {
    expect(RECITERS.map((r) => r.id)).toEqual(["sudais", "shuraim", "maher", "afasy", "abdulbasit", "minshawi", "husary", "mustafa-ismail", "shatri", "fares", "tablawi", "banna", "naina", "ajmi", "saad-ghamdi", "qatami", "yasser-dosari", "hazza"]);
    expect(RECITERS.every((reciter) => reciter.coverageVerified === false)).toBe(true);
    const r = reciterById("sudais");
    if (!r) throw new Error("Missing reciter");
    expect(audioUrl(r, 1)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/001.mp3");
    expect(audioUrl(r, 114)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3");
  });
  it("keeps every local surah index valid, unique, and in canonical order", () => {
    for (const reciter of RECITERS) {
      expect(reciter.surahs.length).toBeGreaterThan(0);
      expect(reciter.surahs.every((surah) => Number.isInteger(surah) && surah >= 1 && surah <= 114)).toBe(true);
      expect(new Set(reciter.surahs).size).toBe(reciter.surahs.length);
      expect(reciter.surahs).toEqual([...reciter.surahs].sort((a, b) => a - b));
    }
  });
  it("formats playback time safely, including invalid media durations", () => {
    expect(audioTime(0)).toBe("٠:٠٠");
    expect(audioTime(65)).toBe("١:٠٥");
    expect(audioTime(3605)).toBe("٦٠:٠٥");
    expect(audioTime(-1)).toBe("—");
    expect(audioTime(Number.NaN)).toBe("—");
    expect(audioTime(Number.POSITIVE_INFINITY)).toBe("—");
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
    expect(nextAvailableSurah({ ...r, surahs: [1, 3] }, 2, 1)).toBeNull();
    expect(nextAvailableSurah({ ...r, surahs: [1, 3] }, 2, -1)).toBeNull();
  });
  it("preserves the 91-entry local Hazza list without asserting live source coverage", () => {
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