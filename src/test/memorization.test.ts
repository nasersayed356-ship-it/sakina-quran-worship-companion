// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import {
  captureRecordingSelection,
  defaultRecordingTitle,
  formatDuration,
  preferredRecordingMimeType,
  loadReviewList,
  readReviewList,
  REVIEW_STORAGE_KEY,
  recordingMetaSchema,
  saveReviewList,
  setReviewStatus,
  validRange,
  type RecordingMeta,
  type ReviewItem,
} from "@/lib/memorization";
import { appendRecordingDraftChunk, createRecordingDraft, deleteRecordingDraft, exportRecordingDraftsForBackup, getRecordingDraftAudio, importRecordingDraftsWithoutOverwrite, listRecordingDrafts, deleteRecording, exportRecordingsForBackup, getRecordingAudio, importRecordingsWithoutOverwrite, listRecordings, listRecordingsWithStatus, saveRecording, updateRecordingMeta, updateRecordingDraftDuration } from "@/lib/recordings-db";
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

describe("recording MIME negotiation", () => {
  it("selects the first browser-confirmed audio type", () => {
    const supported = new Set(["audio/mp4", "audio/ogg"]);
    expect(preferredRecordingMimeType((type) => supported.has(type))).toBe("audio/mp4");
  });

  it("leaves the format to the browser when no candidate is supported", () => {
    expect(preferredRecordingMimeType(() => false)).toBeUndefined();
    expect(preferredRecordingMimeType()).toBeUndefined();
  });

  it("continues probing if a capability check throws", () => {
    expect(preferredRecordingMimeType((type) => {
      if (type === "audio/webm;codecs=opus") throw new Error("probe failed");
      return type === "audio/mp4";
    })).toBe("audio/mp4");
  });
});

describe("recording metadata", () => {
  it("keeps the Quran range captured when recording starts, even if the selection changes later", () => {
    const selectedRange = { surah: 2, from: 10, to: 15 };
    const captured = captureRecordingSelection(
      { id: selectedRange.surah, name: "البقرة" },
      selectedRange,
    );

    selectedRange.surah = 3;
    selectedRange.from = 1;
    selectedRange.to = 2;

    expect(captured).toEqual({ surah: 2, surahName: "البقرة", from: 10, to: 15 });
  });

  it("builds an Arabic default title from surah and range", () => {
    expect(defaultRecordingTitle("الفاتحة", 1, 5)).toBe("تلاوة الفاتحة (1–5)");
  });
  it("formats duration in minutes and seconds, unknown when missing", () => {
    expect(formatDuration(65_000)).toContain("١");
    expect(formatDuration(null)).toBe("غير معروفة");
  });
  it("rejects metadata with empty title or impossible surah", () => {
    expect(recordingMetaSchema.safeParse(meta({ title: "" })).success).toBe(false);
    expect(recordingMetaSchema.safeParse(meta({ surah: 200 })).success).toBe(false);
    expect(recordingMetaSchema.safeParse(meta({ from: 8, to: 3 })).success).toBe(false);
    expect(recordingMetaSchema.safeParse(meta({ from: 3, to: 3 })).success).toBe(true);
  });
});



describe("recording database upgrade", () => {
  it("preserves completed recordings when upgrading the existing version-one database", async () => {
    const factory = new IDBFactory();
    const oldDb = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("meta", { keyPath: "id" });
        request.result.createObjectStore("audio");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = oldDb.transaction(["meta", "audio"], "readwrite");
      tx.objectStore("meta").add(meta());
      tx.objectStore("audio").add(new Blob(["old-audio"]), "r1");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    oldDb.close();

    expect((await listRecordings(factory)).map((item) => item.id)).toEqual(["r1"]);
    expect(await (await getRecordingAudio("r1", factory))?.text()).toBe("old-audio");
    expect(await listRecordingDrafts(factory)).toEqual([]);
  });
});

describe("crash-recoverable recording drafts", () => {
  let factory: IDBFactory;
  beforeEach(() => { factory = new IDBFactory(); });

  it("persists ordered audio chunks and recovers the complete draft", async () => {
    const original = meta({ id: "draft-1", durationMs: null });
    await createRecordingDraft(original, factory);
    await appendRecordingDraftChunk("draft-1", 0, new Blob(["first"], { type: "audio/webm" }), factory);
    await appendRecordingDraftChunk("draft-1", 1, new Blob(["second"], { type: "audio/webm" }), factory);
    await updateRecordingDraftDuration("draft-1", 2400, factory);

    const drafts = await listRecordingDrafts(factory);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.chunkCount).toBe(2);
    expect(drafts[0]?.durationMs).toBe(2400);
    expect(await (await getRecordingDraftAudio("draft-1", factory))?.text()).toBe("firstsecond");
  });

  it("rejects out-of-order chunks and does not create a false recoverable draft", async () => {
    await createRecordingDraft(meta({ id: "draft-order" }), factory);
    await expect(appendRecordingDraftChunk("draft-order", 1, new Blob(["late"]), factory)).rejects.toThrow("appended in order");
    expect(await getRecordingDraftAudio("draft-order", factory)).toBeNull();
  });

  it("exports and restores draft chunks without overwriting an existing draft", async () => {
    const source = new IDBFactory();
    const target = new IDBFactory();
    await createRecordingDraft(meta({ id: "draft-backup" }), source);
    await appendRecordingDraftChunk("draft-backup", 0, new Blob(["backup-part"], { type: "audio/webm" }), source);
    const backup = await exportRecordingDraftsForBackup(source);
    expect(backup).toHaveLength(1);
    expect(await importRecordingDraftsWithoutOverwrite(backup, target)).toMatchObject({ imported: 1, skipped: 0, importedIds: ["draft-backup"] });
    expect(await importRecordingDraftsWithoutOverwrite(backup, target)).toMatchObject({ imported: 0, skipped: 1, importedIds: [] });
    expect(await (await getRecordingDraftAudio("draft-backup", target))?.text()).toBe("backup-part");
  });

  it("deletes draft metadata and all its chunks together", async () => {
    await createRecordingDraft(meta({ id: "draft-delete" }), factory);
    await appendRecordingDraftChunk("draft-delete", 0, new Blob(["part"]), factory);
    await deleteRecordingDraft("draft-delete", factory);
    expect(await listRecordingDrafts(factory)).toHaveLength(0);
    expect(await getRecordingDraftAudio("draft-delete", factory)).toBeNull();
  });
});

describe("IndexedDB recordings store", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("saves, lists newest first, reads audio back, renames and deletes", async () => {
    const audio = new Blob(["fake-audio-bytes"], { type: "audio/webm" });
    await expect(saveRecording(meta(), new Blob([], { type: "audio/webm" }), factory)).rejects.toThrow("Recording audio is empty");
    expect(await listRecordings(factory)).toHaveLength(0);
    await saveRecording(meta(), audio, factory);
    await saveRecording(meta({ id: "r2", createdAt: "2026-10-24T11:00:00.000Z", title: "أحدث" }), audio, factory);

    const listed = await listRecordings(factory);
    expect(listed.map((r) => r.id)).toEqual(["r2", "r1"]);

    const back = await getRecordingAudio("r1", factory);
    expect(back).not.toBeNull();
    expect(await back!.text()).toBe("fake-audio-bytes");

    await updateRecordingMeta(meta({ title: "اسم جديد" }), factory);
    expect((await listRecordings(factory)).find((r) => r.id === "r1")?.title).toBe("اسم جديد");
    const audioAfterRename = await getRecordingAudio("r1", factory);
    expect(audioAfterRename).not.toBeNull();
    expect(await audioAfterRename!.text()).toBe("fake-audio-bytes");

    await expect(updateRecordingMeta(meta({ id: "missing", title: "يتيم" }), factory)).rejects.toThrow("Recording metadata does not exist");
    expect((await listRecordings(factory)).map((r) => r.id)).toEqual(["r2", "r1"]);

    await deleteRecording("r1", factory);
    expect(await listRecordings(factory)).toHaveLength(1);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("does not overwrite an existing recording when an ID is reused", async () => {
    await saveRecording(meta(), new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await expect(saveRecording(meta({ title: "نسخة بديلة" }), new Blob(["replacement-audio"], { type: "audio/webm" }), factory)).rejects.toBeDefined();
    const listed = await listRecordings(factory);
    expect(listed).toHaveLength(1);
    expect(listed[0]?.title).toBe(meta().title);
    const audio = await getRecordingAudio("r1", factory);
    expect(await audio?.text()).toBe("original-audio");
  });

  it("aborts the metadata write when storing audio fails synchronously", async () => {
    // Functions cannot be structured-cloned by IndexedDB. The Blob-shaped
    // value passes the size guard but forces the audio-store put() to fail.
    const uncloneableAudio = Object.assign(() => undefined, {
      size: 1,
      type: "audio/webm",
    }) as unknown as Blob;

    await expect(saveRecording(meta(), uncloneableAudio, factory)).rejects.toBeDefined();
    expect(await listRecordings(factory)).toHaveLength(0);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("does not return zero-byte or malformed stored audio", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(new Blob([], { type: "audio/webm" }), "empty");
      tx.objectStore("audio").put({ size: 12, type: 42 }, "malformed");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    expect(await getRecordingAudio("empty", factory)).toBeNull();
    expect(await getRecordingAudio("malformed", factory)).toBeNull();
    expect(await getRecordingAudio("missing", factory)).toBeNull();
  });

  it("reports corrupt metadata rows while preserving valid recordings", async () => {
    await saveRecording(meta(), new Blob(["valid-audio"]), factory);
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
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

    const result = await listRecordingsWithStatus(factory);
    expect(result.status).toBe("partial");
    expect(result.invalidRows).toBe(1);
    expect(result.items.map((item) => item.id)).toEqual(["r1"]);
    expect(await listRecordings(factory)).toHaveLength(1);
  });

  it("does not overwrite corrupt metadata when renaming a recording", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const original = { id: "broken", title: "" };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(original);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(updateRecordingMeta(meta({ id: "broken", title: "اسم جديد" }), factory)).rejects.toThrow("Recording metadata is corrupt");
    const check = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const saved = await new Promise<unknown>((resolve, reject) => {
      const tx = check.transaction("meta", "readonly");
      const request = tx.objectStore("meta").get("broken");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    check.close();
    expect(saved).toEqual(original);
  });

  it("exports a complete metadata/audio pair and imports it without overwriting", async () => {
    const source = new IDBFactory();
    const target = new IDBFactory();
    const originalAudio = new Blob(["backup-audio"], { type: "audio/webm" });
    await saveRecording(meta(), originalAudio, source);

    const backup = await exportRecordingsForBackup(source);
    expect(backup).toHaveLength(1);
    expect(backup[0]?.meta.id).toBe("r1");
    expect(await backup[0]!.audio.text()).toBe("backup-audio");

    await expect(importRecordingsWithoutOverwrite(backup, target)).resolves.toEqual({ imported: 1, skipped: 0, incompleteSkipped: 0 });
    await expect(importRecordingsWithoutOverwrite(backup, target)).resolves.toEqual({ imported: 0, skipped: 1, incompleteSkipped: 0 });
    expect((await listRecordings(target)).map((item) => item.id)).toEqual(["r1"]);
    expect(await (await getRecordingAudio("r1", target))?.text()).toBe("backup-audio");
  });

  it("refuses to export when metadata has no matching audio blob", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(meta());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملف صوتي مفقود أو تالف");
  });

  it("refuses to export an orphan audio blob without metadata", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(new Blob(["orphan"]), "orphan-id");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملفات صوتية يتيمة");
  });

  it("reports a metadata-only ID collision as incomplete and preserves the metadata", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(meta({ title: "بيانات الجهاز دون صوت" }));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    const result = await importRecordingsWithoutOverwrite([
      { meta: meta(), audio: new Blob(["backup-audio"], { type: "audio/webm" }) },
    ], factory);

    expect(result).toEqual({ imported: 0, skipped: 1, incompleteSkipped: 1 });
    expect((await listRecordings(factory)).map((item) => item.title)).toEqual(["بيانات الجهاز دون صوت"]);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("skips an audio-only ID collision during import without replacing or completing it", async () => {
    const existingAudio = new Blob(["device-audio"], { type: "audio/webm" });
    const incomingAudio = new Blob(["backup-audio"], { type: "audio/webm" });
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(existingAudio, "r1");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(importRecordingsWithoutOverwrite([{ meta: meta(), audio: incomingAudio }], factory))
      .resolves.toEqual({ imported: 0, skipped: 1, incompleteSkipped: 1 });
    expect(await getRecordingAudio("r1", factory)).not.toBeNull();
    expect(await (await getRecordingAudio("r1", factory))?.text()).toBe("device-audio");
    expect(await listRecordings(factory)).toHaveLength(0);
    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملفات صوتية يتيمة");
  });

  it("skips corrupt metadata rows instead of failing the whole list", async () => {
    await saveRecording(meta(), new Blob(["x"]), factory);
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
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

  it("round-trips through storage under the versioned key", () => {
    const storage = memoryStorage();
    expect(saveReviewList(storage, [item])).toBe(true);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toContain("البقرة");
    expect(loadReviewList(storage)).toEqual([item]);
  });

  it("distinguishes missing, valid, corrupt, and unavailable review storage", () => {
    const storage = memoryStorage();
    expect(readReviewList(storage)).toEqual({ items: [], status: "missing" });
    expect(saveReviewList(storage, [item])).toBe(true);
    expect(readReviewList(storage)).toEqual({ items: [item], status: "ok" });
    storage.setItem(REVIEW_STORAGE_KEY, "{not json");
    expect(readReviewList(storage)).toEqual({ items: [], status: "corrupt" });
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe("{not json");
    expect(readReviewList({ getItem: () => { throw new Error("blocked"); } })).toEqual({ items: [], status: "unavailable" });
  });

  it("does not replace a valid-looking list containing one malformed review item", () => {
    const storage = memoryStorage();
    const original = JSON.stringify([item, { id: "broken", title: "" }]);
    storage.setItem(REVIEW_STORAGE_KEY, original);
    expect(readReviewList(storage).status).toBe("corrupt");
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe(original);
  });

  it("rejects duplicate review IDs and preserves the original stored list", () => {
    const storage = memoryStorage();
    const duplicateList = JSON.stringify([item, { ...item, note: "نسخة مكررة" }]);
    storage.setItem(REVIEW_STORAGE_KEY, duplicateList);

    expect(readReviewList(storage).status).toBe("corrupt");
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe(duplicateList);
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

describe("recording draft persistence", () => {
  let factory: IDBFactory;
  beforeEach(() => { factory = new IDBFactory(); });

  it("persists ordered audio chunks and recovers the complete draft", async () => {
    const original = meta({ id: "draft-1", durationMs: null });
    await createRecordingDraft(original, factory);
    await appendRecordingDraftChunk("draft-1", 0, new Blob(["first"], { type: "audio/webm" }), factory);
    await appendRecordingDraftChunk("draft-1", 1, new Blob(["second"], { type: "audio/webm" }), factory);
    await updateRecordingDraftDuration("draft-1", 2400, factory);

    const drafts = await listRecordingDrafts(factory);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]?.chunkCount).toBe(2);
    expect(drafts[0]?.durationMs).toBe(2400);
    expect(await (await getRecordingDraftAudio("draft-1", factory))?.text()).toBe("firstsecond");
  });

  it("rejects out-of-order chunks and does not create a false recoverable draft", async () => {
    await createRecordingDraft(meta({ id: "draft-order" }), factory);
    await expect(appendRecordingDraftChunk("draft-order", 1, new Blob(["late"]), factory)).rejects.toThrow("appended in order");
    expect(await getRecordingDraftAudio("draft-order", factory)).toBeNull();
  });

  it("exports and restores draft chunks without overwriting an existing draft", async () => {
    const source = new IDBFactory();
    const target = new IDBFactory();
    await createRecordingDraft(meta({ id: "draft-backup" }), source);
    await appendRecordingDraftChunk("draft-backup", 0, new Blob(["backup-part"], { type: "audio/webm" }), source);
    const backup = await exportRecordingDraftsForBackup(source);
    expect(backup).toHaveLength(1);
    expect(await importRecordingDraftsWithoutOverwrite(backup, target)).toMatchObject({ imported: 1, skipped: 0, importedIds: ["draft-backup"] });
    expect(await importRecordingDraftsWithoutOverwrite(backup, target)).toMatchObject({ imported: 0, skipped: 1, importedIds: [] });
    expect(await (await getRecordingDraftAudio("draft-backup", target))?.text()).toBe("backup-part");
  });

  it("deletes draft metadata and all its chunks together", async () => {
    await createRecordingDraft(meta({ id: "draft-delete" }), factory);
    await appendRecordingDraftChunk("draft-delete", 0, new Blob(["part"]), factory);
    await deleteRecordingDraft("draft-delete", factory);
    expect(await listRecordingDrafts(factory)).toHaveLength(0);
    expect(await getRecordingDraftAudio("draft-delete", factory)).toBeNull();
  });
});

describe("IndexedDB recordings store", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("saves, lists newest first, reads audio back, renames and deletes", async () => {
    const audio = new Blob(["fake-audio-bytes"], { type: "audio/webm" });
    await expect(saveRecording(meta(), new Blob([], { type: "audio/webm" }), factory)).rejects.toThrow("Recording audio is empty");
    expect(await listRecordings(factory)).toHaveLength(0);
    await saveRecording(meta(), audio, factory);
    await saveRecording(meta({ id: "r2", createdAt: "2026-10-24T11:00:00.000Z", title: "أحدث" }), audio, factory);

    const listed = await listRecordings(factory);
    expect(listed.map((r) => r.id)).toEqual(["r2", "r1"]);

    const back = await getRecordingAudio("r1", factory);
    expect(back).not.toBeNull();
    expect(await back!.text()).toBe("fake-audio-bytes");

    await updateRecordingMeta(meta({ title: "اسم جديد" }), factory);
    expect((await listRecordings(factory)).find((r) => r.id === "r1")?.title).toBe("اسم جديد");
    const audioAfterRename = await getRecordingAudio("r1", factory);
    expect(audioAfterRename).not.toBeNull();
    expect(await audioAfterRename!.text()).toBe("fake-audio-bytes");

    await expect(updateRecordingMeta(meta({ id: "missing", title: "يتيم" }), factory)).rejects.toThrow("Recording metadata does not exist");
    expect((await listRecordings(factory)).map((r) => r.id)).toEqual(["r2", "r1"]);

    await deleteRecording("r1", factory);
    expect(await listRecordings(factory)).toHaveLength(1);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("does not overwrite an existing recording when an ID is reused", async () => {
    await saveRecording(meta(), new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await expect(saveRecording(meta({ title: "نسخة بديلة" }), new Blob(["replacement-audio"], { type: "audio/webm" }), factory)).rejects.toBeDefined();
    const listed = await listRecordings(factory);
    expect(listed).toHaveLength(1);
    expect(listed[0]?.title).toBe(meta().title);
    const audio = await getRecordingAudio("r1", factory);
    expect(await audio?.text()).toBe("original-audio");
  });

  it("aborts the metadata write when storing audio fails synchronously", async () => {
    // Functions cannot be structured-cloned by IndexedDB. The Blob-shaped
    // value passes the size guard but forces the audio-store put() to fail.
    const uncloneableAudio = Object.assign(() => undefined, {
      size: 1,
      type: "audio/webm",
    }) as unknown as Blob;

    await expect(saveRecording(meta(), uncloneableAudio, factory)).rejects.toBeDefined();
    expect(await listRecordings(factory)).toHaveLength(0);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("does not return zero-byte or malformed stored audio", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(new Blob([], { type: "audio/webm" }), "empty");
      tx.objectStore("audio").put({ size: 12, type: 42 }, "malformed");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    expect(await getRecordingAudio("empty", factory)).toBeNull();
    expect(await getRecordingAudio("malformed", factory)).toBeNull();
    expect(await getRecordingAudio("missing", factory)).toBeNull();
  });

  it("reports corrupt metadata rows while preserving valid recordings", async () => {
    await saveRecording(meta(), new Blob(["valid-audio"]), factory);
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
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

    const result = await listRecordingsWithStatus(factory);
    expect(result.status).toBe("partial");
    expect(result.invalidRows).toBe(1);
    expect(result.items.map((item) => item.id)).toEqual(["r1"]);
    expect(await listRecordings(factory)).toHaveLength(1);
  });

  it("does not overwrite corrupt metadata when renaming a recording", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const original = { id: "broken", title: "" };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(original);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(updateRecordingMeta(meta({ id: "broken", title: "اسم جديد" }), factory)).rejects.toThrow("Recording metadata is corrupt");
    const check = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const saved = await new Promise<unknown>((resolve, reject) => {
      const tx = check.transaction("meta", "readonly");
      const request = tx.objectStore("meta").get("broken");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    check.close();
    expect(saved).toEqual(original);
  });

  it("exports a complete metadata/audio pair and imports it without overwriting", async () => {
    const source = new IDBFactory();
    const target = new IDBFactory();
    const originalAudio = new Blob(["backup-audio"], { type: "audio/webm" });
    await saveRecording(meta(), originalAudio, source);

    const backup = await exportRecordingsForBackup(source);
    expect(backup).toHaveLength(1);
    expect(backup[0]?.meta.id).toBe("r1");
    expect(await backup[0]!.audio.text()).toBe("backup-audio");

    await expect(importRecordingsWithoutOverwrite(backup, target)).resolves.toEqual({ imported: 1, skipped: 0, incompleteSkipped: 0 });
    await expect(importRecordingsWithoutOverwrite(backup, target)).resolves.toEqual({ imported: 0, skipped: 1, incompleteSkipped: 0 });
    expect((await listRecordings(target)).map((item) => item.id)).toEqual(["r1"]);
    expect(await (await getRecordingAudio("r1", target))?.text()).toBe("backup-audio");
  });

  it("refuses to export when metadata has no matching audio blob", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(meta());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملف صوتي مفقود أو تالف");
  });

  it("refuses to export an orphan audio blob without metadata", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(new Blob(["orphan"]), "orphan-id");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملفات صوتية يتيمة");
  });

  it("reports a metadata-only ID collision as incomplete and preserves the metadata", async () => {
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put(meta({ title: "بيانات الجهاز دون صوت" }));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    const result = await importRecordingsWithoutOverwrite([
      { meta: meta(), audio: new Blob(["backup-audio"], { type: "audio/webm" }) },
    ], factory);

    expect(result).toEqual({ imported: 0, skipped: 1, incompleteSkipped: 1 });
    expect((await listRecordings(factory)).map((item) => item.title)).toEqual(["بيانات الجهاز دون صوت"]);
    expect(await getRecordingAudio("r1", factory)).toBeNull();
  });

  it("skips an audio-only ID collision during import without replacing or completing it", async () => {
    const existingAudio = new Blob(["device-audio"], { type: "audio/webm" });
    const incomingAudio = new Blob(["backup-audio"], { type: "audio/webm" });
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(existingAudio, "r1");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    await expect(importRecordingsWithoutOverwrite([{ meta: meta(), audio: incomingAudio }], factory))
      .resolves.toEqual({ imported: 0, skipped: 1, incompleteSkipped: 1 });
    expect(await getRecordingAudio("r1", factory)).not.toBeNull();
    expect(await (await getRecordingAudio("r1", factory))?.text()).toBe("device-audio");
    expect(await listRecordings(factory)).toHaveLength(0);
    await expect(exportRecordingsForBackup(factory)).rejects.toThrow("ملفات صوتية يتيمة");
  });

  it("skips corrupt metadata rows instead of failing the whole list", async () => {
    await saveRecording(meta(), new Blob(["x"]), factory);
    await listRecordings(factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = factory.open("sakina.memorization.v1", 2);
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

  it("round-trips through storage under the versioned key", () => {
    const storage = memoryStorage();
    expect(saveReviewList(storage, [item])).toBe(true);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toContain("البقرة");
    expect(loadReviewList(storage)).toEqual([item]);
  });

  it("distinguishes missing, valid, corrupt, and unavailable review storage", () => {
    const storage = memoryStorage();
    expect(readReviewList(storage)).toEqual({ items: [], status: "missing" });
    expect(saveReviewList(storage, [item])).toBe(true);
    expect(readReviewList(storage)).toEqual({ items: [item], status: "ok" });
    storage.setItem(REVIEW_STORAGE_KEY, "{not json");
    expect(readReviewList(storage)).toEqual({ items: [], status: "corrupt" });
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe("{not json");
    expect(readReviewList({ getItem: () => { throw new Error("blocked"); } })).toEqual({ items: [], status: "unavailable" });
  });

  it("does not replace a valid-looking list containing one malformed review item", () => {
    const storage = memoryStorage();
    const original = JSON.stringify([item, { id: "broken", title: "" }]);
    storage.setItem(REVIEW_STORAGE_KEY, original);
    expect(readReviewList(storage).status).toBe("corrupt");
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe(original);
  });

  it("rejects duplicate review IDs and preserves the original stored list", () => {
    const storage = memoryStorage();
    const duplicateList = JSON.stringify([item, { ...item, note: "نسخة مكررة" }]);
    storage.setItem(REVIEW_STORAGE_KEY, duplicateList);

    expect(readReviewList(storage).status).toBe("corrupt");
    expect(saveReviewList(storage, [item])).toBe(false);
    expect(storage.getItem(REVIEW_STORAGE_KEY)).toBe(duplicateList);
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
