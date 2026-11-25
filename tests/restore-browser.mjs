import { spawn } from "node:child_process";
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
  await page.goto(`${baseURL}/settings`, { waitUntil: "networkidle" });
  if (!(await page.getByRole("heading", { name: "الإعدادات" }).isVisible())) {
    throw new Error("Settings page did not render in Chromium.");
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

  // Replace the Window localStorage getter with a delegating proxy so the
  // startup recovery function receives the instrumented Storage object.
  // Fail the first mutation of any allowlisted key, independent of null/string.
  await recoveryPage.addInitScript(() => {
    const failureFlag = "sakina.browser-test.recovery-write-failed";
    const allowed = new Set([
      "sakina.quran.reading.v1",
      "sakina.settings.v1",
      "sakina.memorization.review.v1",
      "sakina.khatma.v1",
      "sakina.tasbih.v1",
      "sakina.adhkar.progress.v1",
    ]);
    const realStorage = window.localStorage;
    const injectedStorage = new Proxy(realStorage, {
      get(target, property) {
        if (property === "setItem") {
          return (key, value) => {
            if (allowed.has(String(key)) && sessionStorage.getItem(failureFlag) !== "1") {
              sessionStorage.setItem(failureFlag, "1");
              throw new DOMException("simulated interrupted recovery", "QuotaExceededError");
            }
            return target.setItem(key, value);
          };
        }
        if (property === "removeItem") {
          return (key) => {
            if (allowed.has(String(key)) && sessionStorage.getItem(failureFlag) !== "1") {
              sessionStorage.setItem(failureFlag, "1");
              throw new DOMException("simulated interrupted recovery", "QuotaExceededError");
            }
            return target.removeItem(key);
          };
        }
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: injectedStorage,
    });
    sessionStorage.setItem("sakina.browser-test.recovery-hook-installed", "1");
  });

  await recoveryPage.reload({ waitUntil: "networkidle" });
  const interruptedState = await recoveryPage.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return {
      body: document.body.innerText,
      hookInstalled: sessionStorage.getItem("sakina.browser-test.recovery-hook-installed"),
      failureInjected: sessionStorage.getItem("sakina.browser-test.recovery-write-failed"),
      journalStillPending: await hasPendingLocalRestoreJournal(),
    };
  });
  if (!interruptedState.body.includes("حماية بيانات سكينة")) {
    throw new Error("Injected recovery interruption did not block startup. Diagnostics: " + JSON.stringify(interruptedState));
  }
  await recoveryPage.getByText("توقف فتح التطبيق مؤقتًا حتى لا تُحمّل بيانات قد تكون غير مكتملة.").waitFor();
  const retainedAfterInterruption = await recoveryPage.evaluate(async () => {
    const { hasPendingLocalRestoreJournal } = await import("/src/lib/restore-journal.ts");
    return hasPendingLocalRestoreJournal();
  });
  if (!retainedAfterInterruption) {
    throw new Error("The rollback journal was deleted after an interrupted browser recovery.");
  }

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

  await context.close();
  console.log("PASS: " + browserName + " settings + backup download + read-only preview at mobile viewport.");
  console.log("PASS: " + browserName + " desktop viewport Arabic RTL direction and no horizontal overflow.");
  console.log("PASS: Two-tab Web Locks serialization using the app's lock helper.");
  console.log("PASS: " + browserName + " startup recovery retains the journal after an injected interruption and succeeds on retry.");
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
