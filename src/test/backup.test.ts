// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createLocalBackup, previewLocalBackupFile, LOCAL_BACKUP_FORMAT, LOCAL_BACKUP_VERSION } from "@/lib/backup";
import { saveRecording, type RecordingMeta } from "@/lib/recordings-db";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
    key: () => null,
    get length() { return map.size; },
  } as Storage;
}

const recording: RecordingMeta = {
  id: "backup-recording-1",
  title: "تلاوة الفاتحة",
  surah: 1,
  surahName: "الفاتحة",
  from: 1,
  to: 7,
  createdAt: "2026-11-23T10:00:00.000Z",
  durationMs: 5000,
  mimeType: "audio/webm",
};

afterEach(() => vi.unstubAllGlobals());

async function mutateRecordingStores(
  factory: IDBFactory,
  mutate: (meta: IDBObjectStore, audio: IDBObjectStore) => void,
): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.memorization.v1", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["meta", "audio"], "readwrite");
      mutate(tx.objectStore("meta"), tx.objectStore("audio"));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

describe("local backup export", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("exports allowlisted local data and recording bytes in a versioned JSON file", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    storage.setItem("unrelated.application.token", "must-not-export");
    await saveRecording(recording, new Blob(["private-audio"], { type: "audio/webm" }), factory);

    const blob = await createLocalBackup(storage, factory);
    const backup = JSON.parse(await blob.text()) as {
      format: string;
      version: number;
      localData: Record<string, unknown>;
      recordings: Array<{ meta: RecordingMeta; audio: { type: string; size: number; base64: string } }>;
    };

    expect(blob.type).toContain("application/json");
    expect(backup.format).toBe(LOCAL_BACKUP_FORMAT);
    expect(backup.version).toBe(LOCAL_BACKUP_VERSION);
    expect(backup.localData["sakina.settings.v1"]).toEqual({ theme: "dark" });
    expect(backup.localData["unrelated.application.token"]).toBeUndefined();
    expect(backup.recordings).toHaveLength(1);
    expect(backup.recordings[0]?.meta.id).toBe(recording.id);
    expect(backup.recordings[0]?.audio.size).toBe(new Blob(["private-audio"]).size);
    expect(atob(backup.recordings[0]!.audio.base64)).toBe("private-audio");
  });

  it("holds the shared exclusive lock for the complete backup snapshot", async () => {
    let inLock = false;
    const requests: Array<{ name: string; mode: string }> = [];
    vi.stubGlobal("navigator", {
      locks: {
        request: async (name: string, options: { mode: string }, callback: () => Promise<unknown>) => {
          requests.push({ name, mode: options.mode });
          inLock = true;
          try { return await callback(); }
          finally { inLock = false; }
        },
      },
    });
    const storage = {
      getItem() {
        expect(inLock).toBe(true);
        return null;
      },
    };

    const blob = await createLocalBackup(storage, factory);
    expect(blob.size).toBeGreaterThan(0);
    expect(requests).toEqual([{ name: "sakina-local-restore-v1", mode: "exclusive" }]);
    expect(inLock).toBe(false);
  });

  it("fails closed when the browser refuses the backup snapshot lock", async () => {
    vi.stubGlobal("navigator", {
      locks: { request: async () => { throw new Error("lock denied"); } },
    });
    await expect(createLocalBackup(memoryStorage(), factory)).rejects.toThrow("lock denied");
  });

  it("refuses to create an apparently complete backup when stored JSON is corrupt", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.quran.reading.v1", "{broken");
    await expect(createLocalBackup(storage, factory)).rejects.toThrow("لم تُنشأ نسخة احتياطية ناقصة");
  });

  it("refuses an export when allowlisted local data changes during capture", async () => {
    const backing = memoryStorage();
    backing.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    let settingsReads = 0;
    const changingStorage = {
      getItem(key: string) {
        if (key === "sakina.settings.v1") {
          settingsReads += 1;
          return settingsReads === 1
            ? JSON.stringify({ theme: "dark" })
            : JSON.stringify({ theme: "light" });
        }
        return backing.getItem(key);
      },
    };

    await expect(createLocalBackup(changingStorage, factory))
      .rejects.toThrow("تغيّرت بيانات سكينة أثناء إنشاء النسخة");
  });

  it("refuses invalid Quran bookmarks instead of exporting corrupt positions", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.quran.reading.v1", JSON.stringify({
      last: { surah: 1, ayah: 8 },
      bookmarks: [],
    }));
    await expect(createLocalBackup(storage, factory)).rejects.toThrow("موضع القراءة المحفوظ");
  });

  it("refuses metadata without its corresponding audio payload", async () => {
    await saveRecording(recording, new Blob(["audio"], { type: "audio/webm" }), factory);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").delete(recording.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    await expect(createLocalBackup(memoryStorage(), factory)).rejects.toThrow("تفتقد ملفها الصوتي");
  });
});


describe("read-only local backup preview", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("validates a backup and reports counts without changing browser storage", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.quran.reading.v1", JSON.stringify({
      last: { surah: 1, ayah: 7 },
      bookmarks: [{ surah: 1, ayah: 2 }],
    }));
    await saveRecording(recording, new Blob(["private-audio"], { type: "audio/webm" }), factory);
    const blob = await createLocalBackup(storage, factory);
    const before = storage.getItem("sakina.quran.reading.v1");
    const preview = await previewLocalBackupFile({
      size: blob.size,
      text: () => blob.text(),
    }, factory);

    expect(preview.bookmarks).toBe(1);
    expect(preview.recordings).toBe(1);
    expect(preview.existingRecordingConflicts).toBe(1);
    expect(preview.totalAudioBytes).toBe(new Blob(["private-audio"]).size);
    expect(storage.getItem("sakina.quran.reading.v1")).toBe(before);
  });

  it("previews legacy Blob recordings as well as current ArrayBuffer recordings", async () => {
    await saveRecording(recording, new Blob(["legacy-audio"], { type: "audio/webm" }), factory);
    await mutateRecordingStores(factory, (_meta, audio) => {
      audio.put(new Blob(["legacy-audio"], { type: "audio/webm" }), recording.id);
    });

    const emptyBackup = await createLocalBackup(memoryStorage(), new IDBFactory());
    const preview = await previewLocalBackupFile({
      size: emptyBackup.size,
      text: () => emptyBackup.text(),
    }, factory);

    expect(preview.recordings).toBe(0);
    expect(preview.existingRecordingConflicts).toBe(0);
  });

  it("refuses preview when an existing recording is missing its audio file", async () => {
    await saveRecording(recording, new Blob(["existing-audio"], { type: "audio/webm" }), factory);
    await mutateRecordingStores(factory, (_meta, audio) => audio.delete(recording.id));

    const emptyBackup = await createLocalBackup(memoryStorage(), new IDBFactory());
    await expect(previewLocalBackupFile({
      size: emptyBackup.size,
      text: () => emptyBackup.text(),
    }, factory)).rejects.toThrow("مكتبة التسجيلات الحالية غير مكتملة");
  });

  it("refuses preview when the existing audio store contains an orphan file", async () => {
    await saveRecording(recording, new Blob(["existing-audio"], { type: "audio/webm" }), factory);
    await mutateRecordingStores(factory, (meta) => meta.delete(recording.id));

    const emptyBackup = await createLocalBackup(memoryStorage(), new IDBFactory());
    await expect(previewLocalBackupFile({
      size: emptyBackup.size,
      text: () => emptyBackup.text(),
    }, factory)).rejects.toThrow("مكتبة التسجيلات الحالية غير مكتملة");
  });

  it("rejects unsupported versions and malformed audio without writing anything", async () => {
    const blob = new Blob([JSON.stringify({
      format: LOCAL_BACKUP_FORMAT,
      version: LOCAL_BACKUP_VERSION + 1,
      createdAt: "2026-11-23T10:00:00.000Z",
      localData: {
        "sakina.quran.reading.v1": null,
        "sakina.settings.v1": null,
        "sakina.memorization.review.v1": null,
        "sakina.khatma.v1": null,
        "sakina.tasbih.v1": null,
        "sakina.adhkar.progress.v1": null,
      },
      recordings: [],
    })], { type: "application/json" });
    await expect(previewLocalBackupFile({ size: blob.size, text: () => blob.text() }, factory))
      .rejects.toThrow("إصدار النسخة الاحتياطية غير مدعوم");
  });

  it("rejects impossible calendar dates in khatma and adhkar progress", async () => {
    const base = {
      format: LOCAL_BACKUP_FORMAT,
      version: LOCAL_BACKUP_VERSION,
      createdAt: "2026-11-23T10:00:00.000Z",
      localData: {
        "sakina.quran.reading.v1": null,
        "sakina.settings.v1": null,
        "sakina.memorization.review.v1": null,
        "sakina.khatma.v1": null,
        "sakina.tasbih.v1": null,
        "sakina.adhkar.progress.v1": null,
      },
      recordings: [],
    };
    const invalidKhatma = structuredClone(base);
    invalidKhatma.localData["sakina.khatma.v1"] = {
      days: 30,
      start: "2026-02-31",
      done: [],
    };
    const khatmaFile = new Blob([JSON.stringify(invalidKhatma)]);
    await expect(previewLocalBackupFile({ size: khatmaFile.size, text: () => khatmaFile.text() }, factory))
      .rejects.toThrow("بيانات الختمة غير مكتملة");

    const invalidAdhkar = structuredClone(base);
    invalidAdhkar.localData["sakina.adhkar.progress.v1"] = {
      date: "2026-02-31",
      counts: {},
    };
    const adhkarFile = new Blob([JSON.stringify(invalidAdhkar)]);
    await expect(previewLocalBackupFile({ size: adhkarFile.size, text: () => adhkarFile.text() }, factory))
      .rejects.toThrow("بيانات تاريخ متابعة الأذكار غير صالحة");
  });

  it("rejects duplicate recording IDs and incorrect decoded audio lengths", async () => {
    const storage = memoryStorage();
    await saveRecording(recording, new Blob(["audio"], { type: "audio/webm" }), factory);
    const blob = await createLocalBackup(storage, factory);
    const value = JSON.parse(await blob.text()) as Record<string, unknown>;
    const rows = value.recordings as Array<Record<string, unknown>>;
    rows.push(rows[0]!);
    const duplicate = new Blob([JSON.stringify(value)]);
    await expect(previewLocalBackupFile({ size: duplicate.size, text: () => duplicate.text() }, factory))
      .rejects.toThrow("معرفات تسجيل مكررة");

    rows.pop();
    const audio = rows[0]!.audio as Record<string, unknown>;
    audio.size = Number(audio.size) + 1;
    const malformed = new Blob([JSON.stringify(value)]);
    await expect(previewLocalBackupFile({ size: malformed.size, text: () => malformed.text() }, factory))
      .rejects.toThrow("حجم أو ترميز أحد الملفات الصوتية غير متطابق");
  });
});


describe("valid calendar dates in backup snapshots", () => {
  it("exports and previews valid khatma and adhkar dates", async () => {
    const factory = new IDBFactory();
    const storage = memoryStorage();
    storage.setItem("sakina.khatma.v1", JSON.stringify({ days: 30, start: "2026-11-26", done: [0] }));
    storage.setItem("sakina.adhkar.progress.v1", JSON.stringify({ date: "2026-11-26", counts: {} }));

    const blob = await createLocalBackup(storage, factory);
    const preview = await previewLocalBackupFile({ size: blob.size, text: () => blob.text() }, factory);

    expect(preview.completedKhatmaDays).toBe(1);
  });
});
