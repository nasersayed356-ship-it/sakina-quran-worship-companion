// @vitest-environment node
import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import {
  deleteRecording,
  getRecordingAudio,
  listRecordings,
  saveRecording,
  updateRecordingMeta,
} from "@/lib/recordings-db";
import type { RecordingMeta } from "@/lib/memorization";

const DB_NAME = "sakina.memorization.v1";
const meta: RecordingMeta = {
  id: "recording-db-test-1",
  title: "تلاوة الفاتحة",
  surah: 1,
  surahName: "الفاتحة",
  from: 1,
  to: 7,
  createdAt: "2026-12-16T10:00:00.000Z",
  durationMs: 12_500,
  mimeType: "audio/webm",
};

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("IndexedDB cleanup was blocked"));
  });
});

describe("device-local memorization recording database", () => {
  it("persists metadata and audio and restores the original audio Blob", async () => {
    const audio = new Blob(["verified-audio-payload"], { type: "audio/webm" });
    await saveRecording(meta, audio);

    const [items, restoredAudio] = await Promise.all([
      listRecordings(),
      getRecordingAudio(meta.id),
    ]);

    expect(items).toEqual([meta]);
    expect(restoredAudio).not.toBeNull();
    expect(restoredAudio?.type).toBe("audio/webm");
    expect(await restoredAudio?.text()).toBe("verified-audio-payload");
  });

  it("updates recording metadata without replacing or losing its audio", async () => {
    await saveRecording(meta, new Blob(["keep-this-audio"], { type: "audio/webm" }));

    await updateRecordingMeta({ ...meta, title: "عنوان محدّث" });

    expect((await listRecordings())[0]?.title).toBe("عنوان محدّث");
    expect(await (await getRecordingAudio(meta.id))?.text()).toBe("keep-this-audio");
  });

  it("deletes recording metadata and audio together", async () => {
    await saveRecording(meta, new Blob(["delete-together"], { type: "audio/webm" }));

    await deleteRecording(meta.id);

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });

  it("rejects an empty audio Blob instead of saving an unusable recording", async () => {
    await expect(saveRecording(meta, new Blob([], { type: "audio/webm" }))).rejects.toThrow();

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });

  it("rejects invalid Quran ranges before writing recording data", async () => {
    const invalid = { ...meta, surah: 115 } as RecordingMeta;

    await expect(saveRecording(invalid, new Blob(["must-not-save"]))).rejects.toThrow();

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });
});
