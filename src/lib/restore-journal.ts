import { withLocalDataRestoreLock } from "@/lib/local-data-lock";
import { isStoredRecordingAudio, recordingAudioBytes, storedRecordingAudioSize } from "@/lib/recording-audio";
const RECORDINGS_DB = "sakina.memorization.v1";
const JOURNAL_DB = "sakina.restore-journal.v1";
const JOURNAL_VERSION = 1;
const JOURNAL_STORE = "snapshot";
const JOURNAL_AUDIO_STORE = "audio";

const STORAGE_KEYS = [
  "sakina.quran.reading.v1",
  "sakina.settings.v1",
  "sakina.memorization.review.v1",
  "sakina.khatma.v1",
  "sakina.tasbih.v1",
  "sakina.adhkar.progress.v1",
] as const;

type Snapshot = {
  id: "active";
  localData: Record<(typeof STORAGE_KEYS)[number], string | null>;
  metadata: unknown[];
  audioKeys: IDBValidKey[];
};

function openDatabase(factory: IDBFactory, name: string, version: number, upgrade: (db: IDBDatabase) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(name, version);
    request.onupgradeneeded = () => upgrade(request.result);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذّر فتح قاعدة البيانات المحلية."));
    request.onblocked = () => reject(new Error("هناك نافذة أخرى تستخدم التخزين؛ أغلق نوافذ سكينة الأخرى ثم أعد المحاولة."));
  });
}

function openRecordings(factory: IDBFactory): Promise<IDBDatabase> {
  return openDatabase(factory, RECORDINGS_DB, 1, (db) => {
    if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
    if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
  });
}

function openJournal(factory: IDBFactory): Promise<IDBDatabase> {
  return openDatabase(factory, JOURNAL_DB, JOURNAL_VERSION, (db) => {
    if (!db.objectStoreNames.contains(JOURNAL_STORE)) db.createObjectStore(JOURNAL_STORE, { keyPath: "id" });
    if (!db.objectStoreNames.contains(JOURNAL_AUDIO_STORE)) db.createObjectStore(JOURNAL_AUDIO_STORE);
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("فشلت معاملة التخزين المحلي."));
    tx.onabort = () => reject(tx.error ?? new Error("أُلغيت معاملة التخزين المحلي."));
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذّرت قراءة بيانات التخزين المحلي."));
  });
}

async function readCurrentSnapshot(storage: Pick<Storage, "getItem">, factory: IDBFactory): Promise<{
  snapshot: Snapshot;
  audio: Array<{ key: IDBValidKey; value: unknown }>;
}> {
  const localData = Object.fromEntries(STORAGE_KEYS.map((key) => [key, storage.getItem(key)])) as Snapshot["localData"];
  const db = await openRecordings(factory);
  try {
    const tx = db.transaction(["meta", "audio"], "readonly");
    const done = transactionDone(tx);
    const metadataRequest = tx.objectStore("meta").getAll();
    const keysRequest = tx.objectStore("audio").getAllKeys();
    const valuesRequest = tx.objectStore("audio").getAll();
    const [metadata, audioKeys, audioValues] = await Promise.all([
      requestValue<unknown[]>(metadataRequest),
      requestValue<IDBValidKey[]>(keysRequest),
      requestValue<unknown[]>(valuesRequest),
    ]);
    await done;
    if (audioKeys.length !== audioValues.length) throw new Error("تعذّر إنشاء سجل حماية مكتمل للتسجيلات الحالية.");
    const audio = audioKeys.map((key, index) => ({ key, value: audioValues[index] }));
    return { snapshot: { id: "active", localData, metadata, audioKeys }, audio };
  } finally {
    db.close();
  }
}

async function prepareLocalRestoreJournalUnlocked(
  storage: Pick<Storage, "getItem">,
  factory: IDBFactory,
): Promise<void> {
  const current = await readCurrentSnapshot(storage, factory);
  const journalAudio = await Promise.all(current.audio.map(async (row) => {
    const bytes = await recordingAudioBytes(row.value);
    if (!bytes) throw new Error("تعذّر تحويل أحد التسجيلات إلى صيغة حماية آمنة.");
    return { key: row.key, value: bytes };
  }));
  validateJournalSnapshot(current.snapshot, current.snapshot.audioKeys, journalAudio.map((row) => row.value));
  const db = await openJournal(factory);
  try {
    const checkTx = db.transaction([JOURNAL_STORE, JOURNAL_AUDIO_STORE], "readonly");
    const [existing, orphanAudioKeys] = await Promise.all([
      requestValue(checkTx.objectStore(JOURNAL_STORE).get("active")),
      requestValue<IDBValidKey[]>(checkTx.objectStore(JOURNAL_AUDIO_STORE).getAllKeys()),
    ]);
    await transactionDone(checkTx);
    if (existing) throw new Error("يوجد سجل استرداد سابق؛ يجب استرداده قبل بدء عملية جديدة.");
    if (orphanAudioKeys.length > 0) {
      throw new Error("توجد ملفات صوتية يتيمة من سجل سابق؛ أُوقف إنشاء سجل جديد حتى لا تختلط بيانات الحماية.");
    }
    const tx = db.transaction([JOURNAL_STORE, JOURNAL_AUDIO_STORE], "readwrite");
    const done = transactionDone(tx);
    tx.objectStore(JOURNAL_STORE).put(current.snapshot);
    const audioStore = tx.objectStore(JOURNAL_AUDIO_STORE);
    for (const row of journalAudio) audioStore.put(row.value, row.key);
    await done;
  } finally {
    db.close();
  }
}

/** Persists the rollback snapshot. Public standalone entry point for diagnostics/tests. */
export async function prepareLocalRestoreJournal(
  storage: Pick<Storage, "getItem"> = window.localStorage,
  factory: IDBFactory = indexedDB,
): Promise<void> {
  return withLocalDataRestoreLock(() => prepareLocalRestoreJournalUnlocked(storage, factory));
}

/**
 * Runs one complete restore while holding the browser-wide lock. Any operation
 * failure triggers rollback before the lock is released. If rollback itself
 * fails, the journal remains for the startup recovery gate to retry.
 */
export async function runWithLocalRestoreJournal<T>(
  operation: () => Promise<T>,
  storage: Storage = window.localStorage,
  factory: IDBFactory = indexedDB,
): Promise<T> {
  return withLocalDataRestoreLock(async () => {
    await prepareLocalRestoreJournalUnlocked(storage, factory);
    try {
      const result = await operation();
      await deleteJournalDatabase(factory);
      return result;
    } catch (error) {
      try {
        await recoverPendingLocalRestoreUnlocked(storage, factory);
      } catch (rollbackError) {
        const detail = rollbackError instanceof Error ? rollbackError.message : String(rollbackError);
        throw new Error(`فشلت الاستعادة وتعذّر إكمال التراجع التلقائي: ${detail}. احتُفظ بسجل الحماية؛ أعد فتح سكينة لاستكمال الاسترداد.`, { cause: error });
      }
      throw error;
    }
  });
}

/** Restores the pre-import snapshot. Safe to retry after interruption. */
export async function recoverPendingLocalRestore(
  storage: Pick<Storage, "setItem" | "removeItem"> = window.localStorage,
  factory: IDBFactory = indexedDB,
): Promise<boolean> {
  // Most launches have no pending restore. Older browsers without Web Locks
  // must still be able to open normally when there is nothing to recover.
  if (typeof window !== "undefined" && !(navigator.locks?.request)) {
    const journal = await openJournal(factory);
    try {
      const tx = journal.transaction([JOURNAL_STORE, JOURNAL_AUDIO_STORE], "readonly");
      const done = transactionDone(tx);
      const [snapshot, audioKeys] = await Promise.all([
        requestValue(tx.objectStore(JOURNAL_STORE).get("active")),
        requestValue<IDBValidKey[]>(tx.objectStore(JOURNAL_AUDIO_STORE).getAllKeys()),
      ]);
      await done;
      if (snapshot) {
        throw new Error("يوجد استرداد غير مكتمل، لكن المتصفح لا يدعم قفل النوافذ المطلوب لإتمامه بأمان. افتح سكينة بمتصفح حديث يدعم Web Locks.");
      }
      if (audioKeys.length > 0) {
        throw new Error("عُثر على ملفات صوتية بلا سجل حماية؛ احتُفظ بقاعدة الحماية ولم تُمسح.");
      }
    } finally {
      journal.close();
    }
    await deleteJournalDatabase(factory);
    return false;
  }

  return withLocalDataRestoreLock(() => recoverPendingLocalRestoreUnlocked(storage, factory));
}

async function recoverPendingLocalRestoreUnlocked(
  storage: Pick<Storage, "setItem" | "removeItem">,
  factory: IDBFactory,
): Promise<boolean> {
  const journal = await openJournal(factory);
  let snapshot: Snapshot | undefined;
  let audioKeys: IDBValidKey[] = [];
  let audioValues: unknown[] = [];
  try {
    const tx = journal.transaction([JOURNAL_STORE, JOURNAL_AUDIO_STORE], "readonly");
    const done = transactionDone(tx);
    const [rawSnapshot, keys, values] = await Promise.all([
      requestValue<Snapshot | undefined>(tx.objectStore(JOURNAL_STORE).get("active")),
      requestValue<IDBValidKey[]>(tx.objectStore(JOURNAL_AUDIO_STORE).getAllKeys()),
      requestValue<unknown[]>(tx.objectStore(JOURNAL_AUDIO_STORE).getAll()),
    ]);
    await done;
    snapshot = rawSnapshot;
    audioKeys = keys;
    audioValues = values;
  } finally {
    journal.close();
  }

  if (!snapshot) {
    if (audioKeys.length !== 0 || audioValues.length !== 0) {
      throw new Error("عُثر على ملفات صوتية بلا سجل حماية؛ احتُفظ بقاعدة الحماية ولم تُمسح.");
    }
    await deleteJournalDatabase(factory);
    return false;
  }
  snapshot = validateJournalSnapshot(snapshot, audioKeys, audioValues);
  const recoveryAudioValues = await Promise.all(audioValues.map(async (value) => {
    const bytes = await recordingAudioBytes(value);
    if (!bytes) throw new Error("تعذّر تحويل أحد ملفات الحماية إلى صيغة تخزين متوافقة.");
    return bytes;
  }));

  // Restore each allowlisted key. If any write fails, keep the journal so the
  // operation can be retried before the app reads local data on the next load.
  for (const key of STORAGE_KEYS) {
    const value = snapshot.localData[key];
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  }

  const recordings = await openRecordings(factory);
  try {
    const tx = recordings.transaction(["meta", "audio"], "readwrite");
    const done = transactionDone(tx);
    const metaStore = tx.objectStore("meta");
    const audioStore = tx.objectStore("audio");
    metaStore.clear();
    audioStore.clear();
    for (const item of snapshot.metadata) {
      // Preserve exact historical rows; validation is performed by the app
      // when listing them, while rollback must not discard previously stored data.
      metaStore.put(item);
    }
    for (let index = 0; index < audioKeys.length; index += 1) {
      audioStore.put(recoveryAudioValues[index], audioKeys[index]!);
    }
    await done;
  } finally {
    recordings.close();
  }

  // Verify the entire restored allowlist and every recording byte before
  // destroying the rollback journal. Any mismatch leaves the journal intact
  // so startup can retry recovery rather than exposing a partial dataset.
  const restored = await readCurrentSnapshot(storage, factory);
  validateJournalSnapshot(
    restored.snapshot,
    restored.snapshot.audioKeys,
    restored.audio.map((row) => row.value),
  );
  await assertRestoredSnapshotMatches(snapshot, audioKeys, recoveryAudioValues, restored);

  await deleteJournalDatabase(factory);
  return true;
}

async function assertRestoredSnapshotMatches(
  expected: Snapshot,
  expectedAudioKeys: IDBValidKey[],
  expectedAudioValues: unknown[],
  actual: { snapshot: Snapshot; audio: Array<{ key: IDBValidKey; value: unknown }> },
): Promise<void> {
  const sameJson = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
  if (!sameJson(expected.localData, actual.snapshot.localData) ||
      !sameJson(expected.metadata, actual.snapshot.metadata)) {
    throw new Error("فشل التحقق من بيانات الاستعادة بعد الكتابة؛ احتُفظ بسجل الحماية لإعادة المحاولة.");
  }

  const expectedRows = expectedAudioKeys.map((key, index) => ({
    key: String(key),
    value: expectedAudioValues[index],
  })).sort((a, b) => a.key.localeCompare(b.key));
  const actualRows = actual.audio.map((row) => ({
    key: String(row.key),
    value: row.value,
  })).sort((a, b) => a.key.localeCompare(b.key));

  if (expectedRows.length !== actualRows.length) {
    throw new Error("عدد الملفات الصوتية بعد الاستعادة غير مطابق؛ احتُفظ بسجل الحماية.");
  }
  for (let index = 0; index < expectedRows.length; index += 1) {
    const expectedRow = expectedRows[index]!;
    const actualRow = actualRows[index]!;
    const expectedValue = expectedRow.value;
    const actualValue = actualRow.value;
    if (expectedRow.key !== actualRow.key ||
        !isStoredRecordingAudio(expectedValue) || !isStoredRecordingAudio(actualValue) ||
        storedRecordingAudioSize(expectedValue) !== storedRecordingAudioSize(actualValue)) {
      throw new Error("بيانات أحد التسجيلات بعد الاستعادة غير مطابقة؛ احتُفظ بسجل الحماية.");
    }
    const [expectedBytes, actualBytes] = await Promise.all([
      recordingAudioBytes(expectedValue),
      recordingAudioBytes(actualValue),
    ]);
    if (!expectedBytes || !actualBytes) {
      throw new Error("تعذّر قراءة بيانات أحد التسجيلات بعد الاستعادة؛ احتُفظ بسجل الحماية.");
    }
    const left = new Uint8Array(expectedBytes);
    const right = new Uint8Array(actualBytes);
    if (left.length !== right.length || left.some((byte, byteIndex) => byte !== right[byteIndex])) {
      throw new Error("محتوى أحد التسجيلات بعد الاستعادة غير مطابق؛ احتُفظ بسجل الحماية.");
    }
  }
}

function validateJournalSnapshot(
  value: unknown,
  audioKeys: IDBValidKey[],
  audioValues: unknown[],
): Snapshot {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("سجل الاسترداد تالف؛ أُوقف فتح التطبيق لحماية بياناتك.");
  }
  const candidate = value as Partial<Snapshot>;
  if (candidate.id !== "active" || !candidate.localData ||
      typeof candidate.localData !== "object" || Array.isArray(candidate.localData) ||
      !Array.isArray(candidate.metadata) || !Array.isArray(candidate.audioKeys)) {
    throw new Error("بنية سجل الاسترداد غير مكتملة؛ لم تُمسح بيانات الحماية.");
  }

  const localKeys = Object.keys(candidate.localData);
  if (localKeys.length !== STORAGE_KEYS.length ||
      STORAGE_KEYS.some((key) => !Object.prototype.hasOwnProperty.call(candidate.localData, key)) ||
      localKeys.some((key) => !STORAGE_KEYS.includes(key as (typeof STORAGE_KEYS)[number])) ||
      STORAGE_KEYS.some((key) => {
        const stored = candidate.localData![key];
        return stored !== null && typeof stored !== "string";
      })) {
    throw new Error("مفاتيح سجل الاسترداد غير مطابقة؛ لم تُمسح بيانات الحماية.");
  }

  const metadataIds = candidate.metadata.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        typeof (item as { id?: unknown }).id !== "string" ||
        !(item as { id: string }).id.trim()) {
      throw new Error("بيانات التسجيلات داخل سجل الاسترداد غير صالحة.");
    }
    return (item as { id: string }).id;
  });
  const keyIds = audioKeys.map((key) => {
    if (typeof key !== "string" || !key.trim()) {
      throw new Error("مفاتيح الملفات الصوتية داخل سجل الاسترداد غير صالحة.");
    }
    return key;
  });
  const savedKeyIds = candidate.audioKeys.map((key) => {
    if (typeof key !== "string" || !key.trim()) {
      throw new Error("قائمة الملفات الصوتية المحفوظة غير صالحة.");
    }
    return key;
  });

  const unique = (items: string[]) => new Set(items).size === items.length;
  if (!unique(metadataIds) || !unique(keyIds) || !unique(savedKeyIds) ||
      metadataIds.length !== keyIds.length ||
      metadataIds.some((id) => !keyIds.includes(id)) ||
      keyIds.length !== savedKeyIds.length ||
      keyIds.some((id) => !savedKeyIds.includes(id)) ||
      audioKeys.length !== audioValues.length) {
    throw new Error("سجل الاسترداد لا يحتوي على تطابق كامل بين بيانات التسجيلات وملفاتها الصوتية.");
  }

  for (const audio of audioValues) {
    const size = storedRecordingAudioSize(audio);
    if (!isStoredRecordingAudio(audio) || !Number.isSafeInteger(size) || size <= 0 ||
        (audio instanceof Blob && typeof audio.type !== "string")) {
      throw new Error("ملف صوتي تالف داخل سجل الاسترداد؛ احتُفظ بالسجل لإعادة المحاولة أو الفحص.");
    }
  }
  return candidate as Snapshot;
}


function deleteJournalDatabase(factory: IDBFactory): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = factory.deleteDatabase(JOURNAL_DB);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("تعذّر إغلاق سجل الاسترداد بأمان."));
    request.onblocked = () => reject(new Error("تعذّر إغلاق سجل الاسترداد لأن نافذة أخرى تستخدمه. أغلق نوافذ سكينة الأخرى ثم أعد المحاولة."));
  });
}

/** Diagnostic helper used by tests and the startup recovery gate. */
export async function hasPendingLocalRestoreJournal(factory: IDBFactory = indexedDB): Promise<boolean> {
  const db = await openJournal(factory);
  try {
    const tx = db.transaction(JOURNAL_STORE, "readonly");
    const done = transactionDone(tx);
    const snapshot = await requestValue(tx.objectStore(JOURNAL_STORE).get("active"));
    await done;
    return Boolean(snapshot);
  } finally {
    db.close();
  }
}
