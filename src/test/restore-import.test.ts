// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createLocalBackup, previewLocalBackupFile } from "@/lib/backup";
import { getRecordingAudio, listRecordings, saveRecording, type RecordingMeta } from "@/lib/recordings-db";
import { hasPendingLocalRestoreJournal, recoverPendingLocalRestore } from "@/lib/restore-journal";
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

function failFirstRecordingWrite(
  factory: IDBFactory,
  abortOnAudioId?: string,
  targetStore: "meta" | "audio" = "audio",
): IDBFactory {
  let shouldFail = true;
  return {
    open(name: string, version?: number) {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property === "result" && name === "sakina.memorization.v1") {
            const database = target.result;
            return new Proxy(database, {
              get(db, dbProperty) {
                if (dbProperty === "transaction") {
                  return (storeNames: string | string[], mode?: IDBTransactionMode) => {
                    const tx = db.transaction(storeNames, mode);
                    if (!shouldFail || mode !== "readwrite" || !Array.isArray(storeNames) ||
                        !storeNames.includes("meta") || !storeNames.includes("audio")) return tx;
                    return new Proxy(tx, {
                      get(transaction, txProperty) {
                        if (txProperty === "objectStore") {
                          return (storeName: string) => {
                            const store = transaction.objectStore(storeName);
                            return new Proxy(store, {
                              get(objectStore, storeProperty) {
                                const value = Reflect.get(objectStore, storeProperty, objectStore);
                                if (storeName === targetStore && storeProperty === "put" && typeof value === "function") {
                                  return (...args: unknown[]) => {
                                    const result = Reflect.apply(value, objectStore, args);
                                    const writeId = targetStore === "meta"
                                      ? (args[0] as { id?: string } | undefined)?.id
                                      : args[1];
                                    if (shouldFail && (!abortOnAudioId || writeId === abortOnAudioId)) {
                                      shouldFail = false;
                                      transaction.abort();
                                    }
                                    return result;
                                  };
                                }
                                return typeof value === "function" ? value.bind(objectStore) : value;
                              },
                            });
                          };
                        }
                        const value = Reflect.get(transaction, txProperty, transaction);
                        return typeof value === "function" ? value.bind(transaction) : value;
                      },
                    });
                  };
                }
                const value = Reflect.get(db, dbProperty, db);
                return typeof value === "function" ? value.bind(db) : value;
              },
            });
          }
          const value = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    },
    deleteDatabase: factory.deleteDatabase.bind(factory),
    cmp: factory.cmp.bind(factory),
  } as IDBFactory;
}

function failRecordingRequestOnce(
  factory: IDBFactory,
  targetStore: "meta" | "audio",
): { factory: IDBFactory; observedError: () => boolean } {
  let shouldFail = true;
  let requestErrorObserved = false;
  const failingFactory = {
    open(name: string, version?: number) {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property === "result" && name === "sakina.memorization.v1") {
            const database = target.result;
            return new Proxy(database, {
              get(db, dbProperty) {
                if (dbProperty === "transaction") {
                  return (storeNames: string | string[], mode?: IDBTransactionMode) => {
                    const tx = db.transaction(storeNames, mode);
                    if (mode !== "readwrite" || !Array.isArray(storeNames) ||
                        !storeNames.includes("meta") || !storeNames.includes("audio")) return tx;
                    return new Proxy(tx, {
                      get(transaction, txProperty) {
                        if (txProperty === "objectStore") {
                          return (storeName: string) => {
                            const store = transaction.objectStore(storeName);
                            return new Proxy(store, {
                              get(objectStore, storeProperty) {
                                const value = Reflect.get(objectStore, storeProperty, objectStore);
                                if (shouldFail && storeName === targetStore && storeProperty === "put" && typeof value === "function") {
                                  return (...args: unknown[]) => {
                                    shouldFail = false;
                                    const add = objectStore.add;
                                    const injectedValue = storeName === "meta" ? { id: "request-error-injected" } : args[0];
                                    const injectedKey = storeName === "meta" ? undefined : "request-error-injected";
                                    if (injectedKey === undefined) Reflect.apply(add, objectStore, [injectedValue]);
                                    else Reflect.apply(add, objectStore, [injectedValue, injectedKey]);
                                    const failedRequest = injectedKey === undefined
                                      ? Reflect.apply(add, objectStore, [injectedValue])
                                      : Reflect.apply(add, objectStore, [injectedValue, injectedKey]);
                                    failedRequest.addEventListener("error", () => { requestErrorObserved = true; }, { once: true });
                                    return failedRequest;
                                  };
                                }
                                return typeof value === "function" ? value.bind(objectStore) : value;
                              },
                            });
                          };
                        }
                        const value = Reflect.get(transaction, txProperty, transaction);
                        return typeof value === "function" ? value.bind(transaction) : value;
                      },
                    });
                  };
                }
                const value = Reflect.get(db, dbProperty, db);
                return typeof value === "function" ? value.bind(db) : value;
              },
            });
          }
          const value = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    },
    deleteDatabase: factory.deleteDatabase.bind(factory),
    cmp: factory.cmp.bind(factory),
  } as IDBFactory;
  return { factory: failingFactory, observedError: () => requestErrorObserved };
}

function abortAfterRecordingMutation(
  factory: IDBFactory,
  targetStore: "meta" | "audio",
  targetMethod: "clear" | "put",
): IDBFactory {
  let shouldAbort = true;
  return {
    open(name: string, version?: number) {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property === "result" && name === "sakina.memorization.v1") {
            const database = target.result;
            return new Proxy(database, {
              get(db, dbProperty) {
                if (dbProperty === "transaction") {
                  return (storeNames: string | string[], mode?: IDBTransactionMode) => {
                    const tx = db.transaction(storeNames, mode);
                    if (mode !== "readwrite" || !Array.isArray(storeNames) ||
                        !storeNames.includes("meta") || !storeNames.includes("audio")) return tx;
                    return new Proxy(tx, {
                      get(transaction, txProperty) {
                        if (txProperty === "objectStore") {
                          return (storeName: string) => {
                            const store = transaction.objectStore(storeName);
                            return new Proxy(store, {
                              get(objectStore, storeProperty) {
                                const value = Reflect.get(objectStore, storeProperty, objectStore);
                                if (shouldAbort && storeName === targetStore &&
                                    storeProperty === targetMethod && typeof value === "function") {
                                  return (...args: unknown[]) => {
                                    const request = Reflect.apply(value, objectStore, args);
                                    shouldAbort = false;
                                    queueMicrotask(() => transaction.abort());
                                    return request;
                                  };
                                }
                                return typeof value === "function" ? value.bind(objectStore) : value;
                              },
                            });
                          };
                        }
                        const value = Reflect.get(transaction, txProperty, transaction);
                        return typeof value === "function" ? value.bind(transaction) : value;
                      },
                    });
                  };
                }
                const value = Reflect.get(db, dbProperty, db);
                return typeof value === "function" ? value.bind(db) : value;
              },
            });
          }
          const value = Reflect.get(target, property, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    },
    deleteDatabase: factory.deleteDatabase.bind(factory),
    cmp: factory.cmp.bind(factory),
  } as IDBFactory;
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

  it("keeps backup preview strictly read-only for local data, recordings and recovery journal", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("preview-incoming", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    targetStorage.setItem("sakina.custom.user-note", "يجب أن يبقى كما هو");
    await saveRecording(meta("preview-existing", "تسجيل الجهاز"), new Blob(["device-audio"], { type: "audio/webm" }), targetFactory);

    const preview = await previewLocalBackupFile(fileFrom(backup), targetFactory);

    expect(preview.recordings).toBe(1);
    expect(preview.existingRecordingConflicts).toBe(0);
    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
    expect(targetStorage.getItem("sakina.custom.user-note")).toBe("يجب أن يبقى كما هو");
    await expect(listRecordings(targetFactory)).resolves.toEqual([meta("preview-existing", "تسجيل الجهاز")]);
    await expect((await getRecordingAudio("preview-existing", targetFactory))?.text()).resolves.toBe("device-audio");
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
    expect(rows.find((item) => item.id === "shared-id")).toEqual(meta("shared-id", "تسجيل الجهاز الأحدث"));
    expect(rows.find((item) => item.id === "device-only")).toEqual(meta("device-only", "تسجيل محلي"));
    await expect((await getRecordingAudio("shared-id", targetFactory))?.text()).resolves.toBe("device-audio");
    await expect((await getRecordingAudio("device-only", targetFactory))?.text()).resolves.toBe("device-only-audio");
    await expect((await getRecordingAudio("new-id", targetFactory))?.text()).resolves.toBe("new-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it.each(["meta", "audio"] as const)(
    "rolls back a preserve-existing merge when the %s write fails, then succeeds on retry",
    async (failedStore) => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("shared-id", "نسخة النسخ الاحتياطي"), new Blob(["backup-conflict"], { type: "audio/webm" }), sourceFactory);
    await saveRecording(meta("incoming-id", "تسجيل وارد"), new Blob(["incoming-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(meta("shared-id", "تسجيل الجهاز الأحدث"), new Blob(["device-audio"], { type: "audio/webm" }), targetFactory);
    await saveRecording(meta("device-only", "تسجيل محلي"), new Blob(["device-only-audio"], { type: "audio/webm" }), targetFactory);

    await expect(restoreLocalBackupFile(
      fileFrom(backup),
      "preserve-existing-recordings",
      targetStorage,
      failFirstRecordingWrite(targetFactory, "incoming-id", failedStore),
    )).rejects.toThrow();

    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
    const rows = await listRecordings(targetFactory);
    expect(rows.map((item) => item.id).sort()).toEqual(["device-only", "shared-id"]);
    expect(rows.find((item) => item.id === "shared-id")).toEqual(meta("shared-id", "تسجيل الجهاز الأحدث"));
    expect(rows.find((item) => item.id === "device-only")).toEqual(meta("device-only", "تسجيل محلي"));
    await expect((await getRecordingAudio("shared-id", targetFactory))?.text()).resolves.toBe("device-audio");
    await expect((await getRecordingAudio("device-only", targetFactory))?.text()).resolves.toBe("device-only-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);

    const retry = await restoreLocalBackupFile(
      fileFrom(backup),
      "preserve-existing-recordings",
      targetStorage,
      targetFactory,
    );
    expect(retry.importedRecordings).toBe(1);
    expect(retry.skippedConflicts).toBe(1);
    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"dark"');
    const retriedRows = await listRecordings(targetFactory);
    expect(retriedRows.map((item) => item.id).sort()).toEqual(["device-only", "incoming-id", "shared-id"]);
    expect(retriedRows.find((item) => item.id === "shared-id")).toEqual(meta("shared-id", "تسجيل الجهاز الأحدث"));
    expect(retriedRows.find((item) => item.id === "device-only")).toEqual(meta("device-only", "تسجيل محلي"));
    await expect((await getRecordingAudio("shared-id", targetFactory))?.text()).resolves.toBe("device-audio");
    await expect((await getRecordingAudio("device-only", targetFactory))?.text()).resolves.toBe("device-only-audio");
    await expect((await getRecordingAudio("incoming-id", targetFactory))?.text()).resolves.toBe("incoming-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
    },
  );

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

  it("rolls back a failed IndexedDB replacement transaction", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("incoming-1", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(meta("old-1", "تسجيل الجهاز"), new Blob(["old-audio"], { type: "audio/webm" }), targetFactory);

    await expect(restoreLocalBackupFile(
      fileFrom(backup),
      "replace-recordings",
      targetStorage,
      failFirstRecordingWrite(targetFactory),
    )).rejects.toThrow("معاملة مكتبة التسجيلات");

    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
    await expect(listRecordings(targetFactory)).resolves.toEqual([meta("old-1", "تسجيل الجهاز")]);
    await expect((await getRecordingAudio("old-1", targetFactory))?.text()).resolves.toBe("old-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it.each(["meta", "audio"] as const)(
    "rolls back after a real %s IndexedDB put request error",
    async (store) => {
      const sourceStorage = memoryStorage();
      sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
      await saveRecording(meta("incoming-request-error", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
      const backup = await createLocalBackup(sourceStorage, sourceFactory);

      const targetStorage = memoryStorage();
      targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
      await saveRecording(meta("existing-request-error", "تسجيل الجهاز"), new Blob(["existing-audio"], { type: "audio/webm" }), targetFactory);
      const injected = failRecordingRequestOnce(targetFactory, store);

      await expect(restoreLocalBackupFile(fileFrom(backup), "replace-recordings", targetStorage, injected.factory))
        .rejects.toThrow();
      expect(injected.observedError()).toBe(true);
      expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
      await expect(listRecordings(targetFactory)).resolves.toEqual([meta("existing-request-error", "تسجيل الجهاز")]);
      await expect((await getRecordingAudio("existing-request-error", targetFactory))?.text()).resolves.toBe("existing-audio");
      expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
    },
  );

  it.each([
    ["metadata clear", "meta", "clear"],
    ["audio clear", "audio", "clear"],
    ["metadata put", "meta", "put"],
    ["audio put", "audio", "put"],
  ] as const)("rolls back when the %s request boundary aborts the IndexedDB replacement", async (_label, store, method) => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(meta("incoming-1", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }), sourceFactory);
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    targetStorage.setItem("sakina.quran.reading.v1", JSON.stringify({ previous: true }));
    await saveRecording(meta("old-1", "تسجيل الجهاز"), new Blob(["old-audio"], { type: "audio/webm" }), targetFactory);

    await expect(restoreLocalBackupFile(
      fileFrom(backup),
      "replace-recordings",
      targetStorage,
      abortAfterRecordingMutation(targetFactory, store, method),
    )).rejects.toThrow("معاملة مكتبة التسجيلات");

    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
    expect(targetStorage.getItem("sakina.quran.reading.v1")).toContain('"previous":true');
    await expect(listRecordings(targetFactory)).resolves.toEqual([meta("old-1", "تسجيل الجهاز")]);
    await expect((await getRecordingAudio("old-1", targetFactory))?.text()).resolves.toBe("old-audio");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it("retains the journal if automatic rollback fails and startup recovery can retry", async () => {
    const sourceStorage = memoryStorage();
    sourceStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    const backup = await createLocalBackup(sourceStorage, sourceFactory);

    const targetStorage = memoryStorage();
    targetStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    const failingStorage = {
      getItem: targetStorage.getItem.bind(targetStorage),
      removeItem: targetStorage.removeItem.bind(targetStorage),
      setItem: () => { throw new Error("persistent storage failure"); },
    } as unknown as Storage;

    await expect(restoreLocalBackupFile(fileFrom(backup), "replace-recordings", failingStorage, targetFactory))
      .rejects.toThrow("احتُفظ بسجل الحماية");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(true);

    await expect(recoverPendingLocalRestore(targetStorage, targetFactory)).resolves.toBe(true);
    expect(targetStorage.getItem("sakina.settings.v1")).toContain('"light"');
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });

  it("rejects an unknown conflict policy before creating a rollback journal", async () => {
    const empty = new Blob(["{}"], { type: "application/json" });
    await expect(restoreLocalBackupFile(fileFrom(empty), "ambiguous" as never, memoryStorage(), targetFactory))
      .rejects.toThrow("اختيار سياسة واضحة");
    expect(await hasPendingLocalRestoreJournal(targetFactory)).toBe(false);
  });
});
