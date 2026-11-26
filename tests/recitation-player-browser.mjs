import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox, webkit } from "playwright";

const baseURL = "http://127.0.0.1:4175";
const browserName = process.env.BROWSER || "chromium";
const browserType = { chromium, firefox, webkit }[browserName];
if (!browserType) throw new Error("Unsupported browser: " + browserName);

function silentWav(seconds = 12) {
  const sampleRate = 8000;
  const samples = sampleRate * seconds;
  const dataSize = samples * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write("WAVE", 8);
  wav.write("fmt ", 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(dataSize, 40);
  return wav;
}

const server = spawn("bun", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4175", "--strictPort"], {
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
  let ready = false;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    if (server.exitCode !== null) throw new Error("Vite exited early: " + output);
    try {
      if ((await fetch(baseURL)).ok) { ready = true; break; }
    } catch {}
    await delay(1000);
  }
  if (!ready) throw new Error("Vite did not become ready: " + output);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const requested = [];
  const wav = silentWav();
  await page.route("https://cdn.mp3quran.net/audio/**", async (route) => {
    const url = new URL(route.request().url());
    requested.push(url.pathname);
    if (url.pathname.endsWith("/003.mp3")) {
      await route.fulfill({ status: 503, contentType: "text/plain", body: "simulated source outage" });
      return;
    }
    await delay(650);
    await route.fulfill({ status: 200, contentType: "audio/wav", body: wav, headers: { "Accept-Ranges": "bytes" } });
  });

  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(baseURL + "/audio/reciter/sudais", { waitUntil: "domcontentloaded" });
  try {
    await page.getByRole("heading", { name: "عبدالرحمن السديس" }).waitFor({ state: "visible", timeout: 20000 });
  } catch (error) {
    const body = await page.locator("body").innerText().catch(() => "");
    throw new Error("Reciter page did not render. Page errors: " + JSON.stringify(pageErrors) + ". Body: " + body + ". Original: " + error.message);
  }
  // Install a deterministic Media Session stub after the app has hydrated, before playback starts.
  await page.evaluate(() => {
    const state = { metadata: null, playbackState: "none", handlers: {} };
    class TestMediaMetadata {
      constructor(init) { Object.assign(this, init); }
    }
    try { Object.defineProperty(window, "MediaMetadata", { configurable: true, value: TestMediaMetadata }); } catch {}
    Object.defineProperty(navigator, "mediaSession", {
      configurable: true,
      value: {
        get metadata() { return state.metadata; },
        set metadata(value) { state.metadata = value; },
        get playbackState() { return state.playbackState; },
        set playbackState(value) { state.playbackState = value; },
        setActionHandler(action, handler) { state.handlers[action] = handler; },
      },
    });
    window.__sakinaMediaSessionTest = state;
  });

  // Start an actual browser audio element from the first surah.
  await page.getByRole("button", { name: "تشغيل سورة الفاتحة" }).click();
  const loading = page.getByRole("status").filter({ hasText: "جارٍ تحميل التلاوة" });
  await loading.waitFor({ state: "visible", timeout: 5000 });
  await page.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 12000 });
  if (!requested.some((path) => path.endsWith("/001.mp3"))) throw new Error("The first surah did not request the app CDN URL.");

  // Media Session metadata and system transport handlers are registered for the active recitation.
  const mediaSession = await page.evaluate(() => ({
    title: window.__sakinaMediaSessionTest.metadata?.title,
    artist: window.__sakinaMediaSessionTest.metadata?.artist,
    album: window.__sakinaMediaSessionTest.metadata?.album,
    playbackState: window.__sakinaMediaSessionTest.playbackState,
    actions: Object.keys(window.__sakinaMediaSessionTest.handlers).filter((action) => typeof window.__sakinaMediaSessionTest.handlers[action] === "function").sort(),
  }));
  const expectedMediaActions = ["nexttrack", "pause", "play", "previoustrack", "seekbackward", "seekforward", "seekto", "stop"];
  if (mediaSession.title !== "سورة الفاتحة" ||
      mediaSession.artist !== "عبدالرحمن السديس" ||
      mediaSession.album !== "سَكِينَة" ||
      mediaSession.playbackState !== "playing" ||
      expectedMediaActions.some((action) => !mediaSession.actions.includes(action))) {
    throw new Error("Media Session metadata/actions were not registered correctly: " + JSON.stringify(mediaSession));
  }
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.pause());
  await page.getByRole("button", { name: "تشغيل التلاوة" }).waitFor({ state: "visible" });
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.play());
  await page.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 8000 });

  // OS transport actions must navigate tracks and control the current audio element.
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.nexttrack());
  await page.getByRole("link", { name: "سورة البقرة", exact: true }).waitFor({ state: "visible" });
  await page.waitForFunction(() => [...document.querySelectorAll("audio")].some((audio) => audio.currentSrc.endsWith("/002.mp3")));
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.previoustrack());
  await page.getByRole("link", { name: "سورة الفاتحة", exact: true }).waitFor({ state: "visible" });
  await page.waitForFunction(() => [...document.querySelectorAll("audio")].some((audio) =>
    audio.currentSrc.endsWith("/001.mp3") && audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 4
  ), { timeout: 10000 });

  const seekResult = await page.evaluate(() => {
    const audio = document.querySelector("audio[data-recitation-audio]");
    window.__sakinaMediaSessionTest.handlers.seekto({ seekTime: 3 });
    return { currentTime: audio.currentTime, duration: audio.duration };
  });
  if (seekResult.duration <= 3 || seekResult.currentTime < 2.5) {
    throw new Error("Media Session seekto did not update the active audio position: " + JSON.stringify(seekResult));
  }
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.seekbackward({ seekOffset: 2 }));
  await page.waitForFunction(() => document.querySelector("audio[data-recitation-audio]").currentTime < 2);
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.seekforward({ seekOffset: 4 }));
  await page.waitForFunction(() => document.querySelector("audio[data-recitation-audio]").currentTime > 3);

  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.stop());
  await page.getByRole("button", { name: "تشغيل التلاوة" }).waitFor({ state: "visible" });
  const stoppedPosition = await page.locator("audio[data-recitation-audio]").evaluate((audio) => audio.currentTime);
  if (stoppedPosition > 0.25) throw new Error("Media Session stop did not reset playback position: " + stoppedPosition);
  await page.evaluate(() => window.__sakinaMediaSessionTest.handlers.play());
  await page.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 8000 });

  // Pause and resume must update the real audio element state.
  await page.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).click();
  await page.getByRole("button", { name: "تشغيل التلاوة" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "تشغيل التلاوة" }).click();
  await page.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 8000 });

  // Next and previous controls must request the corresponding exact surah URLs.
  await page.getByRole("button", { name: "السورة التالية" }).click();
  await page.getByRole("link", { name: "سورة البقرة", exact: true }).waitFor({ state: "visible" });
  await page.waitForFunction(() => [...document.querySelectorAll("audio")].some((audio) => audio.currentSrc.endsWith("/002.mp3")));
  await page.getByRole("button", { name: "السورة السابقة" }).click();
  await page.getByRole("link", { name: "سورة الفاتحة", exact: true }).waitFor({ state: "visible" });

  // A deterministic HTTP failure must produce the user-facing error and retry control.
  await page.getByRole("button", { name: "السورة التالية" }).click();
  await page.getByRole("link", { name: "سورة البقرة", exact: true }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "السورة التالية" }).click();
  await page.getByRole("link", { name: "سورة آل عمران", exact: true }).waitFor({ state: "visible" });
  await page.getByRole("alert").filter({ hasText: "تعذّر تحميل التلاوة" }).waitFor({ state: "visible", timeout: 10000 });
  await page.getByRole("button", { name: "إعادة تحميل التلاوة" }).waitFor({ state: "visible" });

  // The global player must survive route changes and replace the active reciter cleanly.
  await page.getByRole("link", { name: /جميع القرّاء/ }).click();
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible" });
  await page.getByRole("link", { name: /سعود الشريم/ }).click();
  await page.getByRole("heading", { name: "سعود الشريم" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "تشغيل سورة الفاتحة" }).click();
  await page.waitForFunction(() => {
    const audio = document.querySelector("audio[data-recitation-audio]");
    return Boolean(audio && audio.currentSrc.endsWith("/saud-shuraim/r1/001.mp3") && !audio.paused);
  }, { timeout: 12000 });
  await page.getByRole("link", { name: /جميع القرّاء/ }).click();
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible" });
  const navigationPlayback = await page.evaluate(() => ({
    source: document.querySelector("audio[data-recitation-audio]")?.currentSrc ?? "",
    paused: document.querySelector("audio[data-recitation-audio]")?.paused ?? true,
    recitationAudioCount: document.querySelectorAll("audio[data-recitation-audio]").length,
    playingAudioCount: [...document.querySelectorAll("audio")].filter((audio) => !audio.paused && !audio.ended).length,
  }));
  if (!navigationPlayback.source.endsWith("/saud-shuraim/r1/001.mp3") ||
      navigationPlayback.paused ||
      navigationPlayback.recitationAudioCount !== 1 ||
      navigationPlayback.playingAudioCount !== 1) {
    throw new Error("Global recitation playback did not survive navigation as a single active audio element: " + JSON.stringify(navigationPlayback));
  }

  // Switching reciters while the previous track is actively playing must replace it, not overlap it.
  await page.getByRole("link", { name: /سعود الشريم/ }).click();
  await page.getByRole("heading", { name: "سعود الشريم" }).waitFor({ state: "visible" });
  await page.getByRole("link", { name: /جميع القرّاء/ }).click();
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible" });
  await page.getByRole("link", { name: /عبدالرحمن السديس/ }).click();
  await page.getByRole("heading", { name: "عبدالرحمن السديس" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "تشغيل سورة الفاتحة" }).click();
  await page.waitForFunction(() => {
    const audio = document.querySelector("audio[data-recitation-audio]");
    return Boolean(audio && audio.currentSrc.endsWith("/abdulrahman-sudais/r1/001.mp3") && !audio.paused);
  }, { timeout: 12000 });
  const switchedPlayback = await page.evaluate(() => ({
    source: document.querySelector("audio[data-recitation-audio]")?.currentSrc ?? "",
    recitationAudioCount: document.querySelectorAll("audio[data-recitation-audio]").length,
    playingAudioCount: [...document.querySelectorAll("audio")].filter((audio) => !audio.paused && !audio.ended).length,
  }));
  if (!switchedPlayback.source.endsWith("/abdulrahman-sudais/r1/001.mp3") ||
      switchedPlayback.recitationAudioCount !== 1 ||
      switchedPlayback.playingAudioCount !== 1) {
    throw new Error("Switching reciters during active playback left duplicate or overlapping audio: " + JSON.stringify(switchedPlayback));
  }
  await page.getByRole("link", { name: /جميع القرّاء/ }).click();
  await page.getByRole("heading", { name: "القرّاء والتلاوات" }).waitFor({ state: "visible" });
  const afterSwitchNavigation = await page.evaluate(() => ({
    source: document.querySelector("audio[data-recitation-audio]")?.currentSrc ?? "",
    paused: document.querySelector("audio[data-recitation-audio]")?.paused ?? true,
    recitationAudioCount: document.querySelectorAll("audio[data-recitation-audio]").length,
    playingAudioCount: [...document.querySelectorAll("audio")].filter((audio) => !audio.paused && !audio.ended).length,
  }));
  if (!afterSwitchNavigation.source.endsWith("/abdulrahman-sudais/r1/001.mp3") ||
      afterSwitchNavigation.paused ||
      afterSwitchNavigation.recitationAudioCount !== 1 ||
      afterSwitchNavigation.playingAudioCount !== 1) {
    throw new Error("New reciter playback did not persist through navigation as a single active audio element: " + JSON.stringify(afterSwitchNavigation));
  }

  const dockLayout = await page.evaluate(() => {
    const dock = document.querySelector(".recitation-dock");
    const quickNav = document.querySelector('nav[aria-label="التنقل السريع"]');
    const main = document.querySelector("main");
    if (!dock || !quickNav || !main) return null;
    const dockRect = dock.getBoundingClientRect();
    const navRect = quickNav.getBoundingClientRect();
    return {
      dockTop: dockRect.top,
      dockBottom: dockRect.bottom,
      dockHeight: dockRect.height,
      navTop: navRect.top,
      navBottom: navRect.bottom,
      mainPaddingBottom: Number.parseFloat(getComputedStyle(main).paddingBottom),
      viewportHeight: window.innerHeight,
    };
  });
  if (!dockLayout ||
      dockLayout.dockTop < 0 ||
      dockLayout.dockBottom > dockLayout.navTop + 1 ||
      dockLayout.dockBottom > dockLayout.viewportHeight ||
      dockLayout.mainPaddingBottom < dockLayout.dockHeight) {
    throw new Error("Mobile recitation dock overlaps quick navigation or is not safely laid out: " + JSON.stringify(dockLayout));
  }
  const layout = await page.evaluate(() => ({
    direction: getComputedStyle(document.body).direction,
    viewportWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  if (layout.direction !== "rtl" || layout.documentWidth > layout.viewportWidth + 1) {
    throw new Error("Audio page mobile RTL/overflow check failed: " + JSON.stringify(layout));
  }
  if (pageErrors.length) throw new Error("Browser page errors: " + pageErrors.join(" | "));
  if (!requested.some((path) => path.endsWith("/001.mp3")) ||
      !requested.some((path) => path.endsWith("/002.mp3")) ||
      !requested.some((path) => path.endsWith("/003.mp3"))) {
    throw new Error("Expected all three surah requests; observed: " + JSON.stringify(requested));
  }

  // Chromium additionally decodes real MP3 files from several independent reciter paths.
  // Other engines retain deterministic WAV fixtures for cross-browser UI-state coverage.
  if (browserName === "chromium") {
    const realSamples = [
      { id: "sudais", name: "عبدالرحمن السديس", path: "abdulrahman-sudais/r1", nextSurah: "002" },
      { id: "shuraim", name: "سعود الشريم", path: "saud-shuraim/r1" },
      { id: "maher", name: "ماهر المعيقلي", path: "maher-muaiqly/r1" },
      { id: "afasy", name: "مشاري العفاسي", path: "mishary-alafasy/r1" },
      { id: "abdulbasit", name: "عبدالباسط عبدالصمد", path: "abdulbasit-abdulsamad/r3", nextSurah: "002" },
      { id: "minshawi", name: "محمد صديق المنشاوي", path: "muhammad-minshawi/r1", nextSurah: "002" },
      { id: "husary", name: "محمود خليل الحصري", path: "mahmoud-husary/r1" },
      { id: "mustafa-ismail", name: "مصطفى إسماعيل", path: "mustafa-ismail/r1" },
      { id: "shatri", name: "شيخ أبو بكر الشاطري", path: "abubakr-shatri/r1" },
      { id: "fares", name: "فارس عباد", path: "fares-abbad/r1" },
      { id: "tablawi", name: "محمد محمود الطبلاوي", path: "muhammad-tablawi/r1", nextSurah: "002" },
      { id: "banna", name: "محمود علي البنا", path: "mahmoud-banna/r1" },
      { id: "naina", name: "أحمد نعينع", path: "ahmad-naina/r1" },
      { id: "ajmi", name: "أحمد بن علي العجمي", path: "ahmad-ajmi/r1" },
      { id: "saad-ghamdi", name: "سعد الغامدي", path: "saad-ghamdi/r1" },
      { id: "qatami", name: "ناصر القطامي", path: "nasser-qatami/r1" },
      { id: "yasser-dosari", name: "ياسر الدوسري", path: "yasser-dosari/r1" },
      // Hazza's verified catalog starts 1, 6, 8...; next after Al-Fatiha is Al-An'am.
      { id: "hazza", name: "هزاع البلوشي", path: "hazza-balushi/r1", nextSurah: "006" },
    ];
    const liveResults = [];
    const livePage = await context.newPage();
    for (const sample of realSamples) {
      await livePage.goto(baseURL + "/audio/reciter/" + sample.id, { waitUntil: "domcontentloaded" });
      await livePage.getByRole("heading", { name: sample.name }).waitFor({ state: "visible", timeout: 20000 });
      await livePage.getByRole("button", { name: "تشغيل سورة الفاتحة" }).click();
      await livePage.waitForFunction(() => {
        const audio = document.querySelector("audio[data-recitation-audio]");
        return Boolean(audio && audio.readyState >= 3 && !audio.error && Number.isFinite(audio.duration) && audio.duration > 0);
      }, { timeout: 30000 });
      const liveAudio = await livePage.locator("audio[data-recitation-audio]").evaluate((audio) => ({
        currentSrc: audio.currentSrc,
        readyState: audio.readyState,
        duration: audio.duration,
        error: audio.error?.code ?? null,
      }));
      const expectedUrl = "https://cdn.mp3quran.net/audio/" + sample.path + "/001.mp3";
      if (liveAudio.currentSrc !== expectedUrl || liveAudio.readyState < 3 ||
          liveAudio.duration <= 0 || liveAudio.error !== null) {
        throw new Error("Real CDN Al-Fatiha MP3 failed for " + sample.id + ": " + JSON.stringify(liveAudio));
      }
      await livePage.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 10000 });
      await livePage.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).click();
      await livePage.getByRole("button", { name: "تشغيل التلاوة" }).waitFor({ state: "visible" });
      const paused = await livePage.locator("audio[data-recitation-audio]").evaluate((audio) => audio.paused);
      if (!paused) throw new Error("Real CDN Al-Fatiha MP3 did not pause for " + sample.id);
      liveResults.push({ reciter: sample.id, surah: "001", ...liveAudio, paused });

      if (sample.nextSurah) {
        // Check a second genuine file for a representative subset, respecting each catalog's actual order.
        await livePage.getByRole("button", { name: "تشغيل التلاوة" }).click();
        await livePage.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).waitFor({ state: "visible", timeout: 10000 });
        await livePage.getByRole("button", { name: "السورة التالية" }).click();
        await livePage.waitForFunction(() => {
          const audio = document.querySelector("audio[data-recitation-audio]");
          return Boolean(audio && audio.readyState >= 3 && !audio.error && Number.isFinite(audio.duration) && audio.duration > 0);
        }, { timeout: 30000 });
        const nextAudio = await livePage.locator("audio[data-recitation-audio]").evaluate((audio) => ({
          currentSrc: audio.currentSrc,
          readyState: audio.readyState,
          duration: audio.duration,
          error: audio.error?.code ?? null,
        }));
        const expectedNextUrl = "https://cdn.mp3quran.net/audio/" + sample.path + "/" + sample.nextSurah + ".mp3";
        if (nextAudio.currentSrc !== expectedNextUrl || nextAudio.readyState < 3 ||
            nextAudio.duration <= 0 || nextAudio.error !== null) {
          throw new Error("Real CDN next-surah MP3 failed for " + sample.id + ": " + JSON.stringify(nextAudio));
        }
        await livePage.getByRole("button", { name: "إيقاف التلاوة مؤقتًا" }).click();
        await livePage.getByRole("button", { name: "تشغيل التلاوة" }).waitFor({ state: "visible" });
        const nextPaused = await livePage.locator("audio[data-recitation-audio]").evaluate((audio) => audio.paused);
        if (!nextPaused) throw new Error("Real CDN next-surah MP3 did not pause for " + sample.id);
        liveResults.push({ reciter: sample.id, surah: sample.nextSurah, ...nextAudio, paused: nextPaused });
      }
    }
    // Exercise middle and final catalog entries for every reciter, beyond the initial-sample smoke test.
    // Playback must advance in real time; metadata/HTTP success alone is not counted.
    const extendedResults = [];
    for (const sample of realSamples) {
      const extraSurahs = sample.id === "hazza" ? ["069", "114"] : ["057", "114"];
      for (const surah of extraSurahs) {
        const url = "https://cdn.mp3quran.net/audio/" + sample.path + "/" + surah + ".mp3";
        const playback = await livePage.evaluate(async (sourceUrl) => {
          const audio = document.createElement("audio");
          audio.preload = "auto";
          audio.src = sourceUrl;
          document.body.appendChild(audio);
          const cleanup = () => { audio.pause(); audio.removeAttribute("src"); audio.load(); audio.remove(); };
          try {
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(() => reject(new Error("Timed out waiting for MP3 metadata")), 25000);
              audio.addEventListener("loadedmetadata", () => { clearTimeout(timeout); resolve(); }, { once: true });
              audio.addEventListener("error", () => { clearTimeout(timeout); reject(new Error("MP3 media error " + (audio.error?.code ?? "unknown"))); }, { once: true });
              audio.load();
            });
            if (!Number.isFinite(audio.duration) || audio.duration <= 0) throw new Error("Invalid MP3 duration");
            await audio.play();
            const startedAt = performance.now();
            while (audio.currentTime < 1.25 && performance.now() - startedAt < 12000) {
              if (audio.error) throw new Error("MP3 playback error " + audio.error.code);
              await new Promise((resolve) => setTimeout(resolve, 100));
            }
            if (audio.currentTime < 1.0) throw new Error("MP3 playback clock did not advance");
            const result = { currentSrc: audio.currentSrc, duration: audio.duration, currentTime: audio.currentTime, readyState: audio.readyState };
            cleanup();
            return result;
          } catch (error) {
            cleanup();
            throw error;
          }
        }, url);
        if (playback.currentSrc !== url || playback.duration <= 0 || playback.currentTime < 1.0) {
          throw new Error("Extended real MP3 playback failed for " + sample.id + "/" + surah + ": " + JSON.stringify(playback));
        }
        extendedResults.push({ reciter: sample.id, surah, ...playback });
      }
    }
    console.log("PASS: Extended real CDN playback advanced for " + extendedResults.length + " middle/final MP3 samples across all " + realSamples.length + " reciters: " + JSON.stringify(extendedResults));
    console.log("PASS: Chromium decoded real CDN MP3s and paused playback for " + liveResults.length + " reciter/surah samples across " + realSamples.length + " reciters: " + JSON.stringify(liveResults));
    await livePage.close();
  }

  // Verify sparse reciter navigation follows the verified catalog, not numeric neighbors.
  const hazzaPage = await context.newPage();
  await hazzaPage.route("https://cdn.mp3quran.net/audio/**", async (route) => {
    const url = new URL(route.request().url());
    requested.push(url.pathname);
    if (url.pathname.endsWith("/003.mp3")) {
      await route.fulfill({ status: 503, contentType: "text/plain", body: "simulated source outage" });
      return;
    }
    await route.fulfill({ status: 200, contentType: "audio/wav", body: wav, headers: { "Accept-Ranges": "bytes" } });
  });
  await hazzaPage.goto(baseURL + "/audio/reciter/hazza", { waitUntil: "domcontentloaded" });
  await hazzaPage.getByRole("heading", { name: "هزاع البلوشي" }).waitFor({ state: "visible", timeout: 20000 });
  if (await hazzaPage.getByRole("heading", { name: "البقرة", exact: true }).count() !== 0) {
    throw new Error("Hazza's unavailable Al-Baqarah surah was incorrectly listed.");
  }
  await hazzaPage.getByRole("button", { name: "تشغيل سورة الفاتحة" }).click();
  const hazzaPrevious = hazzaPage.getByRole("button", { name: "السورة السابقة" });
  if (!(await hazzaPrevious.isDisabled())) throw new Error("Previous-surah control should be disabled at Hazza's first available surah.");
  await hazzaPage.getByRole("button", { name: "السورة التالية" }).click();
  await hazzaPage.waitForFunction(() => {
    const audio = document.querySelector("audio[data-recitation-audio]");
    return Boolean(audio?.currentSrc.endsWith("/006.mp3"));
  }, { timeout: 10000 });
  await hazzaPage.getByRole("button", { name: "تشغيل سورة الناس" }).click();
  const hazzaNext = hazzaPage.getByRole("button", { name: "السورة التالية" });
  if (!(await hazzaNext.isDisabled())) throw new Error("Next-surah control should be disabled at Hazza's final available surah.");
  await hazzaPage.close();

  // The Quran page must disable playback when the chosen reciter lacks this surah.
  const quranPage = await context.newPage();
  await quranPage.route("https://cdn.mp3quran.net/audio/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "audio/wav", body: wav, headers: { "Accept-Ranges": "bytes" } });
  });
  await quranPage.goto(baseURL + "/quran?surah=2&ayah=1", { waitUntil: "domcontentloaded" });
  await quranPage.getByRole("heading", { name: "سورة البقرة" }).waitFor({ state: "visible", timeout: 20000 });
  const reciterSelect = quranPage.getByRole("combobox", { name: "قارئ تلاوة السورة" });
  await reciterSelect.click();
  await quranPage.getByRole("option", { name: "هزاع البلوشي" }).click();
  const unavailablePlay = quranPage.getByRole("button", { name: "استماع للسورة" });
  if (!(await unavailablePlay.isDisabled())) {
    throw new Error("Quran page allowed playback of Al-Baqarah for Hazza, which is absent from his catalog.");
  }
  await quranPage.getByRole("status").filter({ hasText: "هذه السورة غير مدرجة" }).waitFor({ state: "visible" });
  await quranPage.close();

  console.log("PASS: " + browserName + " recitation player start/loading/pause/resume/next/previous/network-error/retry UI, sparse catalog boundaries, Quran-page availability guard, and RTL layout.");
  console.log(JSON.stringify({ browser: browserName, requested, layout, pageErrors }));
  await context.close();
} finally {
  await browser.close();
  server.kill("SIGTERM");
}
