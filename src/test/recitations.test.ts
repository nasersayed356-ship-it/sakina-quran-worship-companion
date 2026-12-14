import { describe, expect, it } from "vitest";
import { RECITERS, audioUrl, nextAvailableSurah, reciterById, searchReciters } from "@/lib/recitations";

describe("Verified recitation catalog", () => {
  it("contains all verified reciters and preserves their official server paths", () => {
    expect(RECITERS.map((r) => r.id)).toEqual(["sudais", "shuraim", "maher", "afasy", "abdulbasit", "minshawi", "husary", "mustafa-ismail", "shatri", "fares", "tablawi", "banna", "naina", "ajmi", "saad-ghamdi", "qatami", "yasser-dosari", "ali-hudhaifi", "abdullah-basfar", "muhammad-ayyub", "hani-rifai", "abdulmohsen-qasim", "khalifa-tunaiji", "yasser-salama", "hazza"]);
    const addedReciterPaths = {
      "ali-hudhaifi": "ali-hudhaifi/r1",
      "abdullah-basfar": "abdullah-basfar/r1",
      "muhammad-ayyub": "muhammad-ayyub/r1",
      "hani-rifai": "hani-rifai/r1",
      "abdulmohsen-qasim": "abdulmohsen-qasim/r1",
      "khalifa-tunaiji": "khalifa-tunaiji/r1",
      "yasser-salama": "yasser-salama/r1",
    };
    for (const [id, path] of Object.entries(addedReciterPaths)) {
      const reciter = reciterById(id);
      if (!reciter) throw new Error(`Missing reciter: ${id}`);
      expect(reciter.path).toBe(path);
      expect(audioUrl(reciter, 1)).toBe(`https://cdn.mp3quran.net/audio/${path}/001.mp3`);
      expect(audioUrl(reciter, 114)).toBe(`https://cdn.mp3quran.net/audio/${path}/114.mp3`);
    }
    const r = reciterById("sudais");
    if (!r) throw new Error("Missing reciter");
    expect(audioUrl(r, 1)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/001.mp3");
    expect(audioUrl(r, 114)).toBe("https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3");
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