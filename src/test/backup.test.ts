// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { createSakinaBackup, parseSakinaBackup, restoreSakinaBackup, serializeSakinaBackup } from "@/lib/backup";
import { defaultSettings, SETTINGS_STORAGE_KEY } from "@/lib/settings";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";
import { WAKING_ADHKAR_STORAGE_KEY } from "@/lib/waking-adhkar";
import { saveRecording, getRecordingAudio, listRecordings, createRecordingDraft, appendRecordingDraftChunk, getRecordingDraftAudio, listRecordingDrafts } from "@/lib/recordings-db";
import type { RecordingMeta } from "@/lib/memorization";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
    key: (index: number) => [...map.keys()][index] ?? null,
    get length() { return map.size; },
  } as Storage;
}

const recording: RecordingMeta = {
  id: "backup-rec-1",
  title: "تلاوة الفاتحة",
  surah: 1,
  surahName: "الفاتحة",
  from: 1,
  to: 7,
  createdAt: "2026-12-01T10:00:00.000Z",
  durationMs: 12000,
  mimeType: "audio/webm",
};

beforeEach(() => vi.stubGlobal("indexedDB", new IDBFactory()));
afterEach(() => vi.unstubAllGlobals());

describe("SAKINA local backup", () => {
  it("exports validated local state and complete recording audio", async () => {
    const storage = memoryStorage();
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    await saveRecording(recording, new Blob(["voice-data"], { type: "audio/webm" }));

    const backup = await createSakinaBackup(storage);
    const serialized = serializeSakinaBackup(backup);
    const parsed = parseSakinaBackup(serialized);

    expect(parsed.localData[SETTINGS_STORAGE_KEY]).toBe(JSON.stringify(defaultSettings));
    expect(parsed.recordings).toHaveLength(1);
    expect(parsed.recordings[0]?.meta.id).toBe(recording.id);
    expect(parsed.recordings[0]?.audioBase64.length).toBeGreaterThan(0);
  });

  it("backs up every registered local progress store without omitting user data", async () => {
    const storage = memoryStorage();
    const localEntries = {
      [SETTINGS_STORAGE_KEY]: JSON.stringify(defaultSettings),
      [READING_STORAGE_KEY]: JSON.stringify({ last: { surah: 2, ayah: 10 }, bookmarks: [{ surah: 1, ayah: 1 }] }),
      ["sakina.khatma.v1"]: JSON.stringify({ days: 30, start: "2026-12-15", done: [0, 1] }),
      ["sakina.tasbih.v1"]: JSON.stringify({ subhanallah: 33, alhamdulillah: 33 }),
      ["sakina.memorization.review.v1"]: JSON.stringify([{
        id: "review-backup-1", surah: 1, surahName: "الفاتحة",
        from: 1, to: 7, note: "مراجعة", createdAt: "2026-12-15T08:00:00.000Z",
        status: "needs-review",
      }]),
      [WAKING_ADHKAR_STORAGE_KEY]: JSON.stringify({ date: "2026-12-15", done: ["wake-1", "wake-3"] }),
    };
    for (const [key, value] of Object.entries(localEntries)) storage.setItem(key, value);

    const backup = await createSakinaBackup(storage);

    for (const [key, value] of Object.entries(localEntries)) {
      expect(backup.localData[key as keyof typeof backup.localData]).toBe(value);
    }
    expect(Object.keys(backup.localData).sort()).toEqual(Object.keys(localEntries).sort());
  });

  it("backs up and restores daily waking adhkar progress", async () => {
    const sourceStorage = memoryStorage();
    const progress = { date: "2026-12-15", done: ["wake-1", "wake-3"] };
    sourceStorage.setItem(WAKING_ADHKAR_STORAGE_KEY, JSON.stringify(progress));

    const backup = await createSakinaBackup(sourceStorage);
    expect(backup.localData[WAKING_ADHKAR_STORAGE_KEY]).toBe(JSON.stringify(progress));

    vi.stubGlobal("indexedDB", new IDBFactory());
    const targetStorage = memoryStorage();
    const restored = await restoreSakinaBackup(backup, targetStorage);
    expect(restored.restoredKeys).toContain(WAKING_ADHKAR_STORAGE_KEY);
    expect(targetStorage.getItem(WAKING_ADHKAR_STORAGE_KEY)).toBe(JSON.stringify(progress));
  });

  it("rejects malformed waking adhkar progress instead of silently omitting it", () => {
    const malformed = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: {
        [WAKING_ADHKAR_STORAGE_KEY]: JSON.stringify({ date: "2026-12-15", done: ["wake-1", "unknown"] }),
      },
      recordings: [],
    });
    expect(() => parseSakinaBackup(malformed)).toThrow("بيانات محلية تالفة");
  });

  it("refuses to create a backup when a supported local data set is corrupt", async () => {
    const storage = memoryStorage();
    storage.setItem(SETTINGS_STORAGE_KEY, "{bad json");
    await expect(createSakinaBackup(storage)).rejects.toThrow("بيانات محلية تالفة");
  });

  it("rejects oversized plaintext backup files before parsing their contents", () => {
    const oversized = " ".repeat(36 * 1024 * 1024 + 1);
    expect(() => parseSakinaBackup(oversized)).toThrow("يتجاوز الحد الآمن البالغ 36 ميجابايت");
  });

  it("rejects oversized in-memory restore objects before validating or writing them", async () => {
    const targetStorage = memoryStorage();
    const setItem = vi.spyOn(targetStorage, "setItem");
    const oversized = {
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: { [SETTINGS_STORAGE_KEY]: " ".repeat(36 * 1024 * 1024) },
      recordings: [],
    };

    await expect(restoreSakinaBackup(oversized as Parameters<typeof restoreSakinaBackup>[0], targetStorage))
      .rejects.toThrow("يتجاوز الحد الآمن البالغ 36 ميجابايت");
    expect(setItem).not.toHaveBeenCalled();
  });

  it("rejects unknown backup versions and malformed local data", () => {
    const unknownVersion = JSON.stringify({
      format: "sakina-local-backup",
      version: 99,
      createdAt: new Date().toISOString(),
      localData: {},
      recordings: [],
    });
    expect(() => parseSakinaBackup(unknownVersion)).toThrow("صيغة النسخة الاحتياطية");

    const invalidData = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: { [SETTINGS_STORAGE_KEY]: "{bad json" },
      recordings: [],
    });
    expect(() => parseSakinaBackup(invalidData)).toThrow("بيانات محلية تالفة");
  });

  it("rejects backup review and recording ranges beyond the verified surah verse count", () => {
    const invalidReview = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: {
        ["sakina.memorization.review.v1"]: JSON.stringify([{
          id: "review-invalid-range", surah: 1, surahName: "الفاتحة",
          from: 1, to: 8, note: "", createdAt: "2026-12-01T10:00:00.000Z",
          status: "needs-review",
        }]),
      },
      recordings: [],
    });
    expect(() => parseSakinaBackup(invalidReview)).toThrow("بيانات محلية تالفة");
    const invalidRecording = JSON.stringify({
      format: "sakina-local-backup", version: 1,
      createdAt: new Date().toISOString(), localData: {},
      recordings: [{ meta: { ...recording, to: 8 }, audioBase64: "dm9pY2U=" }],
    });
    expect(() => parseSakinaBackup(invalidRecording)).toThrow("صيغة النسخة الاحتياطية");
  });

  it("rejects malformed encoded audio before attempting restore", () => {
    const malformed = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: {},
      recordings: [{ meta: recording, audioBase64: "not-base64!" }],
    });
    expect(() => parseSakinaBackup(malformed)).toThrow("صيغة النسخة الاحتياطية");
  });

  it.each([
    ["last reading position", { last: { surah: 1, ayah: 8 }, bookmarks: [] }],
    ["bookmark position", { last: null, bookmarks: [{ surah: 1, ayah: 8 }] }],
  ])("rejects an impossible Quran verse in backup %s", (_label, reading) => {
    const invalidReading = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: { [READING_STORAGE_KEY]: JSON.stringify(reading) },
      recordings: [],
    });

    expect(() => parseSakinaBackup(invalidReading)).toThrow("بيانات محلية تالفة");
  });

  it("rejects duplicate recording IDs before restore can begin", () => {
    const duplicateIds = JSON.stringify({
      format: "sakina-local-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      localData: {},
      recordings: [
        { meta: recording, audioBase64: "YQ==" },
        { meta: recording, audioBase64: "Yg==" },
      ],
    });

    expect(() => parseSakinaBackup(duplicateIds)).toThrow("صيغة النسخة الاحتياطية");
  });

  it("restores only missing local keys and preserves existing recording IDs", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    await saveRecording(recording, new Blob(["backup-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const targetStorage = memoryStorage();
    targetStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...defaultSettings, theme: "dark" }));
    await saveRecording({ ...recording, title: "تسجيل الجهاز" }, new Blob(["device-audio"], { type: "audio/webm" }));

    const result = await restoreSakinaBackup(backup, targetStorage);
    expect(result.skippedKeys).toContain(SETTINGS_STORAGE_KEY);
    expect(result.restoredKeys).not.toContain(SETTINGS_STORAGE_KEY);
    expect(targetStorage.getItem(SETTINGS_STORAGE_KEY)).toContain('"theme":"dark"');
    expect(result.skippedRecordings).toBe(1);
    expect(result.importedRecordings).toBe(0);
    expect(await (await getRecordingAudio(recording.id))?.text()).toBe("device-audio");
  });

  it("rolls back local additions when a later localStorage write fails", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    sourceStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: { surah: 1, ayah: 1 },
      bookmarks: [],
    }));
    const backup = await createSakinaBackup(sourceStorage);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const targetStorage = memoryStorage();
    const originalSetItem = targetStorage.setItem.bind(targetStorage);
    targetStorage.setItem = (key: string, value: string) => {
      if (key === READING_STORAGE_KEY) throw new Error("Storage quota exceeded");
      originalSetItem(key, value);
    };

    await expect(restoreSakinaBackup(backup, targetStorage)).rejects.toThrow("تعذّرت كتابة البيانات المحلية");
    expect(targetStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    expect(targetStorage.getItem(READING_STORAGE_KEY)).toBeNull();
  });

  it("rolls back local additions when IndexedDB is unavailable during recording import", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    await saveRecording(recording, new Blob(["backup-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    const unavailableDatabase = {
      open: () => {
        throw new Error("IndexedDB is unavailable");
      },
    };
    vi.stubGlobal("indexedDB", unavailableDatabase as unknown as IDBFactory);

    const targetStorage = memoryStorage();
    await expect(restoreSakinaBackup(backup, targetStorage)).rejects.toThrow("IndexedDB is unavailable");
    expect(targetStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
  });

  it("rolls back imported recordings and local additions when an IndexedDB write aborts", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    await saveRecording(recording, new Blob(["backup-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const originalAdd = IDBObjectStore.prototype.add;
    const addSpy = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (this.name === "audio") throw new Error("Simulated audio write failure");
      return originalAdd.call(this, value, key);
    });

    const targetStorage = memoryStorage();
    try {
      await expect(restoreSakinaBackup(backup, targetStorage)).rejects.toThrow("Simulated audio write failure");
      expect(targetStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("sakina.memorization.v1", 2);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction(["meta", "audio"], "readonly");
      const [metadata, audio] = await Promise.all([
        new Promise<unknown[]>((resolve, reject) => {
          const request = tx.objectStore("meta").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
        new Promise<unknown[]>((resolve, reject) => {
          const request = tx.objectStore("audio").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
      ]);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      expect(metadata).toHaveLength(0);
      expect(audio).toHaveLength(0);
    } finally {
      addSpy.mockRestore();
    }
  });

  it("rolls back the recording transaction when IndexedDB aborts after writes are queued", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(defaultSettings));
    await saveRecording(recording, new Blob(["backup-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const originalAdd = IDBObjectStore.prototype.add;
    const addSpy = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      const request = originalAdd.call(this, value, key);
      if (this.name === "audio") this.transaction.abort();
      return request;
    });

    const targetStorage = memoryStorage();
    try {
      await expect(restoreSakinaBackup(backup, targetStorage)).rejects.toThrow();
      expect(targetStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();

      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("sakina.memorization.v1", 2);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction(["meta", "audio"], "readonly");
      const [metadata, audio] = await Promise.all([
        new Promise<unknown[]>((resolve, reject) => {
          const request = tx.objectStore("meta").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
        new Promise<unknown[]>((resolve, reject) => {
          const request = tx.objectStore("audio").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        }),
      ]);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      expect(metadata).toHaveLength(0);
      expect(audio).toHaveLength(0);
    } finally {
      addSpy.mockRestore();
    }
  });

  it("reports incomplete recording collisions through the full restore flow", async () => {
    const sourceStorage = memoryStorage();
    await saveRecording(recording, new Blob(["backup-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    const targetDbFactory = new IDBFactory();
    vi.stubGlobal("indexedDB", targetDbFactory);
    await listRecordings(targetDbFactory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = targetDbFactory.open("sakina.memorization.v1", 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("meta", "readwrite");
      tx.objectStore("meta").put({ ...recording, title: "بيانات الجهاز دون صوت" });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    const result = await restoreSakinaBackup(backup, memoryStorage());
    expect(result.skippedRecordings).toBe(1);
    expect(result.importedRecordings).toBe(0);
    expect(result.incompleteSkipped).toBe(1);
    expect(await getRecordingAudio(recording.id)).toBeNull();
  });

  it("backs up and restores unfinished recording drafts with their ordered audio chunks", async () => {
    const sourceStorage = memoryStorage();
    await createRecordingDraft(recording);
    await appendRecordingDraftChunk(recording.id, 0, new Blob(["draft-part-1"], { type: "audio/webm" }));
    await appendRecordingDraftChunk(recording.id, 1, new Blob(["draft-part-2"], { type: "audio/webm" }));

    const backup = await createSakinaBackup(sourceStorage);
    expect(backup.recordingDrafts).toHaveLength(1);
    expect(backup.recordingDrafts[0]?.chunksBase64).toHaveLength(2);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const restored = await restoreSakinaBackup(backup, memoryStorage());
    expect(restored.importedRecordingDrafts).toBe(1);
    expect(restored.skippedRecordingDrafts).toBe(0);
    expect((await listRecordingDrafts()).map((draft) => draft.id)).toContain(recording.id);
    expect(await (await getRecordingDraftAudio(recording.id))?.text()).toBe("draft-part-1draft-part-2");
  });

  it("restores recording blobs when the destination has no matching ID", async () => {
    const sourceStorage = memoryStorage();
    await saveRecording(recording, new Blob(["portable-audio"], { type: "audio/webm" }));
    const backup = await createSakinaBackup(sourceStorage);

    vi.stubGlobal("indexedDB", new IDBFactory());
    const targetStorage = memoryStorage();
    const result = await restoreSakinaBackup(backup, targetStorage);

    expect(result.importedRecordings).toBe(1);
    expect(await (await getRecordingAudio(recording.id))?.text()).toBe("portable-audio");
  });
});
