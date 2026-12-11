import { describe, expect, it } from "vitest";
import {
  RECITERS,
  RECITATIONS,
  audioUrl,
  audioUrlForRecitation,
  nextAvailableRecitationSurah,
  parseMp3QuranV4Recitations,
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
  it("parses multiple independently catalogued v4 recordings with verified metadata", () => {
    const reciter = reciterById("husary");
    if (!reciter) throw new Error("Missing reciter");
    const parsed = parseMp3QuranV4Recitations({ data: [
      { code: "mahmoud-husary/r1", riwayahs: [{ code: "hafs_an_asim" }], style: "murattal", coverage: { surahs: [1, 2, 3] } },
      { code: "mahmoud-husary/r2", riwayahs: [{ code: "hafs_an_asim" }], style: "muallim", coverage: { surahs: [1, 2] }, audio: { base: "https://cdn.mp3quran.net/audio/mahmoud-husary/r2/", files: { original: "{surah:03d}.mp3" } } },
      { code: "unrelated-reciter/r1", style: "murattal", coverage: { surahs: [1] } },
      { code: "mahmoud-husary/r3", style: "unknown-style", coverage: { surahs: [0, 115] } },
      { code: "mahmoud-husary/r4", style: "muallim", coverage: { surahs: [1] }, audio: { base: "https://evil.example/audio/", files: { original: "{surah:03d}.mp3" } } },
    ] }, reciter);
    expect(parsed).toHaveLength(3);
    expect(parsed.map((item) => item.id)).toEqual(["mahmoud-husary/r1", "mahmoud-husary/r2", "mahmoud-husary/r4"]);
    expect(parsed[0]).toMatchObject({ riwayah: "hafs_an_asim", style: "murattal", surahs: [1, 2, 3], sourceCatalog: "mp3quran-v4" });
    expect(parsed[1]).toMatchObject({ style: "muallim", surahs: [1, 2] });
    expect(parsed[2]).not.toHaveProperty("audioBase");
    expect(audioUrlForRecitation(parsed[2]!, 1)).toBeNull();
    // A v4 recording is playable only when its reviewed CDN base and file pattern are bundled.
    expect(audioUrlForRecitation(parsed[0]!, 1)).toBeNull();
    expect(audioUrlForRecitation(parsed[1]!, 2)).toBe("https://cdn.mp3quran.net/audio/mahmoud-husary/r2/002.mp3");
    expect(audioUrlForRecitation(parsed[1]!, 3)).toBeNull();
  });
  it("navigates within the selected recording coverage", () => {
    const reciter = reciterById("husary");
    if (!reciter) throw new Error("Missing reciter");
    const [recording] = parseMp3QuranV4Recitations({ data: [
      { code: "mahmoud-husary/r2", style: "muallim", coverage: { surahs: [1, 2, 5] } },
    ] }, reciter);
    expect(recording).toBeDefined();
    expect(nextAvailableRecitationSurah(recording!, 2, 1)).toBe(5);
    expect(nextAvailableRecitationSurah(recording!, 5, 1)).toBeNull();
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
