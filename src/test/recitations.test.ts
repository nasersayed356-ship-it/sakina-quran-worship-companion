import { describe, expect, it } from "vitest";
import {
  RECITERS,
  RECITATIONS,
  audioUrl,
  audioUrlForRecitation,
  nextAvailableSurah,
  recitationById,
  recitationsForReciter,
  reciterById,
  searchReciters,
} from "@/lib/recitations";

describe("Verified recitation catalog", () => {
  it("contains the 18 catalogued reciters and expected official server paths", () => {
    expect(RECITERS.map((r) => r.id)).toEqual(["sudais", "shuraim", "maher", "afasy", "abdulbasit", "minshawi", "husary", "mustafa-ismail", "shatri", "fares", "tablawi", "banna", "naina", "ajmi", "saad-ghamdi", "qatami", "yasser-dosari", "hazza"]);
    const r = reciterById("sudais");
    if (!r) throw new Error("Missing reciter");
    expect(audioUrl(r, 1)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/001.mp3");
    expect(audioUrl(r, 114)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3");
  });
  it("models the reciter separately from each catalogued recording", () => {
    expect(RECITATIONS).toHaveLength(RECITERS.length);
    const recording = recitationById("sudais-catalog-entry");
    expect(recording).toMatchObject({ reciterId: "sudais", sourcePath: "abdulrahman-sudais/r1", sourceCatalog: "mp3quran-v3" });
    expect(recitationsForReciter("sudais")).toEqual([recording]);
    // Do not invent riwayah or performance-style metadata when the record has not verified it.
    expect(recording).not.toHaveProperty("riwayah");
    expect(recording).not.toHaveProperty("style");
    expect(audioUrlForRecitation(recording!, 1)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/001.mp3");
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
    expect(recitationById("hazza-catalog-entry")?.surahs).toHaveLength(91);
  });
  it("finds Arabic names despite diacritics", () => {
    expect(searchReciters("العَفاسي").map((r) => r.id)).toEqual(["afasy"]);
  });
});
