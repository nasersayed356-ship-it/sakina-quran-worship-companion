// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { getRecordingAudio, listRecordings, saveRecording, type RecordingMeta } from "@/lib/recordings-db";
import {
  hasPendingLocalRestoreJournal,
  prepareLocalRestoreJournal,
  recoverPendingLocalRestore,
} from "@/lib/restore-journal";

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

async function mutateJournal(
  factory: IDBFactory,
  mutate: (snapshot: Record<string, unknown>, audioStore: IDBObjectStore) => void,
): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.restore-journal.v1", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction(["snapshot", "audio"], "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    const request = tx.objectStore("snapshot").get("active");
    request.onsuccess = () => {
      const snapshot = request.result as Record<string, unknown>;
      mutate(snapshot, tx.objectStore("audio"));
      tx.objectStore("snapshot").put(snapshot);
    };
    await done;
  } finally {
    db.close();
  }
}

function failRecordingMutation(
  factory: IDBFactory,
  targetStore: "meta" | "audio",
  targetMethod: "clear" | "put",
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
                                if (shouldFail && storeName === targetStore && storeProperty === targetMethod && typeof value === "function") {
                                  return (...args: unknown[]) => {
                                    const request = Reflect.apply(value, objectStore, args);
                                    shouldFail = false;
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
    deleteDatabase(name: string) {
      return factory.deleteDatabase(name);
    },
    cmp(first: IDBValidKey, second: IDBValidKey) {
      return factory.cmp(first, second);
    },
  } as IDBFactory;
}

function failJournalPutRequestOnce(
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

function failJournalDeletionOnce(factory: IDBFactory): IDBFactory {
  let shouldFail = true;
  return {
    open: factory.open.bind(factory),
    deleteDatabase(name: string) {
      if (name !== "sakina.restore-journal.v1" || !shouldFail) return factory.deleteDatabase(name);
      shouldFail = false;
      const failedRequest = {
        error: new Error("simulated journal delete failure"),
        set onsuccess(_handler: unknown) {},
        set onblocked(_handler: unknown) {},
        set onerror(handler: unknown) {
          if (typeof handler === "function") {
            queueMicrotask(() => (handler as (event: Event) => void)(new Event("error")));
          }
        },
      };
      return failedRequest as unknown as IDBOpenDBRequest;
    },
    cmp: factory.cmp.bind(factory),
  } as IDBFactory;
}

async function createOrphanJournalAudio(factory: IDBFactory): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.restore-journal.v1", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("snapshot")) {
        request.result.createObjectStore("snapshot", { keyPath: "id" });
      }
      if (!request.result.objectStoreNames.contains("audio")) {
        request.result.createObjectStore("audio");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction("audio", "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    tx.objectStore("audio").put(new Blob(["orphan"], { type: "audio/webm" }), "orphan-audio-id");
    await done;
  } finally {
    db.close();
  }
}

async function listJournalAudioKeys(factory: IDBFactory): Promise<IDBValidKey[]> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.restore-journal.v1", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction("audio", "readonly");
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    const keys = await new Promise<IDBValidKey[]>((resolve, reject) => {
      const request = tx.objectStore("audio").getAllKeys();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await done;
    return keys;
  } finally {
    db.close();
  }
}

async function removeRecordingAudio(factory: IDBFactory, id: string): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.memorization.v1", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction("audio", "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    tx.objectStore("audio").delete(id);
    await done;
  } finally {
    db.close();
  }
}

const original: RecordingMeta = {
  id: "journal-recording-original",
  title: "التسجيل الأصلي",
  surah: 1,
  surahName: "الفاتحة",
  from: 1,
  to: 7,
  createdAt: "2026-11-23T10:00:00.000Z",
  durationMs: 5000,
  mimeType: "audio/webm",
};

const replacement: RecordingMeta = {
  ...original,
  id: "journal-recording-replacement",
  title: "تسجيل بديل",
  createdAt: "2026-11-23T11:00:00.000Z",
};

async function seedLegacyBlobRecording(factory: IDBFactory, meta: RecordingMeta, audio: Blob): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("sakina.memorization.v1", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("meta")) request.result.createObjectStore("meta", { keyPath: "id" });
      if (!request.result.objectStoreNames.contains("audio")) request.result.createObjectStore("audio");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const tx = db.transaction(["meta", "audio"], "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    tx.objectStore("meta").put(meta);
    tx.objectStore("audio").put(audio, meta.id);
    await done;
  } finally {
    db.close();
  }
}

describe("crash-recoverable local restore journal", () => {
  let factory: IDBFactory;
  beforeEach(() => {
    factory = new IDBFactory();
  });

  it("restores the complete previous localStorage and recording state", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.quran.reading.v1", JSON.stringify({ last: { surah: 1, ayah: 3 }, bookmarks: [] }));
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    storage.setItem("unrelated.preference", "keep-me");
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);

    await prepareLocalRestoreJournal(storage, factory);
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);

    storage.setItem("sakina.quran.reading.v1", JSON.stringify({ last: { surah: 2, ayah: 4 }, bookmarks: [] }));
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(replacement, new Blob(["replacement-audio"], { type: "audio/webm" }), factory);

    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.quran.reading.v1")).toContain('"surah":1');
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
    expect(storage.getItem("unrelated.preference")).toBe("keep-me");
    await expect(listRecordings(factory)).resolves.toEqual([original]);
    const restoredAudio = await getRecordingAudio(original.id, factory);
    expect(await restoredAudio?.text()).toBe("original-audio");
    await expect(getRecordingAudio(replacement.id, factory)).resolves.toBeNull();
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("keeps the journal when post-restore read-back verification detects changed local data", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await prepareLocalRestoreJournal(storage, factory);

    const tamperingStorage = {
      getItem: storage.getItem.bind(storage),
      removeItem: storage.removeItem.bind(storage),
      setItem: (key: string, value: string) => {
        storage.setItem(key, key === "sakina.settings.v1" ? JSON.stringify({ theme: "corrupted" }) : value);
      },
    } as unknown as Storage;

    await expect(recoverPendingLocalRestore(tamperingStorage, factory))
      .rejects.toThrow("فشل التحقق من بيانات الاستعادة");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain("corrupted");

    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain("dark");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("keeps the journal when rollback storage writes fail and can retry safely", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await prepareLocalRestoreJournal(storage, factory);

    const failingStorage = {
      getItem: storage.getItem.bind(storage),
      removeItem: storage.removeItem.bind(storage),
      setItem: () => { throw new Error("quota"); },
    } as unknown as Storage;

    await expect(recoverPendingLocalRestore(failingStorage, factory)).rejects.toThrow("quota");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });


  it("recovers after interruption between allowlisted localStorage writes", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.quran.reading.v1", JSON.stringify({ last: { surah: 1, ayah: 2 }, bookmarks: [] }));
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await prepareLocalRestoreJournal(storage, factory);

    storage.setItem("sakina.quran.reading.v1", JSON.stringify({ last: { surah: 2, ayah: 1 }, bookmarks: [] }));
    let writes = 0;
    const interruptedStorage = {
      getItem: storage.getItem.bind(storage),
      removeItem: storage.removeItem.bind(storage),
      setItem: (key: string, value: string) => {
        writes += 1;
        if (writes === 2) throw new Error("simulated tab termination");
        storage.setItem(key, value);
      },
    } as unknown as Storage;

    await expect(recoverPendingLocalRestore(interruptedStorage, factory)).rejects.toThrow("simulated tab termination");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.quran.reading.v1")).toContain('"surah":1');
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
    await expect(listRecordings(factory)).resolves.toEqual([original]);
  });

  it("serializes concurrent recovery attempts so only one consumes the journal", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await prepareLocalRestoreJournal(storage, factory);
    const results = await Promise.all([
      recoverPendingLocalRestore(storage, factory),
      recoverPendingLocalRestore(storage, factory),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(results.filter((value) => !value)).toHaveLength(1);
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("refuses a journal with missing allowlisted keys and preserves it for inspection", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await prepareLocalRestoreJournal(storage, factory);
    await mutateJournal(factory, (snapshot) => {
      delete (snapshot.localData as Record<string, unknown>)["sakina.settings.v1"];
    });

    await expect(recoverPendingLocalRestore(storage, factory)).rejects.toThrow("مفاتيح سجل الاسترداد");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain("dark");
  });

  it("refuses a non-Blob audio payload and keeps the recovery journal", async () => {
    const storage = memoryStorage();
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await prepareLocalRestoreJournal(storage, factory);
    await mutateJournal(factory, (_snapshot, audioStore) => {
      audioStore.put("not-an-audio-blob", original.id);
    });

    await expect(recoverPendingLocalRestore(storage, factory)).rejects.toThrow("ملف صوتي تالف");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    await expect(listRecordings(factory)).resolves.toEqual([original]);
  });

  it("preserves orphaned recovery audio when Web Locks are unavailable", async () => {
    await createOrphanJournalAudio(factory);
    vi.stubGlobal("window", {});
    vi.stubGlobal("navigator", {});

    try {
      await expect(recoverPendingLocalRestore(memoryStorage(), factory)).rejects.toThrow("ملفات صوتية يتيمة");
      await expect(listJournalAudioKeys(factory)).resolves.toEqual(["orphan-audio-id"]);
      expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("refuses to overwrite orphaned audio left in an old journal database", async () => {
    await createOrphanJournalAudio(factory);

    await expect(prepareLocalRestoreJournal(memoryStorage(), factory)).rejects.toThrow("ملفات صوتية يتيمة");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("does not create a rollback journal from already incomplete recordings", async () => {
    const storage = memoryStorage();
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await removeRecordingAudio(factory, original.id);

    await expect(prepareLocalRestoreJournal(storage, factory)).rejects.toThrow("تطابق كامل");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("retains the rollback journal after an IndexedDB transaction abort and retries successfully", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await prepareLocalRestoreJournal(storage, factory);

    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(replacement, new Blob(["replacement-audio"], { type: "audio/webm" }), factory);

    await expect(recoverPendingLocalRestore(storage, failRecordingMutation(factory, "audio", "put")))
      .rejects.toThrow();
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);

    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
    await expect(listRecordings(factory)).resolves.toEqual([original]);
    const restoredAudio = await getRecordingAudio(original.id, factory);
    expect(await restoredAudio?.text()).toBe("original-audio");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it.each(["meta", "audio"] as const)(
    "retains and retries the journal after a real %s IndexedDB put request error",
    async (store) => {
      const storage = memoryStorage();
      storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
      await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
      await prepareLocalRestoreJournal(storage, factory);

      storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
      await saveRecording(replacement, new Blob(["replacement-audio"], { type: "audio/webm" }), factory);
      const injected = failJournalPutRequestOnce(factory, store);

      await expect(recoverPendingLocalRestore(storage, injected.factory))
        .rejects.toThrow();
      expect(injected.observedError()).toBe(true);
      expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
      const unchangedRows = await listRecordings(factory);
      expect(unchangedRows.map((item) => item.id).sort()).toEqual([original.id, replacement.id].sort());

      await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
      expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
      await expect(listRecordings(factory)).resolves.toEqual([original]);
      await expect((await getRecordingAudio(original.id, factory))?.text()).resolves.toBe("original-audio");
      expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
    },
  );

  it.each([
    ["metadata clear", "meta", "clear"],
    ["audio clear", "audio", "clear"],
    ["metadata put", "meta", "put"],
    ["audio put", "audio", "put"],
  ] as const)("retains and retries the journal when recovery aborts at %s", async (_label, store, method) => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await prepareLocalRestoreJournal(storage, factory);

    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(replacement, new Blob(["replacement-audio"], { type: "audio/webm" }), factory);

    await expect(recoverPendingLocalRestore(storage, failRecordingMutation(factory, store, method)))
      .rejects.toThrow("معاملة التخزين المحلي");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);
    const unchangedRows = await listRecordings(factory);
    expect(unchangedRows.map((item) => item.id).sort()).toEqual([original.id, replacement.id].sort());
    await expect((await getRecordingAudio(replacement.id, factory))?.text()).resolves.toBe("replacement-audio");

    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
    await expect(listRecordings(factory)).resolves.toEqual([original]);
    await expect((await getRecordingAudio(original.id, factory))?.text()).resolves.toBe("original-audio");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("normalizes legacy Blob recordings into ArrayBuffer during journal recovery", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await seedLegacyBlobRecording(factory, original, new Blob(["legacy-audio"], { type: "audio/webm" }));
    await prepareLocalRestoreJournal(storage, factory);

    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');

    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("sakina.memorization.v1", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    let storedValue: unknown;
    try {
      const tx = db.transaction("audio", "readonly");
      const request = tx.objectStore("audio").get(original.id);
      storedValue = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
    expect(storedValue).toBeInstanceOf(ArrayBuffer);
    await expect((await getRecordingAudio(original.id, factory))?.text()).resolves.toBe("legacy-audio");
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });

  it("returns false when no restore journal exists", async () => {
    await expect(recoverPendingLocalRestore(memoryStorage(), factory)).resolves.toBe(false);
  });

  it("retains the journal when deletion fails after verified replacement and retries safely", async () => {
    const storage = memoryStorage();
    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(original, new Blob(["original-audio"], { type: "audio/webm" }), factory);
    await prepareLocalRestoreJournal(storage, factory);

    storage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(replacement, new Blob(["replacement-audio"], { type: "audio/webm" }), factory);

    await expect(recoverPendingLocalRestore(storage, failJournalDeletionOnce(factory)))
      .rejects.toThrow("simulated journal delete failure");
    expect(storage.getItem("sakina.settings.v1")).toContain('"dark"');
    await expect(listRecordings(factory)).resolves.toEqual([original]);
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(true);

    await expect(recoverPendingLocalRestore(storage, factory)).resolves.toBe(true);
    await expect(listRecordings(factory)).resolves.toEqual([original]);
    expect(await hasPendingLocalRestoreJournal(factory)).toBe(false);
  });


});
