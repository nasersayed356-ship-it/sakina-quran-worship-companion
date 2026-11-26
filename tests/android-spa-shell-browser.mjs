import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const publicRoot = resolve(".output/public");
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

const serverFunctionRequests = [];
const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  const pathname = decodeURIComponent(url.pathname);

  // An assets-only host must not pretend that server functions are static files.
  if (pathname.startsWith("/_serverFn") || pathname.startsWith("/api/")) {
    serverFunctionRequests.push(pathname);
    response.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
    response.end("Server endpoint is intentionally not hosted by this static-shell probe.");
    return;
  }

  const requestedPath = pathname === "/" ? "/_shell.html" : pathname;
  const candidate = resolve(publicRoot, "." + requestedPath);
  if (candidate !== publicRoot && !candidate.startsWith(publicRoot + sep)) {
    response.writeHead(400);
    response.end("Bad path");
    return;
  }

  let filePath = candidate;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("Not a file");
  } catch {
    // Existing static assets must fail closed; only extensionless app routes
    // receive the TanStack SPA shell fallback.
    if (extname(pathname) || pathname.startsWith("/assets/")) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    filePath = resolve(publicRoot, "_shell.html");
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "content-type": mimeTypes[extname(filePath)] || "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
});

await new Promise((resolveListen, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolveListen);
});
const address = server.address();
if (!address || typeof address === "string") throw new Error("Could not resolve static test server port.");
const baseURL = `http://127.0.0.1:${address.port}`;

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  const failedSameOriginResponses = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("response", (response) => {
    if (response.url().startsWith(baseURL) && response.status() >= 400) {
      failedSameOriginResponses.push({ url: response.url(), status: response.status() });
    }
  });
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await page.route("https://fonts.gstatic.com/**", (route) => route.abort());

  // Direct deep-link entry must be served by the static shell and hydrated by
  // the client router, not rendered by an SSR Worker.
  await page.goto(`${baseURL}/quran?surah=2&ayah=1`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "القرآن الكريم" }).waitFor({ state: "visible", timeout: 25000 });
  const quranState = await page.evaluate(() => ({
    direction: document.documentElement.dir,
    title: document.title,
    bodyText: document.body.innerText,
    hasQuickNavigation: Boolean(document.querySelector('nav[aria-label="التنقل السريع"]')),
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
  }));
  if (quranState.direction !== "rtl" || !quranState.hasQuickNavigation || quranState.horizontalOverflow) {
    throw new Error("Quran SPA hydration layout check failed: " + JSON.stringify(quranState));
  }
  if (quranState.bodyText.includes("حماية بيانات سكينة")) {
    throw new Error("Local recovery gate did not complete; the SPA app never became interactive.");
  }

  // A second direct deep link validates the same fallback for a different route.
  await page.goto(`${baseURL}/audio`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible", timeout: 25000 });
  const audioText = await page.locator("body").innerText();
  if (!audioText.includes("عبدالرحمن السديس") && !audioText.includes("السديس")) {
    throw new Error("Audio library did not hydrate its local reciter catalog.");
  }

  // Settings is also a direct entry point; then navigate client-side back to Quran.
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible", timeout: 25000 });
  await page.getByRole("link", { name: "القرآن الكريم" }).first().click();
  await page.getByRole("heading", { name: "القرآن الكريم" }).waitFor({ state: "visible", timeout: 15000 });

  // Refresh each deep link after hydration to prove that the static host can
  // re-serve the shell on a cold document request, not only during navigation.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "القرآن الكريم" }).waitFor({ state: "visible", timeout: 25000 });
  await page.goto(`${baseURL}/audio`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible", timeout: 25000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible", timeout: 25000 });
  await page.goto(`${baseURL}/settings`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible", timeout: 25000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "الإعدادات" }).waitFor({ state: "visible", timeout: 25000 });

  if (serverFunctionRequests.length) {
    throw new Error("Static-shell routes attempted server-only requests: " + JSON.stringify(serverFunctionRequests));
  }
  if (failedSameOriginResponses.length) {
    throw new Error("Static-shell requests failed: " + JSON.stringify(failedSameOriginResponses));
  }
  if (pageErrors.length) {
    throw new Error("Browser page errors during SPA hydration: " + JSON.stringify(pageErrors));
  }

  console.log("PASS: Chromium hydrated Quran, audio, and settings from the static SPA fallback.");
  console.log("PASS: Direct deep-link refresh restored Quran, audio, and settings from the static SPA fallback.");
  console.log("PASS: Client-side navigation, Arabic RTL, local recovery gate, and same-origin assets.");
  console.log("PASS: No same-origin HTTP errors, page errors, or server-only requests.");
  await context.close();
} finally {
  await browser.close();
  await new Promise((resolveClose) => server.close(resolveClose));
}
