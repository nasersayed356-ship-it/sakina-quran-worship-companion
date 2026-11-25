// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createLocalBackup } from "@/lib/backup";
import { getRecordingAudio, listRecordings, saveRecording, type RecordingMeta } from "@/lib/recordings-db";
import { hasPendingLocalRestoreJournal } from "@/lib/restore-journal";
import { restoreLocalBackupFile } from "@/lib/restore-import";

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

function fileFrom(blob: Blob): Pick<File, "size" | "text"> {
  return { size: blob.size, text: () => blob.text() };
}

function meta(id: string, title: string): RecordingMeta {
  return {
    id,
    title,
    surah: 1,
    surahName: "الفاتحة",
    from: 1,
    to: 7,
    createdAt: "2026-11-23T10:00:00.000Z",
    durationMs: 5000,
    mimeType: "audio/webm",
  };
}

describe("journal-protected local backup restore engine", () => {
  let sourceFactory: IDBFactory;
  let targetFactory: IDBFactory;

  beforeEach(() => {
    sourceFactory = new IDBFactory();
    targetFactory = new IDBFactory();
  });

  it("replaces allowlisted local data and recordings, then verifies and commits the journal", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("incoming-1", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    targetStorage.setItem("sakina.quran.reading.v1", JSON.stringify({ old: true }));
    await saveRecording(meta("old-1", "تسجيل الجهاز"), new Blob(["old-audio"], { type: "audio/webm" }), targetFactory);

    const result = await restoreLocalBackupFile(fileFrom(backup), "replace-recordings", targetStorage, targetFactory);

    expect(result.importedRecordings).toBe(1);
    expect(result.skippedConflicts).toBe(0);
    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"dark"');
    expect(targetStorage.getItem("sakina.quran.reading.v1")).toBeNull();
    await expect(listRecordings(targetFactory)).resolves.toEqual([meta("incoming-1", "تسجيل النسخة")]);
    await expect((await getRecordingAudio("incoming-1", targetFactory))?.text()).resolves.toBe("backup-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it("preserves current recordings on ID conflicts and adds non-conflicting backup recordings", async () => {
    const sourceStorage = memoryStorage();
    await saveRecording(meta("shared-id", "نسخة قديمة"), new Blob(["backup-conflict"], { type: "audio/webm" }), sourceFactory);
    await saveRecording(meta("new-id", "تسجيل جديد"), new Blob(["new-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    await saveRecording(meta("shared-id", "تسجيل الجهاز الأحدث"), new Blob(["device-audio"], { type: "audio/webm" }), targetFactory);
    await saveRecording(meta("device-only", "تسجيل محلي"), new Blob(["device-only-audio"], { type: "audio/webm" }), targetFactory);

    const result = await restoreLocalBackupFile(fileFrom(backup), "preserve-existing-recordings", targetStorage, targetFactory);

    expect(result.importedRecordings).toBe(1);
    expect(result.skippedConflicts).toBe(1);
    const rows = await listRecordings(targetFactory);
    expect(rows.map((item) => item.id).sort()).toEqual(["device-only", "new-id", "shared-id"]);
    await expect((await getRecordingAudio("shared-id", targetFactory))?.text()).resolves.toBe("device-audio");
    await expect((await getRecordingAudio("new-id", targetFactory))?.text()).resolves.toBe("new-audio");
  });

  it("rolls back partial localStorage writes when a restore write fails", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("incoming-1", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const backing = memoryStorage();
    backing.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    backing.setItem("sakina.quran.reading.v1", JSON.stringify({ last: { surah: 1, ayah: 2 }, bookmarks: [] }));
    await saveRecording(meta("old-1", "تسجيل الجهاز"), new Blob(["old-audio"], { type: "audio/webm" }), targetFactory);
    let writes = 0;
    let failed = false;
    const unstableStorage = {
      getItem: backing.getItem.bind(backing),
      removeItem: backing.removeItem.bind(backing),
      setItem: (key: string, value: string) => {
        writes += 1;
        if (!failed && writes === 1) {
          failed = true;
          throw new Error("simulated storage quota failure");
        }
        backing.setItem(key, value);
      },
    } as unknown as Storage;

    await expect(restoreLocalBackupFile(fileFrom(backup), "replace-recordings", unstableStorage, targetFactory))
      .rejects.toThrow("simulated storage quota failure");

    expect(backing.getItem("sakina.settings.v1")).toContain('"light"');
    expect(backing.getItem("sakina.quran.reading.v1")).toContain('"surah":1');
    await expect(listRecordings(targetFactory)).resolves.toEqual([meta("old-1", "تسجيل الجهاز")]);
    await expect((await getRecordingAudio("old-1", targetFactory))?.text()).resolves.toBe("old-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it("rejects an unknown conflict policy before creating a rollback journal", async () => {
    const empty = new Blob(["{}"], { type: "application/json" });
    await expect(restoreLocalBackupFile(fileFrom(empty), "ambiguous" as never, memoryStorage(), targetFactory))
      .rejects.toThrow("اختيار سياسة واضحة");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });
});
