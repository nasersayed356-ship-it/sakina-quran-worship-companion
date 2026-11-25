import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox, webkit } from "playwright";

const baseURL = "http://127.0.0.1:4174";
const browserName = process.env.BROWSER || "chromium";
const browserType = { chromium, firefox, webkit }[browserName];
if (!browserType) throw new Error("Unsupported browser: " + browserName);
const server = spawn("bun", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4174", "--strictPort"], {
  env: {
    ...process.env,
    VITE_SUPABASE_URL: "https://example.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_browser_test_placeholder",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
server.stdout.on("data", (chunk) => { output += chunk.toString(); });
server.stderr.on("data", (chunk) => { output += chunk.toString(); });

const browser = await browserType.launch({ headless: true });
try {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error("Vite exited early: " + output);
    try {
      if ((await fetch(baseURL)).ok) break;
    } catch {}
    await delay(1000);
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(baseURL + "/settings", { waitUntil: "domcontentloaded" });
  const result = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("sakina-recording-probe", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("meta", { keyPath: "id" });
        request.result.createObjectStore("audio");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const audio = await new Blob(["audio-probe"], { type: "audio/webm" }).arrayBuffer();
      return await new Promise((resolve) => {
        const tx = db.transaction(["meta", "audio"], "readwrite");
        const meta = { id: "probe", title: "probe" };
        const metaRequest = tx.objectStore("meta").put(meta);
        const audioRequest = tx.objectStore("audio").put(audio, "probe");
        let metaError = null;
        let audioError = null;
        metaRequest.onerror = () => { metaError = { name: metaRequest.error?.name, message: metaRequest.error?.message }; };
        audioRequest.onerror = () => { audioError = { name: audioRequest.error?.name, message: audioRequest.error?.message }; };
        tx.oncomplete = () => resolve({ ok: true });
        tx.onerror = () => resolve({ ok: false, phase: "transaction error", name: tx.error?.name, message: tx.error?.message, metaError, audioError });
        tx.onabort = () => resolve({ ok: false, phase: "transaction abort", name: tx.error?.name, message: tx.error?.message, metaError, audioError });
      });
    } finally {
      db.close();
    }
  });
  if (!result.ok) throw new Error(browserName + " IndexedDB ArrayBuffer probe failed: " + JSON.stringify(result));
  console.log("PASS: " + browserName + " IndexedDB stores ArrayBuffer audio successfully.");
  await context.close();
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
