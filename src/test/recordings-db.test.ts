import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendRecordingDraftChunk,
  completeRecordingDraft,
  createRecordingDraft,
  deleteRecording,
  discardRecordingDraft,
  getRecordingAudio,
  getRecordingDraftAudio,
  listRecordingDrafts,
  listRecordings,
  saveRecording,
  updateRecordingMeta,
} from "@/lib/recordings-db";
import type { RecordingMeta } from "@/lib/memorization";

const DB_NAME = "sakina.memorization.v1";

const meta: RecordingMeta = {
  id: "recording-test-1",
  title: "تلاوة الفاتحة",
  surah: 1,
  surahName: "الفاتحة",
  from: 1,
  to: 7,
  createdAt: "2026-11-30T12:00:00.000Z",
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

describe("local memorization recording database", () => {
  it("persists metadata and audio together and restores the original audio blob", async () => {
    const audio = new Blob(["verified-audio-payload"], { type: "audio/webm" });

    await saveRecording(meta, audio);

    const [items, restoredAudio] = await Promise.all([
      listRecordings(),
      getRecordingAudio(meta.id),
    ]);

    expect(items).toHaveLength(1);
    expect(items[0]).toEqual(meta);
    expect(restoredAudio).not.toBeNull();
    expect(restoredAudio?.type).toBe("audio/webm");
    expect(await restoredAudio?.text()).toBe("verified-audio-payload");
  });

  it("updates metadata without replacing or losing the stored audio", async () => {
    const audio = new Blob(["keep-this-audio"], { type: "audio/webm" });
    await saveRecording(meta, audio);

    await updateRecordingMeta({ ...meta, title: "عنوان محدّث" });

    expect((await listRecordings())[0]?.title).toBe("عنوان محدّث");
    expect(await (await getRecordingAudio(meta.id))?.text()).toBe("keep-this-audio");
  });

  it("deletes metadata and audio as one database operation", async () => {
    await saveRecording(meta, new Blob(["delete-together"], { type: "audio/webm" }));

    await deleteRecording(meta.id);

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });

  it("rejects an empty audio blob instead of storing an unusable recording", async () => {
    await expect(saveRecording(meta, new Blob([], { type: "audio/webm" }))).rejects.toThrow();

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });

  it("upgrades a version-1 database without losing existing completed recordings", async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("meta", { keyPath: "id" });
        request.result.createObjectStore("audio");
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["meta", "audio"], "readwrite");
        tx.objectStore("meta").put(meta);
        tx.objectStore("audio").put(new Blob(["legacy-audio"], { type: "audio/webm" }), meta.id);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });

    expect((await listRecordings()).map((item) => item.id)).toEqual([meta.id]);
    expect(await (await getRecordingAudio(meta.id))?.text()).toBe("legacy-audio");
    expect(await listRecordingDrafts()).toEqual([]);
  });

  it("does not write orphan chunks when the draft descriptor does not exist", async () => {
    await expect(appendRecordingDraftChunk("missing-draft", 0, new Blob(["orphan"]))).rejects.toThrow();
    expect(await getRecordingDraftAudio("missing-draft")).toBeNull();
    expect(await listRecordingDrafts()).toEqual([]);
  });

  it("restores a crash-interrupted draft from ordered IndexedDB chunks", async () => {
    const draft = {
      id: "draft-recovery-1",
      surah: 1,
      surahName: "الفاتحة",
      from: 1,
      to: 7,
      startedAt: "2026-11-30T12:00:00.000Z",
      mimeType: "audio/webm",
    };
    await createRecordingDraft(draft);
    await appendRecordingDraftChunk(draft.id, 0, new Blob(["first-"]));
    await appendRecordingDraftChunk(draft.id, 1, new Blob(["second"]));

    expect(await listRecordingDrafts()).toEqual([draft]);
    expect(await (await getRecordingDraftAudio(draft.id))?.text()).toBe("first-second");
  });

  it("infers the recovered audio MIME type from its first saved chunk when metadata omits it", async () => {
    const draft = {
      id: "draft-mime-fallback-1",
      surah: 1,
      surahName: "الفاتحة",
      from: 1,
      to: 7,
      startedAt: "2026-11-30T12:00:00.000Z",
      mimeType: "",
    };
    await createRecordingDraft(draft);
    await appendRecordingDraftChunk(draft.id, 0, new Blob(["audio"], { type: "audio/mp4" }));

    const recovered = await getRecordingDraftAudio(draft.id);
    expect(recovered?.type).toBe("audio/mp4");
  });

  it("refuses draft recovery when a chunk sequence has a gap", async () => {
    const draft = {
      id: "draft-gap-1",
      surah: 1,
      surahName: "الفاتحة",
      from: 1,
      to: 7,
      startedAt: "2026-11-30T12:00:00.000Z",
      mimeType: "audio/webm",
    };
    await createRecordingDraft(draft);
    await appendRecordingDraftChunk(draft.id, 0, new Blob(["first-"]));
    await appendRecordingDraftChunk(draft.id, 2, new Blob(["third"]));

    expect(await getRecordingDraftAudio(draft.id)).toBeNull();
  });

  it("promotes a recovered draft atomically into the completed recordings library", async () => {
    const draft = {
      id: "draft-promote-1",
      surah: 1,
      surahName: "الفاتحة",
      from: 1,
      to: 7,
      startedAt: "2026-11-30T12:00:00.000Z",
      mimeType: "audio/webm",
    };
    await createRecordingDraft(draft);
    await appendRecordingDraftChunk(draft.id, 0, new Blob(["recovered-audio"], { type: "audio/webm" }));
    const recovered = await getRecordingDraftAudio(draft.id);
    expect(recovered).not.toBeNull();

    await completeRecordingDraft({
      ...meta,
      id: draft.id,
      createdAt: draft.startedAt,
      durationMs: 1500,
    }, recovered!);

    expect((await listRecordings()).map((item) => item.id)).toEqual([draft.id]);
    expect(await (await getRecordingAudio(draft.id))?.text()).toBe("recovered-audio");
    expect(await listRecordingDrafts()).toEqual([]);
    expect(await getRecordingDraftAudio(draft.id)).toBeNull();
  });

  it("discards a draft and every staged audio chunk", async () => {
    const draft = {
      id: "draft-discard-1",
      surah: 1,
      surahName: "الفاتحة",
      from: 1,
      to: 7,
      startedAt: "2026-11-30T12:00:00.000Z",
      mimeType: "audio/webm",
    };
    await createRecordingDraft(draft);
    await appendRecordingDraftChunk(draft.id, 0, new Blob(["temporary"]));

    await discardRecordingDraft(draft.id);

    expect(await listRecordingDrafts()).toEqual([]);
    expect(await getRecordingDraftAudio(draft.id)).toBeNull();
  });

  it("rejects invalid metadata before creating or writing a recording", async () => {
    const invalid = { ...meta, surah: 115 } as RecordingMeta;

    await expect(saveRecording(invalid, new Blob(["must-not-save"]))).rejects.toThrow();

    expect(await listRecordings()).toEqual([]);
    expect(await getRecordingAudio(meta.id)).toBeNull();
  });
});
