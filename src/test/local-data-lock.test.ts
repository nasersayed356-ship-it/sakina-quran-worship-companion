// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { withLocalDataRestoreLock, withLocalDataWriteLock } from "@/lib/local-data-lock";
import { saveAdhkarProgress } from "@/lib/adhkar";
import { saveReviewList } from "@/lib/memorization";
import { emptyReading, saveReading } from "@/lib/quran-storage";
import { defaultSettings, saveSettings } from "@/lib/settings";
import { saveKhatma, saveTasbih } from "@/lib/worship";
import { deleteRecording, saveRecording, updateRecordingMeta } from "@/lib/recordings-db";

afterEach(() => vi.unstubAllGlobals());

describe("local data write coordination", () => {
  it("serializes non-browser write operations through the shared in-process queue", async () => {
    vi.stubGlobal("navigator", undefined);
    const events: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });

    const first = withLocalDataWriteLock(async () => {
      events.push("first:start");
      await firstGate;
      events.push("first:end");
    });
    const second = withLocalDataWriteLock(async () => {
      events.push("second:start");
      events.push("second:end");
    });

    await Promise.resolve();
    expect(events).toEqual(["first:start"]);
    releaseFirst();
    await Promise.all([first, second]);
    expect(events).toEqual(["first:start", "first:end", "second:start", "second:end"]);
  });

  it("releases the queue after a failed write so later writes can proceed", async () => {
    vi.stubGlobal("navigator", undefined);
    await expect(withLocalDataWriteLock(async () => {
      throw new Error("simulated write failure");
    })).rejects.toThrow("simulated write failure");

    const result = await withLocalDataWriteLock(() => "next write completed");
    expect(result).toBe("next write completed");
  });

  it("routes every localStorage and recording writer plus restore through one exclusive browser lock", async () => {
    let tail: Promise<void> = Promise.resolve();
    let active = 0;
    let maximumActive = 0;
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const requests: Array<{ name: string; mode: string }> = [];
    const locks = {
      request: (name: string, options: { mode: string }, callback: () => unknown) => {
        requests.push({ name, mode: options.mode });
        const isFirst = requests.length === 1;
        const run = tail.then(async () => {
          active += 1;
          maximumActive = Math.max(maximumActive, active);
          try {
            if (isFirst) await firstGate;
            return await callback();
          } finally {
            active -= 1;
          }
        });
        tail = run.then(() => undefined, () => undefined);
        return run;
      },
    };
    vi.stubGlobal("navigator", { locks });

    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    };
    const factory = new IDBFactory();
    const recording = { id: "lock-recording", title: "تسجيل اختبار", surah: 1, surahName: "الفاتحة", from: 1, to: 1, createdAt: "2026-11-23T10:00:00.000Z", durationMs: 1000, mimeType: "audio/webm" };
    const tasks = [
      saveReading(storage, emptyReading),
      withLocalDataRestoreLock(async () => "restore completed"),
      saveSettings(storage, defaultSettings),
      saveReviewList(storage, []),
      saveKhatma(storage, { days: 30, start: "2026-11-23", done: [] }),
      saveTasbih(storage, { subhan: 1 }),
      saveAdhkarProgress(storage, "2026-11-23", {}),
      saveRecording(recording, new Blob(["audio"], { type: "audio/webm" }), factory),
      updateRecordingMeta({ ...recording, title: "اسم محدّث" }, factory),
      deleteRecording(recording.id, factory),
    ];

    await Promise.resolve();
    expect(requests).toHaveLength(10);
    expect(active).toBe(1);
    releaseFirst();
    const results = await Promise.all(tasks);

    expect(results[0]).toBe(true);
    expect(results[1]).toBe("restore completed");
    expect(results.slice(2, 7)).toEqual([true, true, true, true, true]);
    expect(results.slice(7)).toEqual([undefined, undefined, undefined]);
    expect(requests.every((request) => request.name === "sakina-local-restore-v1" && request.mode === "exclusive")).toBe(true);
    expect(maximumActive).toBe(1);
  });
  it("keeps normal writes available but fails closed for restore without Web Locks", async () => {
    vi.stubGlobal("navigator", undefined);
    vi.stubGlobal("window", { dispatchEvent: () => true });
    const storage = { setItem: () => undefined };
    expect(await saveReading(storage, emptyReading)).toBe(true);
    await expect(withLocalDataRestoreLock(async () => undefined)).rejects.toThrow("لا يدعم قفل الاستعادة الآمن");
  });

  it("reports a denied browser lock as a failed local save without an unhandled rejection", async () => {
    vi.stubGlobal("navigator", { locks: { request: () => Promise.reject(new Error("lock denied")) } });
    const storage = { setItem: () => undefined };
    expect(await saveReading(storage, emptyReading)).toBe(false);
  });

});
