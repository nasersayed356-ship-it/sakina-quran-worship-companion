import { describe, expect, it } from "vitest";
import { ADHKAR_PROGRESS_STORAGE_KEY, loadAdhkarProgress, localDateKey, saveAdhkarProgress, VERIFIED_ADHKAR } from "@/lib/adhkar";

describe("verified adhkar catalogue", () => {
  it("contains only complete entries with source, grading and references", () => {
    expect(VERIFIED_ADHKAR.length).toBeGreaterThanOrEqual(4);
    for (const item of VERIFIED_ADHKAR) {
      expect(item.id).toBeTruthy();
      if (item.quranSurahs) {
        expect(item.quranSurahs.length).toBeGreaterThan(0);
        expect(item.quranSurahs.every((id) => Number.isInteger(id) && id >= 1 && id <= 114)).toBe(true);
      } else {
        expect(item.morningText?.trim().length).toBeGreaterThan(0);
        expect(item.eveningText?.trim().length).toBeGreaterThan(0);
      }
      expect(Number.isInteger(item.repeat)).toBe(true);
      expect(item.repeat).toBeGreaterThan(0);
      expect(item.source).toBeTruthy();
      expect(item.grading).toBeTruthy();
      expect(item.referenceUrl.startsWith("https://")).toBe(true);
    }
  });

  it("uses the existing Quran dataset surah references for the three Quls and the reported three repetitions", () => {
    const item = VERIFIED_ADHKAR.find((entry) => entry.id === "al-ikhlas-al-falaq-an-nas");
    expect(item?.quranSurahs).toEqual([112, 113, 114]);
    expect(item?.repeat).toBe(3);
    expect(item?.source).toContain("3575");
  });

  it("includes the authentic morning/evening wording from Sahih Muslim 2723 without inventing a repetition count", () => {
    const item = VERIFIED_ADHKAR.find((entry) => entry.id === "allahumma-asbahna-wa-amsayna");
    expect(item?.source).toContain("2723");
    expect(item?.morningText).toContain("أَصْبَحْنَا");
    expect(item?.eveningText).toContain("أَمْسَيْنَا");
    expect(item?.repeatNote).toContain("لم يرد");
    expect(item?.referenceUrl).toBe("https://sunnah.com/muslim:2723");
  });

  it("uses separate morning and evening wording when the narration specifies it", () => {
    const item = VERIFIED_ADHKAR.find((entry) => entry.id === "allahumma-bika");
    expect(item?.morningText).toContain("أَصْبَحْنَا");
    expect(item?.eveningText).toContain("أَمْسَيْنَا");
    expect(item?.morningText).not.toBe(item?.eveningText);
  });
});

describe("adhkar progress persistence", () => {
  function storage(): Storage {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
      clear: () => values.clear(),
      key: () => null,
      get length() { return values.size; },
    } as Storage;
  }

  it("keeps morning and evening counters separate and restores them for the same local day", async () => {
    const store = storage();
    const counts = {
      "morning:sayyid-al-istighfar": 1,
      "morning:subhan-allah-wa-bihamdih": 42,
      "evening:subhan-allah-wa-bihamdih": 9,
    };
    expect(await saveAdhkarProgress(store, "2026-11-23", counts)).toBe(true);
    const restored = loadAdhkarProgress(store, "2026-11-23");
    expect(restored["morning:subhan-allah-wa-bihamdih"]).toBe(42);
    expect(restored["evening:subhan-allah-wa-bihamdih"]).toBe(9);
    expect(restored["morning:sayyid-al-istighfar"]).toBe(1);
    expect(store.getItem(ADHKAR_PROGRESS_STORAGE_KEY)).not.toBeNull();
  });

  it("resets old dates and clamps corrupt or excessive counts to each dhikr limit", async () => {
    const store = storage();
    store.setItem(ADHKAR_PROGRESS_STORAGE_KEY, JSON.stringify({
      date: "2026-11-22",
      counts: { "morning:subhan-allah-wa-bihamdih": 500 },
    }));
    expect(loadAdhkarProgress(store, "2026-11-23")).toEqual({});
    expect(await saveAdhkarProgress(store, "2026-11-23", { "morning:subhan-allah-wa-bihamdih": 500 })).toBe(true);
    expect(loadAdhkarProgress(store, "2026-11-23")["morning:subhan-allah-wa-bihamdih"]).toBe(100);
  });
});


describe("local adhkar date key", () => {
  it("uses the device's local calendar date rather than UTC", () => {
    expect(localDateKey(new Date(2026, 10, 26, 23, 59))).toBe("2026-11-26");
  });
});
