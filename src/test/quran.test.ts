import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import raw from "@/data/quran/quran.json";
import { adjacentVerse, copyVerseText, formatVerses, QURAN_VERSE_COUNTS, searchSurahs, validateQuran, validPosition, validPositionByCounts, validWordPosition } from "@/lib/quran";
import { emptyReading, loadReading, readReading, READING_STORAGE_KEY, saveReading, toggleBookmark } from "@/lib/quran-storage";

const data = validateQuran(raw);
const xmlText = readFileSync("src/data/quran/quran-uthmani.xml", "utf8");
const xml = new DOMParser().parseFromString(xmlText, "application/xml");
const metadata = new DOMParser().parseFromString(readFileSync("src/data/quran/quran-data.xml", "utf8"), "application/xml");

describe("official Quran source integrity", () => {
  it("pins the original source downloads to audited SHA256 fingerprints", () => {
    expect(createHash("sha256").update(xmlText).digest("hex")).toBe("8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417");
    expect(createHash("sha256").update(readFileSync("src/data/quran/quran-data.xml")).digest("hex")).toBe("8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a");
  });
  it("keeps lightweight verse counts aligned with the verified Quran dataset", () => {
    expect(QURAN_VERSE_COUNTS).toHaveLength(114);
    expect(QURAN_VERSE_COUNTS.reduce((total, count) => total + count, 0)).toBe(6236);
    expect(QURAN_VERSE_COUNTS).toEqual(data.surahs.map((surah) => surah.count));
    expect(validPositionByCounts({ surah: 1, ayah: 7 })).toBe(true);
    expect(validPositionByCounts({ surah: 1, ayah: 8 })).toBe(false);
    expect(validPositionByCounts({ surah: 115, ayah: 1 })).toBe(false);
  });
  it("has exactly 114 surahs and 6236 correctly ordered verse identifiers", () => {
    expect(data.surahs).toHaveLength(114);
    expect(data.surahs.reduce((n, s) => n + s.count, 0)).toBe(6236);
    for (const [i, s] of data.surahs.entries()) {
      expect(s.id).toBe(i + 1);
      expect(s.verses.map((v) => v.id)).toEqual(Array.from({ length: s.count }, (_, n) => n + 1));
    }
  });
  it("preserves every source verse, diacritic, basmala attribute and surah metadata without normalization", () => {
    const sources = Array.from(xml.querySelectorAll("sura"));
    const metas = Array.from(metadata.querySelectorAll("suras > sura"));
    for (const [i, s] of data.surahs.entries()) {
      const source = sources[i], meta = metas[i];
      if (!source || !meta) throw new Error("Missing source");
      expect(s.name).toBe(meta.getAttribute("name"));
      expect(s.count).toBe(Number(meta.getAttribute("ayas")));
      expect(s.revelation).toBe(meta.getAttribute("type"));
      expect(s.transliteration).toBe(meta.getAttribute("tname"));
      expect(s.bismillah).toBe(source.querySelector("aya")?.getAttribute("bismillah") ?? undefined);
      Array.from(source.querySelectorAll("aya")).forEach((v, n) => {
        expect(s.verses[n]?.text).toBe(v.getAttribute("text"));
        expect(s.verses[n]?.id).toBe(Number(v.getAttribute("index")));
      });
    }
  });
  it.each([[1,7],[2,286],[9,129],[18,110],[36,83],[112,4],[114,6]])("checks surah %i has %i verses", (id, count) => {
    expect(data.surahs[id - 1]?.count).toBe(count);
  });
  it("does not invent an additional numbered basmala", () => {
    expect(data.surahs[0]?.bismillah).toBeUndefined();
    expect(data.surahs[8]?.bismillah).toBeUndefined();
    expect(data.surahs.filter((s) => s.bismillah)).toHaveLength(112);
    expect(data.surahs[94]?.bismillah).not.toBe(data.surahs[1]?.bismillah);
  });
  it("rejects incomplete and misnumbered source data", () => {
    expect(() => validateQuran({ surahs: raw.surahs.slice(1) })).toThrow();
    const broken = structuredClone(raw); if (broken.surahs[0]?.verses[0]) broken.surahs[0].verses[0].id = 2;
    expect(() => validateQuran(broken)).toThrow();
  });
});

describe("reader actions", () => {
  it("searches the complete index without altering source names", () => {
    expect(searchSurahs(data.surahs, "الفاتحة").map((s) => s.id)).toEqual([1]);
    expect(searchSurahs(data.surahs, "114").map((s) => s.id)).toEqual([114]);
    expect(searchSurahs(data.surahs, "Al-Baqara").map((s) => s.id)).toEqual([2]);
    expect(searchSurahs(data.surahs, "not-a-surah")).toEqual([]);
  });
  it("navigates correctly between verses and surahs", () => {
    expect(adjacentVerse(data, { surah: 1, ayah: 7 }, 1)).toEqual({ surah: 2, ayah: 1 });
    expect(adjacentVerse(data, { surah: 2, ayah: 1 }, -1)).toEqual({ surah: 1, ayah: 7 });
    expect(adjacentVerse(data, { surah: 114, ayah: 6 }, 1)).toBeNull();
    expect(adjacentVerse(data, { surah: 1, ayah: 1 }, -1)).toBeNull();
    expect(validPosition(data, { surah: 112, ayah: 5 })).toBe(false);
    expect(validPosition(data, { surah: 1.5, ayah: 1 })).toBe(false);
    expect(validPosition(data, { surah: 1, ayah: 1.5 })).toBe(false);
    expect(validPosition(data, { surah: 0, ayah: 1 })).toBe(false);
    expect(validPosition(data, { surah: 1, ayah: 0 })).toBe(false);
    const firstAyah = data.surahs[0]?.verses[0];
    if (!firstAyah) throw new Error("Missing first ayah");
    const wordCount = firstAyah.text.trim().split(/\\s+/u).length;
    expect(validWordPosition(data, { surah: 1, ayah: 1, word: 1 })).toBe(true);
    expect(validWordPosition(data, { surah: 1, ayah: 1, word: wordCount })).toBe(true);
    expect(validWordPosition(data, { surah: 1, ayah: 1, word: wordCount + 1 })).toBe(false);
    expect(validWordPosition(data, { surah: 1, ayah: 1, word: 0 })).toBe(false);
    expect(validWordPosition(data, { surah: 1, ayah: 1, word: 1.5 })).toBe(false);
    expect(validWordPosition(data, { surah: 112, ayah: 5, word: 1 })).toBe(false);
  });
  it.each([[1,[1]],[2,[255,256,257]],[18,[1,2,3]],[112,[4,1]]])("copies surah %i verses unchanged with ordered references", async (id, ids) => {
    const s = data.surahs[id - 1]; if (!s) throw new Error("Missing surah");
    const expected = s.verses.filter((v) => ids.includes(v.id)).map((v) => `${v.text} [${s.name} ${id}:${v.id}]`).join("\n");
    const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    await copyVerseText(formatVerses(s, ids), clipboard);
    expect(clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expected);
  });
  it("propagates clipboard failures instead of reporting success", async () => {
    await expect(copyVerseText("test", { writeText: vi.fn().mockRejectedValue(new Error("denied")) })).rejects.toThrow("denied");
  });
});

describe("device-local reader persistence", () => {
  it("restores bookmarks and last position after storage round-trip and removes bookmarks", () => {
    const values = new Map<string,string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key,value); } };
    const p = { surah: 2, ayah: 255 };
    const state = toggleBookmark({ ...emptyReading, last: p }, p);
    expect(saveReading(storage,state)).toBe(true);
    expect(loadReading(storage)).toEqual({ last: p, bookmarks: [p] });
    expect(saveReading(storage,toggleBookmark(loadReading(storage),p))).toBe(true);
    expect(loadReading(storage).bookmarks).toEqual([]);
  });
  it("tracks the verse crossing the viewport center without forcing scroll position", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain("new IntersectionObserver((entries) =>");
    expect(reader).toContain('rootMargin: "-45% 0px -45% 0px"');
    expect(reader).toContain('document.querySelectorAll<HTMLElement>("article[data-verse]")');
    expect(reader).toContain("saveReading(window.localStorage, updated)");
    expect(reader).toContain("if (!saved) {");
    expect(reader).toContain("setStorageError(true);");
    expect(reader).toContain("return () => observer.disconnect();");
    expect(reader).not.toContain("setPosition(next)");
  });

  it("does not overwrite a saved reading position when the observer is unavailable", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain('typeof IntersectionObserver === "undefined"');
    expect(reader).toContain("if (!ready || !surahId || typeof IntersectionObserver === \"undefined\") return;");
  });

  it("updates the saved last-reading position for valid in-route focus changes", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain("if (!ready || !focusSurah || !focusAyah) return;");
    expect(reader).toContain("setPosition(nextFocus);");
    expect(reader).toContain("persist({ ...current, last: nextFocus });");
    expect(reader).toContain("[focusSurah, focusAyah, data, ready, persist]");
  });

  it("declares the persistence callback before the focus effect uses it", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader.indexOf("const persist = useCallback")).toBeLessThan(reader.indexOf("const nextFocus = { surah: focusSurah, ayah: focusAyah };"));
  });

  it("tracks connectivity changes and removes the listeners on unmount", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain('window.addEventListener("online", sync)');
    expect(reader).toContain('window.addEventListener("offline", sync)');
    expect(reader).toContain('window.removeEventListener("online", sync)');
    expect(reader).toContain('window.removeEventListener("offline", sync)');
  });

  it("uses a memoized selected-verse set during Quran rendering", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain("const selectedSet = useMemo(() => new Set(selected), [selected]);");
    expect(reader).toContain("selectedSet.has(v.id)");
    expect(reader).not.toContain("selected.includes(v.id)");
  });

  it("uses a memoized bookmark-key set when rendering Quran verses", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain("const bookmarkKeys = useMemo(() => new Set(reading.bookmarks.map(verseKey)), [reading.bookmarks]);");
    expect(reader).toContain("const bookmarked = bookmarkKeys.has(verseKey(p));");
  });

  it("synchronizes saved reading state from other same-origin tabs", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain('window.addEventListener("storage", syncReading)');
    expect(reader).toContain('event.key !== READING_STORAGE_KEY && event.key !== null');
    expect(reader).toContain("readingRef.current = next;");
    expect(reader).toContain("setReading(next);");
    expect(reader).toContain('window.removeEventListener("storage", syncReading)');
  });

  it("recovers valid reading data when one stored bookmark is malformed", () => {
    const stored = JSON.stringify({
      last: { surah: 2, ayah: 255 },
      bookmarks: [
        { surah: 18, ayah: 10 },
        { surah: 115, ayah: 1 },
        { surah: 18, ayah: 10 },
        null,
      ],
    });
    expect(loadReading({ getItem: () => stored })).toEqual({
      last: { surah: 2, ayah: 255 },
      bookmarks: [{ surah: 18, ayah: 10 }],
    });
  });

  it("preserves a valid last position when the bookmark collection is malformed", () => {
    const stored = JSON.stringify({ last: { surah: 36, ayah: 12 }, bookmarks: "corrupt" });
    expect(loadReading({ getItem: () => stored })).toEqual({
      last: { surah: 36, ayah: 12 },
      bookmarks: [],
    });
  });

  it("distinguishes missing, recovered, corrupt, and unavailable reading storage", () => {
    expect(readReading({ getItem: () => null })).toEqual({ state: emptyReading, status: "missing" });
    expect(readReading({ getItem: () => JSON.stringify({ last: { surah: 2, ayah: 10 }, bookmarks: [{ surah: 115, ayah: 1 }] }) })).toEqual({
      state: { last: { surah: 2, ayah: 10 }, bookmarks: [] },
      status: "recovered",
    });
    expect(readReading({ getItem: () => "not-json" })).toEqual({ state: emptyReading, status: "corrupt" });
    expect(readReading({ getItem: () => { throw new Error("blocked"); } })).toEqual({ state: emptyReading, status: "unavailable" });
  });

  it("does not overwrite partially recovered reading data or discard valid records", () => {
    const original = JSON.stringify({
      last: { surah: 36, ayah: 12 },
      bookmarks: [{ surah: 18, ayah: 10 }, { surah: 115, ayah: 1 }],
    });
    const values = new Map<string, string>([[READING_STORAGE_KEY, original]]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(readReading(storage).status).toBe("recovered");
    expect(saveReading(storage, { last: { surah: 2, ayah: 1 }, bookmarks: [] })).toBe(false);
    expect(values.get(READING_STORAGE_KEY)).toBe(original);
    expect(saveReading(storage, { last: { surah: 2, ayah: 1 }, bookmarks: [] }, true)).toBe(true);
    expect(readReading(storage)).toEqual({ state: { last: { surah: 2, ayah: 1 }, bookmarks: [] }, status: "ok" });

    const duplicate = JSON.stringify({
      last: { surah: 2, ayah: 255 },
      bookmarks: [{ surah: 18, ayah: 10 }, { surah: 18, ayah: 10 }],
    });
    values.set(READING_STORAGE_KEY, duplicate);
    expect(readReading(storage).status).toBe("recovered");
    expect(saveReading(storage, emptyReading)).toBe(false);
    expect(values.get(READING_STORAGE_KEY)).toBe(duplicate);
    expect(saveReading(storage, emptyReading, true)).toBe(true);
    expect(readReading(storage)).toEqual({ state: emptyReading, status: "ok" });
  });

  it("does not overwrite unreadable or structurally invalid saved JSON", () => {
    const values = new Map<string, string>([[READING_STORAGE_KEY, "not-json"]]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(saveReading(storage, { last: { surah: 2, ayah: 1 }, bookmarks: [] })).toBe(false);
    expect(values.get(READING_STORAGE_KEY)).toBe("not-json");

    values.set(READING_STORAGE_KEY, JSON.stringify({ last: "invalid", bookmarks: "invalid" }));
    expect(saveReading(storage, { last: { surah: 2, ayah: 1 }, bookmarks: [] })).toBe(false);
    expect(values.get(READING_STORAGE_KEY)).toBe(JSON.stringify({ last: "invalid", bookmarks: "invalid" }));
  });

  it("handles corrupt data and unavailable storage honestly", () => {
    expect(loadReading({ getItem: () => "bad-json" })).toEqual(emptyReading);
    expect(loadReading({ getItem: () => JSON.stringify({ last: { surah: 115, ayah: 1 }, bookmarks: [] }) })).toEqual(emptyReading);
    expect(saveReading({ getItem: () => null, setItem: () => { throw new Error("quota"); } }, emptyReading)).toBe(false);
    expect(READING_STORAGE_KEY).toBe("sakina.quran.reading.v1");
  });
});