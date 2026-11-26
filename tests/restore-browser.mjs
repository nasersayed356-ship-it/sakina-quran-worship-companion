import { execFileSync, spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox, webkit } from "playwright";

const baseURL = "http://127.0.0.1:4173";
const browserName = process.env.BROWSER || "chromium";
const browserType = { chromium, firefox, webkit }[browserName];
if (!browserType) throw new Error("Unsupported browser: " + browserName);
const env = {
  ...process.env,
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_browser_test_placeholder",
};
const server = spawn("bun", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  env,
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOutput = "";
server.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
server.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Vite exited early:\n${serverOutput}`);
    try {
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch {}
    await delay(1000);
  }
  throw new Error(`Vite did not become ready:\n${serverOutput}`);
}

const browser = await browserType.launch({ headless: true });
try {
  await waitForServer();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });

  // 1. Real browser UI: settings, backup download, and read-only preview.
  const page = await context.newPage();
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  try {
    await page.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible", timeout: 20000 });
  } catch {
    const bodyText = await page.locator("body").innerText().catch(() => "(body unavailable)");
    throw new Error(`Settings page did not render in ${browserName}. Body: ${bodyText}\\nVite output: ${serverOutput}`);
  }
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل نسخة احتياطية" }).click();
  const download = await downloadPromise;
  if (!/^sakina-backup-.*\.json$/.test(download.suggestedFilename())) {
    throw new Error(`Unexpected backup filename: ${download.suggestedFilename()}`);
  }
  const backupPath = await download.path();
  if (!backupPath) throw new Error("Chromium did not provide the downloaded backup file.");
  await page.getByLabel("اختيار ملف نسخة سكينة الاحتياطية").setInputFiles(backupPath);
  await page.getByText("نتيجة الفحص: الملف صالح مبدئيًا للاستعادة").waitFor({ timeout: 15000 });
  const conflictPolicy = page.getByRole("combobox", { name: "سياسة التسجيلات المتعارضة" });
  await conflictPolicy.waitFor({ state: "visible" });
  const restoreButton = page.getByRole("button", { name: "الاستعادة غير مفعّلة حاليًا" });
  if (!(await restoreButton.isDisabled())) throw new Error("Restore UI must remain disabled during preview-only review.");
  await conflictPolicy.click();
  await page.getByRole("option", { name: "الاحتفاظ بالتسجيلات الموجودة وإضافة غير المتعارض" }).click();
  await page.getByText("في المعاينة فقط: ستبقى تسجيلات هذا الجهاز").waitFor({ state: "visible" });
  if (!(await restoreButton.isDisabled())) throw new Error("Choosing preserve-existing policy unexpectedly enabled restore.");
  await conflictPolicy.click();
  await page.getByRole("option", { name: "استبدال مكتبة التسجيلات بالكامل بتسجيلات النسخة" }).click();
  await page.getByText("في المعاينة فقط: ستُستبدل مكتبة التسجيلات الحالية بالكامل").waitFor({ state: "visible" });
  if (!(await restoreButton.isDisabled())) throw new Error("Choosing replace policy unexpectedly enabled restore.");
  const mobileLayout = await page.evaluate(() => ({ direction: getComputedStyle(document.body).direction, viewportWidth: window.innerWidth, documentWidth: document.documentElement.scrollWidth }));
  if (mobileLayout.direction !== "rtl" || mobileLayout.documentWidth > mobileLayout.viewportWidth + 1) throw new Error("Mobile RTL/overflow check failed: " + JSON.stringify(mobileLayout));

  // 1b. Desktop viewport: Arabic direction and horizontal overflow check.
  const desktopPage = await context.newPage();
  await desktopPage.setViewportSize({ width: 1440, height: 960 });
  await desktopPage.goto(`${baseURL}/settings`, { waitUntil: "networkidle" });
  await desktopPage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const desktopLayout = await desktopPage.evaluate(() => ({
    direction: getComputedStyle(document.body).direction,
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  if (desktopLayout.direction !== "rtl") {
    throw new Error(`Desktop Arabic layout is not RTL: ${JSON.stringify(desktopLayout)}`);
  }
  if (desktopLayout.documentWidth > desktopLayout.viewportWidth + 1) {
    throw new Error(`Desktop settings page has horizontal overflow: ${JSON.stringify(desktopLayout)}`);
  }
  await desktopPage.close();
  // 1c. Exercise the actual journal-protected restore engine in a real browser.
  const restoreContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const restorePage = await restoreContext.newPage();
  await restorePage.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await restorePage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const restoreCheck = await restorePage.evaluate(async () => {
    let stage = "module imports";
    try {
    const { saveRecording, listRecordings, getRecordingAudio } = await import("/src/lib/recordings-db.ts");
    const { createLocalBackup } = await import("/src/lib/backup.ts");
    const { restoreLocalBackupFile } = await import("/src/lib/restore-import.ts");
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    const makeMeta = (id, title) => ({
      id, title, surah: 1, surahName: "الفاتحة", from: 1, to: 7,
      createdAt: "2026-11-23T10:00:00.000Z", durationMs: 5000, mimeType: "audio/webm",
    });
    stage = "seed backup data";
    localStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    stage = "save initial recording";
    await saveRecording(makeMeta("browser-backup-recording", "تسجيل النسخة"), new Blob(["backup-audio"], { type: "audio/webm" }));
    stage = "create backup";
    const backup = await createLocalBackup();
    stage = "seed current data";
    localStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
    await saveRecording(makeMeta("browser-existing-recording", "تسجيل الجهاز"), new Blob(["existing-audio"], { type: "audio/webm" }));
    stage = "run restore";
    const result = await restoreLocalBackupFile(
      { size: backup.size, text: () => backup.text() },
      "replace-recordings",
    );
    stage = "verify restored recordings";
    const recordings = await listRecordings();
    const audio = await getRecordingAudio("browser-backup-recording");
    stage = "verify journal";
    return {
      importedRecordings: result.importedRecordings,
      skippedConflicts: result.skippedConflicts,
      theme: JSON.parse(localStorage.getItem("sakina.settings.v1") || "null")?.theme,
      recordingIds: recordings.map((item) => item.id),
      restoredAudio: await audio?.text(),
      journalPending: await hasPendingLocalRestoreJournal(),
    };
    } catch (error) {
      return {
        stage,
        error: error instanceof Error ? error.message : String(error),
        errorName: error instanceof Error ? error.name : typeof error,
        errorStack: error instanceof Error ? error.stack : "",
      };
    }
  });
  if (restoreCheck.error) {
    throw new Error(`Real-browser restore failed during ${restoreCheck.stage}: ${restoreCheck.error}`);
  }
  if (restoreCheck.importedRecordings !== 1 || restoreCheck.skippedConflicts !== 0 ||
      restoreCheck.theme !== "dark" ||
      JSON.stringify(restoreCheck.recordingIds) !== JSON.stringify(["browser-backup-recording"]) ||
      restoreCheck.restoredAudio !== "backup-audio" || restoreCheck.journalPending) {
    throw new Error("Real-browser local restore/verification failed: " + JSON.stringify(restoreCheck));
  }
  await restoreContext.close();

  // 1d. Exercise preserve-existing merge using separate source and target browser profiles.
  const sourceContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const sourcePage = await sourceContext.newPage();
  await sourcePage.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await sourcePage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const backupPayload = await sourcePage.evaluate(async () => {
    const { saveRecording } = await import("/src/lib/recordings-db.ts");
    const { createLocalBackup } = await import("/src/lib/backup.ts");
    const makeMeta = (id, title) => ({
      id, title, surah: 1, surahName: "الفاتحة", from: 1, to: 7,
      createdAt: "2026-11-23T10:00:00.000Z", durationMs: 5000, mimeType: "audio/webm",
    });
    localStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "dark" }));
    await saveRecording(makeMeta("browser-shared-recording", "تسجيل النسخة المتعارض"), new Blob(["backup-conflict"], { type: "audio/webm" }));
    await saveRecording(makeMeta("browser-incoming-recording", "تسجيل وارد"), new Blob(["incoming-audio"], { type: "audio/webm" }));
    const backup = await createLocalBackup();
    return { text: await backup.text(), size: backup.size };
  });
  await sourceContext.close();

  const mergeContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mergePage = await mergeContext.newPage();
  await mergePage.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await mergePage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const mergeCheck = await mergePage.evaluate(async ({ backupText, backupSize }) => {
    let stage = "module imports";
    try {
      const { saveRecording, listRecordings, getRecordingAudio } = await import("/src/lib/recordings-db.ts");
      const { restoreLocalBackupFile } = await import("/src/lib/restore-import.ts");
      const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
      const makeMeta = (id, title) => ({
        id, title, surah: 1, surahName: "الفاتحة", from: 1, to: 7,
        createdAt: "2026-11-23T10:00:00.000Z", durationMs: 5000, mimeType: "audio/webm",
      });
      stage = "seed target device data";
      localStorage.setItem("sakina.settings.v1", JSON.stringify({ theme: "light" }));
      await saveRecording(makeMeta("browser-shared-recording", "تسجيل الجهاز الأحدث"), new Blob(["device-audio"], { type: "audio/webm" }));
      await saveRecording(makeMeta("browser-device-only-recording", "تسجيل محلي فقط"), new Blob(["device-only-audio"], { type: "audio/webm" }));
      stage = "run preserve-existing restore";
      const result = await restoreLocalBackupFile(
        { size: backupSize, text: async () => backupText },
        "preserve-existing-recordings",
      );
      stage = "verify preserved and imported recordings";
      const recordings = await listRecordings();
      const sharedAudio = await getRecordingAudio("browser-shared-recording");
      const incomingAudio = await getRecordingAudio("browser-incoming-recording");
      const deviceOnlyAudio = await getRecordingAudio("browser-device-only-recording");
      return {
        importedRecordings: result.importedRecordings,
        skippedConflicts: result.skippedConflicts,
        theme: JSON.parse(localStorage.getItem("sakina.settings.v1") || "null")?.theme,
        metadata: recordings.map(({ id, title }) => ({ id, title })).sort((a, b) => a.id.localeCompare(b.id)),
        sharedAudio: await sharedAudio?.text(),
        incomingAudio: await incomingAudio?.text(),
        deviceOnlyAudio: await deviceOnlyAudio?.text(),
        journalPending: await hasPendingLocalRestoreJournal(),
      };
    } catch (error) {
      return {
        stage,
        error: error instanceof Error ? error.message : String(error),
        errorName: error instanceof Error ? error.name : typeof error,
        errorStack: error instanceof Error ? error.stack : "",
      };
    }
  }, { backupText: backupPayload.text, backupSize: backupPayload.size });
  const expectedMergeMetadata = [
    { id: "browser-device-only-recording", title: "تسجيل محلي فقط" },
    { id: "browser-incoming-recording", title: "تسجيل وارد" },
    { id: "browser-shared-recording", title: "تسجيل الجهاز الأحدث" },
  ];
  if (mergeCheck.error) {
    throw new Error(`Real-browser preserve-existing merge failed during ${mergeCheck.stage}: ${mergeCheck.error}`);
  }
  if (mergeCheck.importedRecordings !== 1 || mergeCheck.skippedConflicts !== 1 ||
      mergeCheck.theme !== "dark" ||
      JSON.stringify(mergeCheck.metadata) !== JSON.stringify(expectedMergeMetadata) ||
      mergeCheck.sharedAudio !== "device-audio" ||
      mergeCheck.incomingAudio !== "incoming-audio" ||
      mergeCheck.deviceOnlyAudio !== "device-only-audio" ||
      mergeCheck.journalPending) {
    throw new Error("Real-browser preserve-existing merge verification failed: " + JSON.stringify(mergeCheck));
  }
  await mergeContext.close();

  // 2. Real two-tab Web Locks contention using the application's lock helper.
  const first = await context.newPage();
  const second = await context.newPage();
  await Promise.all([
    first.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" }),
    second.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" }),
  ]);
  await first.evaluate(async () => {
    const { withLocalDataWriteLock } = await import("/src/lib/local-data-lock.ts");
    window.__lockEntered = false;
    window.__releaseLock = null;
    window.__lockPromise = withLocalDataWriteLock(async () => {
      window.__lockEntered = true;
      await new Promise((resolve) => { window.__releaseLock = resolve; });
    });
  });
  await first.waitForFunction(() => window.__lockEntered === true);
  await second.evaluate(async () => {
    const { withLocalDataWriteLock } = await import("/src/lib/local-data-lock.ts");
    window.__secondLockEntered = false;
    window.__secondLockPromise = withLocalDataWriteLock(() => {
      window.__secondLockEntered = true;
    });
  });
  await delay(300);
  const enteredTooEarly = await second.evaluate(() => window.__secondLockEntered === true);
  if (enteredTooEarly) throw new Error("A second tab entered the app write lock while the first tab still held it.");
  await first.evaluate(() => window.__releaseLock());
  await first.evaluate(() => window.__lockPromise);
  await second.evaluate(() => window.__secondLockPromise);
  if (!(await second.evaluate(() => window.__secondLockEntered === true))) {
    throw new Error("The second tab did not enter the app write lock after it was released.");
  }

  // 3. Real Chromium startup recovery: a pending journal must be recovered before Settings renders.
  const recoveryPage = await context.newPage();
  await recoveryPage.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  // Wait for the startup recovery gate to finish before creating a new journal.
  // Otherwise the initial empty-journal cleanup can race this test setup.
  await recoveryPage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const originalValue = await recoveryPage.evaluate(async () => {
    const key = "sakina.settings.v1";
    const original = localStorage.getItem(key);
    const { prepareLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    await prepareLocalRestoreJournal();
    localStorage.setItem(key, "__browser_test_tamper__");
    return original;
  });
  // Confirm the journal exists before injecting an interruption. The saved
  // settings value may be null, in which case recovery correctly calls removeItem.
  const journalPrepared = await recoveryPage.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return hasPendingLocalRestoreJournal();
  });
  if (!journalPrepared) throw new Error("Browser test did not persist its rollback journal before reload.");

  // Exercise an interrupted recovery with an injected Storage adapter.
  // This targets the recovery operation itself, not ordinary app persistence.
  const interruptedRecovery = await recoveryPage.evaluate(async () => {
    const { recoverPendingLocalRestore, hasPendingLocalRestoreJournal } =
      await import("/src/lib/restore-journal.ts");
    let injected = false;
    const failingStorage = {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => {
        if (!injected) {
          injected = true;
          throw new DOMException("simulated interrupted recovery", "QuotaExceededError");
        }
        localStorage.setItem(key, value);
      },
      removeItem: (key) => {
        if (!injected) {
          injected = true;
          throw new DOMException("simulated interrupted recovery", "QuotaExceededError");
        }
        localStorage.removeItem(key);
      },
    };
    let errorMessage = "";
    try {
      await recoverPendingLocalRestore(failingStorage);
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    }
    return {
      injected,
      errorMessage,
      journalStillPending: await hasPendingLocalRestoreJournal(),
    };
  });
  if (!interruptedRecovery.injected || !interruptedRecovery.errorMessage ||
      !interruptedRecovery.journalStillPending) {
    throw new Error(
      "Interrupted recovery did not retain its rollback journal. Diagnostics: " +
      JSON.stringify(interruptedRecovery),
    );
  }

  // The failed recovery must leave the journal intact. A fresh app startup
  // now retries recovery without the injected adapter and verifies full restore.
  await recoveryPage.reload({ waitUntil: "networkidle" });
  await recoveryPage.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const recoveredValue = await recoveryPage.evaluate(() => localStorage.getItem("sakina.settings.v1"));
  if (recoveredValue !== originalValue) {
    throw new Error("Startup retry did not restore the pre-existing localStorage value from the pending journal.");
  }
  const pending = await recoveryPage.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return hasPendingLocalRestoreJournal();
  });
  if (pending) throw new Error("Startup recovery left a completed rollback journal behind.");

  // 4. Close a tab after its rollback journal is durable but before recovery starts.
  // A newly opened tab must recover the snapshot before exposing Settings.
  const terminationContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const interruptedTab = await terminationContext.newPage();
  await interruptedTab.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await interruptedTab.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const terminationSnapshot = await interruptedTab.evaluate(async () => {
    const key = "sakina.settings.v1";
    const original = JSON.stringify({
      theme: "dark",
      uiFontScale: 1,
      quranFontScale: 1.2,
      calculationMethod: "UmmAlQura",
      madhab: "shafi",
      location: null,
      hijriAdjustment: 0,
      seniorMode: false,
      onboardingDone: false,
    });
    localStorage.setItem(key, original);
    const { prepareLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    await prepareLocalRestoreJournal();
    localStorage.setItem(key, "__closed_tab_interruption__");
    return original;
  });
  const terminationJournalPending = await interruptedTab.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return hasPendingLocalRestoreJournal();
  });
  if (!terminationJournalPending) throw new Error("Tab-close interruption test did not persist its rollback journal.");
  await interruptedTab.close();
  const restartedTab = await terminationContext.newPage();
  await restartedTab.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await restartedTab.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
  const afterTabRestart = await restartedTab.evaluate(() => localStorage.getItem("sakina.settings.v1"));
  const journalAfterTabRestart = await restartedTab.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return hasPendingLocalRestoreJournal();
  });
  if (afterTabRestart !== terminationSnapshot || journalAfterTabRestart) {
    const startupBody = await restartedTab.locator("body").innerText().catch(() => "(body unavailable)");
    throw new Error(
      "Closing and reopening a tab did not complete pending startup recovery. " +
      JSON.stringify({
        expectedSetting: terminationSnapshot,
        actualSetting: afterTabRestart,
        journalPending: journalAfterTabRestart,
        startupBody,
      }),
    );
  }
  await terminationContext.close();

  // 5. Persist a pending journal in a dedicated browser profile, close the
  // browser process cleanly, then relaunch against the same profile.
  const persistentProfile = await mkdtemp(join(tmpdir(), "sakina-restore-restart-"));
  let persistentContext;
  try {
    persistentContext = await browserType.launchPersistentContext(persistentProfile, {
      headless: true,
      viewport: { width: 390, height: 844 },
    });
    const beforeProcessRestart = await persistentContext.newPage();
    await beforeProcessRestart.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
    await beforeProcessRestart.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
    const processRestartSnapshot = await beforeProcessRestart.evaluate(async () => {
      const key = "sakina.settings.v1";
      const original = JSON.stringify({
        theme: "dark",
        uiFontScale: 1,
        quranFontScale: 1.2,
        calculationMethod: "UmmAlQura",
        madhab: "shafi",
        location: null,
        hijriAdjustment: 0,
        seniorMode: false,
        onboardingDone: false,
      });
      localStorage.setItem(key, original);
      const { prepareLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
      await prepareLocalRestoreJournal();
      localStorage.setItem(key, "__browser_process_restart_interruption__");
      return original;
    });
    const processRestartJournalPending = await beforeProcessRestart.evaluate(async () => {
      const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
      return hasPendingLocalRestoreJournal();
    });
    if (!processRestartJournalPending) throw new Error("Browser-process restart test did not persist its rollback journal.");
    await persistentContext.close();
    persistentContext = await browserType.launchPersistentContext(persistentProfile, {
      headless: true,
      viewport: { width: 390, height: 844 },
    });
    const afterProcessRestart = await persistentContext.newPage();
    await afterProcessRestart.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
    await afterProcessRestart.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
    const processRestartValue = await afterProcessRestart.evaluate(() => localStorage.getItem("sakina.settings.v1"));
    const processRestartJournalRemains = await afterProcessRestart.evaluate(async () => {
      const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
      return hasPendingLocalRestoreJournal();
    });
    if (processRestartValue !== processRestartSnapshot || processRestartJournalRemains) {
      throw new Error(
        "Browser process restart recovery mismatch: expected setting " + JSON.stringify(processRestartSnapshot) +
        ", received " + JSON.stringify(processRestartValue) + ", pending journal=" + String(processRestartJournalRemains) + ".",
      );
    }
  } finally {
    await persistentContext?.close();
    await rm(persistentProfile, { recursive: true, force: true });
  }

  // 6. Chromium-only hard termination: kill every browser process using a
  // disposable persistent profile, then verify recovery from the same profile.
  if (browserName === "chromium") {
    const abruptProfile = await mkdtemp(join(tmpdir(), "sakina-restore-abrupt-"));
    let abruptContext;
    try {
      abruptContext = await browserType.launchPersistentContext(abruptProfile, {
        headless: true,
        viewport: { width: 390, height: 844 },
      });
      const beforeAbruptExit = await abruptContext.newPage();
      await beforeAbruptExit.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
      await beforeAbruptExit.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
      const abruptSnapshot = await beforeAbruptExit.evaluate(async () => {
        const key = "sakina.settings.v1";
        const original = JSON.stringify({
          theme: "dark",
          uiFontScale: 1,
          quranFontScale: 1.2,
          calculationMethod: "UmmAlQura",
          madhab: "shafi",
          location: null,
          hijriAdjustment: 0,
          seniorMode: false,
          onboardingDone: false,
        });
        localStorage.setItem(key, original);
        const { prepareLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
        await prepareLocalRestoreJournal();
        localStorage.setItem(key, "__forced_browser_termination__");
        return original;
      });
      const abruptJournalPending = await beforeAbruptExit.evaluate(async () => {
        const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
        return hasPendingLocalRestoreJournal();
      });
      if (!abruptJournalPending) throw new Error("Forced-termination test did not persist its rollback journal.");

      const browserConnection = abruptContext.browser();
      if (!browserConnection) throw new Error("Could not obtain the Chromium connection for abrupt-termination verification.");
      const disconnected = new Promise((resolve) => browserConnection.once("disconnected", resolve));
      const processTable = execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" });
      const matchingProcesses = processTable.split("\\n").flatMap((line) => {
        const trimmed = line.trim();
        const match = trimmed.match(/^(\\d+)\\s+(.*)$/);
        if (!match || !match[2].includes(abruptProfile)) return [];
        return [{ pid: Number(match[1]), args: match[2] }];
      });
      const mainProcess = matchingProcesses.find((entry) =>
        entry.args.includes("--user-data-dir=") && !entry.args.includes("--type="),
      );
      if (!mainProcess) {
        throw new Error("Could not identify the Chromium main process for the disposable profile. " +
          JSON.stringify(matchingProcesses));
      }
      for (const entry of matchingProcesses.filter((item) => item.pid !== mainProcess.pid)) {
        try { process.kill(entry.pid, "SIGKILL"); } catch {}
      }
      try { process.kill(mainProcess.pid, "SIGKILL"); } catch {}
      await Promise.race([
        disconnected,
        delay(10000).then(() => { throw new Error("Chromium did not disconnect after forced process termination."); }),
      ]);
      abruptContext = undefined;

      await delay(250);
      abruptContext = await browserType.launchPersistentContext(abruptProfile, {
        headless: true,
        viewport: { width: 390, height: 844 },
      });
      const afterAbruptExit = await abruptContext.newPage();
      await afterAbruptExit.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
      await afterAbruptExit.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible" });
      const recoveredAbruptValue = await afterAbruptExit.evaluate(() => localStorage.getItem("sakina.settings.v1"));
      const abruptJournalRemains = await afterAbruptExit.evaluate(async () => {
        const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
        return hasPendingLocalRestoreJournal();
      });
      if (recoveredAbruptValue !== abruptSnapshot || abruptJournalRemains) {
        throw new Error(
          "Forced Chromium process termination recovery mismatch: expected setting " + JSON.stringify(abruptSnapshot) +
          ", received " + JSON.stringify(recoveredAbruptValue) + ", pending journal=" + String(abruptJournalRemains) + ".",
        );
      }
    } finally {
      await abruptContext?.close().catch(() => {});
      const remaining = execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" });
      for (const line of remaining.split("\\n")) {
        const match = line.trim().match(/^(\\d+)\\s+(.*)$/);
        if (match && match[2].includes(abruptProfile)) {
          try { process.kill(Number(match[1]), "SIGKILL"); } catch {}
        }
      }
      await rm(abruptProfile, { recursive: true, force: true });
    }
  }

  await context.close();
  console.log("PASS: " + browserName + " settings + backup download + read-only preview at mobile viewport.");
  console.log("PASS: " + browserName + " desktop viewport Arabic RTL direction and no horizontal overflow.");
  console.log("PASS: " + browserName + " journal-protected restore replaces and verifies local data + recording audio.");
  console.log("PASS: Two-tab Web Locks serialization using the app's lock helper.");
  console.log("PASS: " + browserName + " startup recovery retains the journal after an injected interruption and succeeds on retry.");
  console.log("PASS: " + browserName + " tab-close interruption after durable journal and recovery on a fresh tab.");
  console.log("PASS: " + browserName + " browser-process restart with a persistent pending journal and startup recovery.");
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
