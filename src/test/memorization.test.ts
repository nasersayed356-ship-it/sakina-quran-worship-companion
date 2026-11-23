// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import {
  defaultRecordingTitle,
  formatDuration,
  hasRecordingPayload,
  recordingFileName,
  readStoragePersistence,
  requestStoragePersistence,
  loadReviewList,
  REVIEW_STORAGE_KEY,
  recordingMetaSchema,
  saveReviewList,
  setReviewStatus,
  validRange,
  type RecordingMeta,
  type ReviewItem,
} from "@/lib/memorization";
import { deleteRecording, getRecordingAudio, listRecordings, saveRecording, updateRecordingMeta } from "@/lib/recordings-db";
import { validateQuran } from "@/lib/quran";
import quranJson from "@/data/quran/quran.json";

const data = validateQuran(quranJson);

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    key: () => null,
    get length() { return map.size; },
  } as Storage;
}

function meta(overrides: Partial<RecordingMeta> = {}): RecordingMeta {
  return {
    id: "r1",
    title: "تلاوة الفاتحة (1–5)",
    surah: 1,
    surahName: "الفاتحة",
    from: 1,
    to: 5,
    createdAt: "2026-10-24T10:00:00.000Z",
    durationMs: 4200,
    mimeType: "audio/webm",
    ...overrides,
  };
}

describe("verse range validation", () => {
  it("accepts a valid range within the surah", () => {
    expect(validRange(data, { surah: 1, from: 1, to: 7 })).toBe(true);
    expect(validRange(data, { surah: 2, from: 280, to: 286 })).toBe(true);
  });
  it("rejects reversed, out-of-surah and out-of-quran ranges", () => {
    expect(validRange(data, { surah: 1, from: 5, to: 2 })).toBe(false);
    expect(validRange(data, { surah: 1, from: 1, to: 8 })).toBe(false);
    expect(validRange(data, { surah: 115, from: 1, to: 2 })).toBe(false);
    expect(validRange(data, { surah: 1, from: 0, to: 3 })).toBe(false);
  });
});

describe("recording metadata", () => {
  it("builds an Arabic default title from surah and range", () => {
    expect(defaultRecordingTitle("الفاتحة", 1, 5)).toBe("تلاوة الفاتحة (1–5)");
  });
  it("formats duration in minutes and seconds, unknown when missing", () => {
    expect(formatDuration(65_000)).toContain("١");
    expect(formatDuration(null)).toBe("غير معروفة");
  });
  it("rejects empty audio payloads after interrupted microphone recordings", () => {
    expect(hasRecordingPayload(new Blob([]))).toBe(false);
    expect(hasRecordingPayload(new Blob(["audio"]))).toBe(true);
    expect(hasRecordingPayload({ size: Number.NaN })).toBe(false);
  });
  it("creates safe export filenames for supported browser audio formats", () => {
    expect(recordingFileName("تلاوة الفاتحة/1:7", "audio/webm;codecs=opus")).toBe("تلاوة الفاتحة-1-7.webm");
    expect(recordingFileName("تسجيل", "audio/mp4")).toBe("تسجيل.m4a");
    expect(recordingFileName("تسجيل", "application/octet-stream")).toBe("تسجيل.audio");
  });
  it("rejects metadata with empty title or impossible surah", () => {
    expect(recordingMetaSchema.safeParse(meta({ title: "" })).success).toBe(false);
    expect(recordingMetaSchema.safeParse(meta({ surah: 200 })).success).toBe(false);
    expect(recordingMetaSchema.safeParse(meta({ from: 5, to: 2 })).success).toBe(false);
  });
});

describe("IndexedDB recordings store", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("saves, lists newest first, reads audio back, renames and deletes", async () => {
    const audio = new Blob(["fake-audio-bytes"], { type: "audio/webm" });
    await saveRecording(meta(), audio, factory);
    await saveRecording(meta({ id: "r2", createdAt: "2026-10-24T11:00:00.000Z", title: "أحدث" }), audio, factory);

    const listed = await listRecordings(factory);
    expect(listed.map((r) => r.id)).toEqual(["r2", "r1"]);

    const back = await getRecordingAudio("r1", factory);
    expect(back).not.toBeNull();
    expect(await back!.text()).toBe("fake-audio-bytes");

    await updateRecordingMeta(meta({ title: "اسم جديد" }), factory);
    expect((await listRecordings(factory)).find((r) => r.id === "r1")?.title).toBe("اسم جديد");

    await deleteRecording("r1", factory);
    expect(await listRecordings(factory)).toHaveLength(1);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("skips corrupt metadata rows instead of failing the whole list", async () => {
    await saveRecording(meta(), new Blob(["x"]), factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put({ id: "broken", title: "" });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    const listed = await listRecordings(factory);
    expect(listed.map((r) => r.id)).toEqual(["r1"]);
  });
});

describe("review list persistence", () => {
  const item: ReviewItem = {
    id: "v1",
    surah: 2,
    surahName: "البقرة",
    from: 255,
    to: 257,
    note: "أراجع آية الكرسي",
    createdAt: "2026-10-24T10:00:00.000Z",
    status: "needs-review",
  };

  it("round-trips through storage under the versioned key", async () => {
    const storage = memoryStorage();
    expect(await saveReviewList(storage, [item])).toBe(true);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toContain("البقرة");
    expect(loadReviewList(storage)).toEqual([item]);
    expect(await saveReviewList(storage, [{ ...item, from: 258, to: 257 }])).toBe(false);
    expect(loadReviewList(storage)).toEqual([item]);
  });

  it("returns empty list for missing or corrupt data", () => {
    const storage = memoryStorage();
    expect(loadReviewList(storage)).toEqual([]);
    storage.setItem(REVIEW_STORAGE_KEY, "{not json");
    expect(loadReviewList(storage)).toEqual([]);
    storage.setItem(REVIEW_STORAGE_KEY, JSON.stringify([{ id: "x" }]));
    expect(loadReviewList(storage)).toEqual([]);
  });

  it("toggles review status by id without touching other items", () => {
    const other = { ...item, id: "v2", status: "reviewed" as const };
    const next = setReviewStatus([item, other], "v1", "reviewed");
    expect(next[0]?.status).toBe("reviewed");
    expect(next[1]?.status).toBe("reviewed");
    expect(setReviewStatus([item], "v1", "needs-review")[0]?.status).toBe("needs-review");
  });
});


describe("browser storage protection", () => {
  it("reads an existing persistent-storage grant without requesting it", async () => {
    const persist = () => Promise.resolve(true);
    const storage = { persisted: () => Promise.resolve(true), persist };
    expect(await readStoragePersistence(storage)).toBe("granted");
  });

  it("requests persistence only when it has not already been granted", async () => {
    const persist = () => Promise.resolve(true);
    const storage = { persisted: () => Promise.resolve(false), persist };
    expect(await requestStoragePersistence(storage)).toBe("granted");
  });

  it("reports a browser denial and unsupported APIs honestly", async () => {
    expect(await requestStoragePersistence({ persisted: () => Promise.resolve(false), persist: () => Promise.resolve(false) })).toBe("denied");
    expect(await requestStoragePersistence(undefined)).toBe("unsupported");
    expect(await readStoragePersistence(undefined)).toBe("unsupported");
  });

  it("contains browser storage API failures", async () => {
    expect(await requestStoragePersistence({ persisted: () => Promise.reject(new Error("blocked")), persist: () => Promise.resolve(true) })).toBe("error");
    expect(await readStoragePersistence({ persisted: () => Promise.reject(new Error("blocked")) })).toBe("error");
  });
});
