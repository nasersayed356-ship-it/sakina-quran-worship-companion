import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  audioUrl,
  nextAvailableSurah,
  parseRecitersResponse,
  groupRecitersByPerson,
  reciterById,
  reciterPersonById,
  searchReciterPeople,
  searchReciters,
} from "@/lib/recitations";

const payload = {
  reciters: [
    {
      id: 12,
      name: "قارئ تجريبي",
      moshaf: [
        {
          id: 120,
          name: "حفص عن عاصم - مرتل",
          server: "https://server7.mp3quran.net/sample",
          surah_total: 3,
          moshaf_type: 11,
          surah_list: "1,2,18",
        },
        {
          id: 121,
          name: "ورش عن نافع",
          server: "https://server8.mp3quran.net/sample/",
          surah_total: 1,
          moshaf_type: 51,
          surah_list: "1",
        },
      ],
    },
    {
      id: 13,
      name: "قارئة تجريبية",
      moshaf: [{
        id: 130,
        name: "قالون عن نافع",
        server: "https://server9.mp3quran.net/sample/",
        surah_total: 114,
        moshaf_type: 51,
        surah_list: Array.from({ length: 114 }, (_, index) => index + 1).join(","),
      }],
    },
  ],
};

describe("legacy adhan archive review boundary", () => {
  it("distinguishes verified archive metadata from unperformed audio and rights review", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("إحالات إلى صفحات أرشيفية مستقلة لتسجيلات الأذان");
    expect(library).toContain("حدود التوثيق: توثيق الرابط يعني مطابقة صفحة الأرشيف وعنوانها وبياناتها المتاحة فقط");
    expect(library).toContain("ولا يعني الاستماع إلى الملف أو التحقق من سلامة الصوت");
    expect(library).toContain("لا تُفترض إتاحة كل تسجيل للتنزيل");
    expect(library).toContain("قبل مراجعته صوتيًا والتحقق من الإذن اللازم");
  });
});

describe("legacy adhan archive metadata", () => {
  it("preserves the official archive wording for Abdul Rahim Duwidar without claiming audio review", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("الأذان بصوت المبتهل الشيخ عبد الرحيم دويدار");
    expect(library).toContain("عنوان صفحة الأرشيف الرسمي يصفه صراحةً بأنه «المبتهل الشيخ عبد الرحيم دويدار»");
    expect(library).toContain("ولا يعني ذلك فحص الأداء أو المصاحبة الصوتية أو حقوق إعادة الاستخدام");
    expect(library).toContain("https://misrquran.gov.eg/audio-details/a1bc4f40-f0b4-472e-8c80-eb9615c44350");
  });
});

describe("rare ibtihal and tawashih archive review boundary", () => {
  it("does not imply that archive links have passed the vocal-only audio review", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("تنبيه خاص بالابتهالات والتواشيح");
    expect(library).toContain("لم يُفحص كل تسجيل للتحقق من خلوه من الآلات الموسيقية أو الإيقاعات أو المؤثرات");
    expect(library).toContain("لا يُعتمد أي تسجيل ضمن مكتبة سكينة الصوتية المختارة قبل الاستماع إليه ومراجعته");
    expect(library).toContain("ولا يُنزّل أو يُعاد نشره دون إذن واضح");
  });
});

describe("mixed adhan and ibtihal archive attribution", () => {
  it("keeps the Toukhi archive item separate and exposes its conflicting attribution", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("مادة إذاعية مركّبة — ابتهال وأذان");
    expect(library).toContain("ابتهال وأذان الفجر — الطوخي (اختلاف في الاسم)");
    expect(library).toContain("عنوانًا ينسب المادة إلى الشيخ محمد الطوخي");
    expect(library).toContain("وصف الصفحة اسم الشيخ أحمد الطوخي");
    expect(library).toContain("ولا نصنفها تسجيل أذان منفردًا أو ابتهالًا خالصًا");
    expect(library).toContain("لم يُفحص الصوت نفسه أو خلوه من المؤثرات");
  });
});

describe("explicit archive performer attribution", () => {
  it("keeps explicit Talat Hawash metadata consistent and leaves the unnamed item unattributed", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const adook = library.split("\n").find((line) => line.includes("40ab47ba-0b8d-46f9-9db7-570d7ae66712"));
    const praise = library.split("\n").find((line) => line.includes("5404f7c7-9660-4665-a258-23eb3b1fa5df"));
    const unnamed = library.split("\n").find((line) => line.includes("8344276a-804e-470e-95e4-92bcdef952c7"));
    expect(adook).toContain("طلعت هواش");
    expect(adook).not.toContain("تُترك النسبة غير المذكورة");
    expect(praise).toContain("طلعت هواش");
    expect(praise).not.toContain("تُترك النسبة غير المذكورة");
    expect(unnamed).toContain("تُترك النسبة غير المذكورة");
  });
});

describe("same-title tawashih archive records", () => {
  it("keeps the two official يا أيها المختار records distinct by source identity and attribution", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("سيد عطية ندا — تواشيح «يا أيها المختار»");
    expect(library).toContain("https://misrquran.gov.eg/episodedetails/80fa5ceb-bf58-47ab-9565-bc1e2fcae5ca");
    expect(library).toContain("يا أيها المختار — تواشيح للشيخ نصر الدين طوبار");
    expect(library).toContain("https://misrquran.gov.eg/audio-details/c786ee10-c786-4173-8826-34c9e5200b5b");
    expect(library).toContain("لا ندمج السجلين ولا ننسب أحدهما إلى الآخر");
    expect(library).toContain("لا يُفترض تطابق الأداء أو الملف");
  });
});

describe("archive source array syntax guard", () => {
  it("keeps a comma after every archive record except the final array item", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const arrayBody = library.match(/const RARE_RECITATION_SOURCES = \[([\s\S]*?)\n\];/)?.[1];
    expect(arrayBody).toBeTruthy();
    const records = (arrayBody ?? "").split("\n").filter((line) => line.trim().startsWith("{"));
    expect(records.length).toBeGreaterThan(0);
    records.forEach((line, index) => {
      if (index < records.length - 1) expect(line.trimEnd()).toMatch(/},\s*$/);
      else expect(line.trimEnd()).toMatch(/},?\s*$/);
    });
  });
});

describe("mixed archive material classification", () => {
  it("clearly distinguishes compound radio evenings from standalone recitations", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const compoundEvening = library.split("\n").find((line) => line.includes("b9c6b8db-6fd3-451a-8aa1-b9a57e4964a7"));
    const standaloneIbtihal = library.split("\n").find((line) => line.includes("40ab47ba-0b8d-46f9-9db7-570d7ae66712"));
    expect(compoundEvening).toContain("أمسية دينية مركبة");
    expect(compoundEvening).toContain("تلاوة الشحات محمد أنور وابتهالات علي محمد الزاوي وكلمة دينية");
    expect(standaloneIbtihal).toContain("ابتهال مستقل");
    expect(library).toContain("هذا الفهرس يجمع أنواعًا مختلفة من مواد الأرشيف");
    expect(library).toContain("ولا تقسيمها إلى ملفات مستقلة");
    expect(library).toContain("ولا تمنح حق التنزيل أو إعادة النشر");
  });
});

describe("rare audio archive source list", () => {
  it("uses unique source identity even when two entries share an archive URL", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const block = library.match(/const RARE_RECITATION_SOURCES = \[([\s\S]*?)\n\];/)?.[1];
    expect(block).toBeTruthy();
    const entries = [...(block ?? "").matchAll(/title: "([^"]+)"[^\n]*href: "([^"]+)"/g)];
    expect(entries.length).toBeGreaterThan(0);
    const identities = entries.map((entry) => `${entry[1]}:${entry[2]}`);
    expect(new Set(identities).size).toBe(identities.length);
    expect(library).toContain('key={`${source.title}:${source.href}`}');
  });

  it("requires complete metadata and secure external links for every archive record", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const block = library.match(/const RARE_RECITATION_SOURCES = \[([\s\S]*?)\n\];/)?.[1];
    expect(block).toBeTruthy();
    const records = (block ?? "").split("\n").filter((line) => line.trim().startsWith("{"));
    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      expect(record).toMatch(/(?:["']?title["']?)\s*:\s*["'][^"']+["']/);
      expect(record).toMatch(/(?:["']?type["']?)\s*:\s*["'][^"']+["']/);
      expect(record).toMatch(/(?:["']?description["']?)\s*:\s*["'][^"']+["']/);
      expect(record).toMatch(/(?:["']?href["']?)\s*:\s*["']https:\/\//);
      expect(record).toMatch(/(?:["']?note["']?)\s*:\s*["'][^"']+["']/);
    }
  });
});

describe("global recitation player lifecycle", () => {
  it("starts a newly selected recitation synchronously from the user action, not a track effect", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    const startTrack = player.split("const startTrack = useCallback((next: Track) => {")[1]?.split("}, [begin]);")[0] ?? "";
    expect(startTrack).toContain("audio.src = url;");
    expect(startTrack.indexOf("audio.src = url;")).toBeLessThan(startTrack.indexOf("begin();"));
    expect(player).not.toContain("audio.src = url; audio.load(); begin();");
    expect(player).toContain("else startTrack(next);");
    expect(player).toContain("if (surah) startTrack({ ...track, surah,");
  });

  it("ignores stale play promise rejections after a newer attempt starts", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("const playAttemptRef = useRef(0);");
    expect(player).toContain("const attempt = ++playAttemptRef.current;");
    expect(player).toContain("if (!mountedRef.current || playAttemptRef.current !== attempt) return;");
  });

  it("surfaces an offline failure only when the selected source lacks buffered future data", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("const isOffline = !navigator.onLine;");
    expect(player).toContain("audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA");
    expect(player).toContain("setError(true);");
    expect(player).toContain("setLoading(false);");
    expect(player).toContain("audio.pause();");
    expect(player).toContain("setPlaying(false);");
    expect(player).not.toContain("disabled={offline} onClick={() => { ref.current?.load(); begin(); }}");
    expect(player).toContain('window.addEventListener("online", update)');
    expect(player).toContain('window.addEventListener("offline", update)');
    expect(player).not.toContain('window.addEventListener("online", () => begin())');
  });

  it("does not autoplay a recitation when connectivity returns", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    const connectivity = player.split("useEffect(() => {")[1]?.split("}, []);")[0] ?? "";
    expect(connectivity).toContain("setOffline(isOffline)");
    expect(connectivity).not.toContain("begin()");
    expect(connectivity).not.toContain("audio.play()");
  });

  it("ignores delayed media events from a previously selected recitation source", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("const sourceRef = useRef<string | null>(null);");
    expect(player).toContain("sourceRef.current = url;");
    expect(player).toContain("const isCurrentSource = (audio: HTMLAudioElement) =>");
    expect(player).toContain("return source !== null && audio.currentSrc === new URL(source, document.baseURI).href;");
    expect(player).toContain("onEnded={(e) => {");
    expect(player).toContain("!isCurrentSource(audio) || !audio.ended");
    expect(player).toContain("if (!isCurrentSource(e.currentTarget)) return;");
    expect(player).toContain("window.addEventListener(\"online\", update)");
    expect(player).toContain("window.addEventListener(\"offline\", update)");
    expect(player).toContain("onStalled=");
    expect(player).toContain("sourceRef.current = null;");
  });

  it("ignores a delayed pause event if the newly selected source is already playing", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("onPause={(e) => {");
    expect(player).toContain("!isCurrentSource(audio) || !audio.paused");
    expect(player).toContain("onEnded={(e) => {");
    expect(player).toContain("!isCurrentSource(audio) || !audio.ended");
  });

  it("invalidates a pending play rejection when the user pauses the current source", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("onPause={(e) => {");
    expect(player).toContain("++playAttemptRef.current; setPlaying(false); setLoading(false);");
    expect(player).toContain("if (!mountedRef.current || playAttemptRef.current !== attempt) return;");
  });

  it("releases the audio source on provider unmount and explicit close", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("audio.removeAttribute(\"src\");");
    expect(player).toContain("audio.pause();");
    expect(player).toContain("audio.load();");
    expect(player).toContain("const audio = ref.current;");
    expect(player).toContain("return () => {");
    expect(player).toContain("mountedRef.current = false;");
    expect(player).toContain("sourceRef.current = null;");
    expect(player).toContain("setTrack(null);");
    expect(player).toContain("ref.current?.pause();");
    expect(player).toContain("ref.current?.removeAttribute(\"src\");");
    expect(player).toContain("setPlaying(false); setLoading(false); setTime(0); setDuration(0); setError(false); setRepeatSurah(false); setTrack(null);");
  });

  it("keeps the recitation provider above route content so navigation does not stop playback", () => {
    const root = readFileSync("src/routes/__root.tsx", "utf8");
    expect(root).toContain("<RecitationProvider>");
    expect(root).toContain("<AppShell>");
    expect(root.indexOf("<RecitationProvider>")).toBeLessThan(root.indexOf("<AppShell>"));
    expect(root).toContain("<Outlet />");
  });
});

describe("personal Arabic audio lifecycle", () => {
  it("imports the shared playback coordinator before using it", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain('import { pauseOtherAudio } from "@/lib/audio-playback";');
    expect(player).toContain("pauseOtherAudio(audio)");
  });

  it("shows a retryable offline error for personal audio without enough buffered data", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain("const isOffline = !navigator.onLine;");
    expect(player).toContain("audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA");
    expect(player).toContain("setError(true);");
    expect(player).toContain("audio.pause();");
    expect(player).toContain("setPlaying(false);");
    expect(player).toContain('window.addEventListener("online", update)');
    expect(player).toContain('window.addEventListener("offline", update)');
  });

  it("does not call play automatically when personal audio connectivity returns", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    const connectivity = player.split("useEffect(() => {")[1]?.split("}, []);")[0] ?? "";
    expect(connectivity).toContain("setOffline(isOffline)");
    expect(connectivity).not.toContain("audio.play()");
  });

  it("does not preload every personal recording before the user chooses to play it", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain('preload="none"');
    expect(player).not.toContain('preload="metadata"');
  });

  it("routes both global recitations and personal recordings through the same playback coordinator", () => {
    const personal = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    const recitations = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(personal).toContain("pauseOtherAudio(audio)");
    expect(recitations).toContain("pauseOtherAudio(audio)");
    expect(recitations).toContain('from "@/lib/audio-playback"');
  });

  it("ignores stale play rejections after the source changes or playback is paused", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain("const playAttemptRef = useRef(0);");
    expect(player).toContain("++playAttemptRef.current;\n    setError(false);");
    expect(player).toContain("if (mountedRef.current && playAttemptRef.current === attempt) { setLoading(false); setError(true); }");
    expect(player).toContain("onPause={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.paused) return; ++playAttemptRef.current; setLoading(false); setPlaying(false); }}");
  });

  it("ignores delayed pause and ended events after a new personal audio source starts", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain('onPause={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.paused) return;');
    expect(player).toContain('onEnded={(e) => { const audio = e.currentTarget; if (isCurrentSource(audio) && audio.ended) { setLoading(false); setPlaying(false); } }}');
  });

  it("ignores a delayed media error for a source that is no longer selected", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain("const sourceRef = useRef(src);");
    expect(player).toContain("const expectedSrc = new URL(sourceRef.current, document.baseURI).href;");
    expect(player).toContain("return audio.currentSrc === expectedSrc;");
    expect(player).toContain("onError={(e) => { if (isCurrentSource(e.currentTarget)) { setLoading(false); setError(true); } }}");
    expect(player).toContain("const isCurrentSource = (audio: HTMLAudioElement) =>");
    expect(player).toContain("if (!isCurrentSource(audio)) return;");
    expect(player).toContain("onEnded={(e) => { const audio = e.currentTarget; if (isCurrentSource(audio) && audio.ended) { setLoading(false); setPlaying(false); } }}");
    expect(player).toContain("if (isCurrentSource(e.currentTarget)) setTime(e.currentTarget.currentTime);");
    expect(player).toContain("window.addEventListener(\"online\", update)");
    expect(player).toContain("window.addEventListener(\"offline\", update)");
  });

  it("ignores empty currentSrc until the browser confirms the selected source", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain("return audio.currentSrc === expectedSrc;");
    expect(player).not.toContain("return !audio.currentSrc || audio.currentSrc === expectedSrc;");
  });

  it("releases personal audio resources when its component unmounts", () => {
    const player = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(player).toContain("const audio = ref.current;");
    expect(player).toContain("audio.pause();");
    expect(player).toContain("audio.removeAttribute(\"src\");");
    expect(player).toContain("audio.load();");
  });
});

describe("MP3Quran live recitation catalog", () => {
  it("flattens each reciter's moshaf into a separate selectable entry", () => {
    const entries = parseRecitersResponse(payload);
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.id)).toEqual(["120", "121", "130"]);
    expect(entries[0]?.name).toBe("قارئ تجريبي");
    expect(entries[0]?.moshafName).toBe("حفص عن عاصم - مرتل");
    expect(entries[1]?.moshafName).toBe("ورش عن نافع");
    expect(entries[0]?.surahs).toEqual([1, 2, 18]);
  });

  it("uses the exact server and only the published surah list", () => {
    const entries = parseRecitersResponse(payload);
    const hafs = reciterById(entries, "120");
    if (!hafs) throw new Error("Missing test moshaf");
    expect(audioUrl(hafs, 18)).toBe("https://server7.mp3quran.net/sample/018.mp3");
    expect(audioUrl(hafs, 3)).toBeNull();
    expect(audioUrl(hafs, 115)).toBeNull();
    expect(audioUrl(hafs, 1.5)).toBeNull();
  });

  it("revalidates the audio host at the URL construction boundary", () => {
    const entries = parseRecitersResponse(payload);
    const hafs = reciterById(entries, "120");
    if (!hafs) throw new Error("Missing test moshaf");
    expect(audioUrl({ ...hafs, server: "https://evil.example/audio/" }, 1)).toBeNull();
    expect(audioUrl({ ...hafs, server: "https://evil.mp3quran.net/audio/" }, 1)).toBeNull();
    expect(audioUrl({ ...hafs, server: "https://cdn.mp3quran.net/audio/" }, 1)).toBeNull();
    expect(audioUrl({ ...hafs, server: "http://server7.mp3quran.net/sample/" }, 1)).toBeNull();
    expect(audioUrl({ ...hafs, server: "https://server7.mp3quran.net/sample/?redirect=evil" }, 1)).toBeNull();
  });

  it("normalizes trailing slashes and rejects untrusted or insecure audio hosts", () => {
    const entries = parseRecitersResponse({
      reciters: [{
        id: 1,
        name: "قارئ",
        moshaf: [
          { id: 1, name: "مصدر صحيح", server: "https://server.mp3quran.net/a", surah_total: 1, surah_list: "1" },
          { id: 2, name: "مصدر غير آمن", server: "http://server.mp3quran.net/a/", surah_total: 1, surah_list: "1" },
          { id: 3, name: "مضيف غير موثوق", server: "https://example.com/a/", surah_total: 1, surah_list: "1" },
          { id: 4, name: "عنوان يحوي بيانات اعتماد", server: "https://user:pass@server.mp3quran.net/a/", surah_total: 1, surah_list: "1" },
          { id: 5, name: "عنوان يحوي استعلامًا", server: "https://server.mp3quran.net/a/?next=example", surah_total: 1, surah_list: "1" },
        ],
      }],
    });
    expect(entries.map((entry) => entry.id)).toEqual(["1"]);
    expect(entries[0]?.server).toBe("https://server.mp3quran.net/a/");
  });

  it("ignores malformed surah numbers, removes duplicates, and sorts coverage", () => {
    const entries = parseRecitersResponse({
      reciters: [{
        id: 2,
        name: "قارئ",
        moshaf: [{ id: 2, name: "مصدر", server: "https://server.mp3quran.net/a/", surah_total: 4, surah_list: "18,1,1,0,115,x,2" }],
      }],
    });
    expect(entries[0]?.surahs).toEqual([1, 2, 18]);
  });


  it("accepts only decimal integer tokens in the source surah list", () => {
    const entries = parseRecitersResponse({
      reciters: [{
        id: 7,
        name: "قارئ",
        moshaf: [{
          id: 70,
          name: "مصدر",
          server: "https://server.mp3quran.net/a/",
          surah_list: "1,1e2,1.0,+2, 003,114,115",
        }],
      }],
    });
    expect(entries[0]?.surahs).toEqual([1, 3, 114]);
  });

  it("uses surah_list as the coverage source even if surah_total disagrees", () => {
    const entries = parseRecitersResponse({
      reciters: [{
        id: 8,
        name: "قارئ",
        moshaf: [{ id: 80, name: "مصدر", server: "https://server.mp3quran.net/a/", surah_total: 114, surah_list: "1,18" }],
      }],
    });
    expect(entries[0]?.declaredSurahTotal).toBe(114);
    expect(entries[0]?.surahs).toEqual([1, 18]);
  });


  it("rejects out-of-range declared totals without changing actual surah coverage", () => {
    const entries = parseRecitersResponse({
      reciters: [{
        id: 9,
        name: "قارئ",
        moshaf: [
          { id: 91, name: "عدد سالب", server: "https://server.mp3quran.net/a/", surah_total: -1, surah_list: "1,2" },
          { id: 92, name: "عدد أكبر من المصحف", server: "https://server.mp3quran.net/b/", surah_total: 115, surah_list: "1,2" },
          { id: 93, name: "عدد كسري", server: "https://server.mp3quran.net/c/", surah_total: 2.5, surah_list: "1,2" },
          { id: 94, name: "عدد صحيح", server: "https://server.mp3quran.net/d/", surah_total: 2, surah_list: "1,2" },
        ],
      }],
    });

    expect(entries.map((entry) => entry.declaredSurahTotal)).toEqual([null, null, null, 2]);
    expect(entries.every((entry) => entry.surahs.join(",") === "1,2")).toBe(true);
  });

  it("ignores duplicate moshaf IDs because the API defines them as unique", () => {
    const entries = parseRecitersResponse({
      reciters: [
        { id: 12, name: "القارئ الأول", moshaf: [{ id: 120, name: "حفص", server: "https://server7.mp3quran.net/first", surah_total: 1, surah_list: "1" }] },
        { id: 13, name: "القارئ الثاني", moshaf: [{ id: 120, name: "ورش", server: "https://server8.mp3quran.net/second", surah_total: 1, surah_list: "2" }] },
      ],
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.reciterId).toBe(12);
    expect(entries[0]?.name).toBe("القارئ الأول");
    expect(entries[0]?.server).toBe("https://server7.mp3quran.net/first/");
  });

  it("rejects blank reciter and moshaf names instead of rendering empty choices", () => {
    expect(() => parseRecitersResponse({
      reciters: [
        { id: 1, name: "   ", moshaf: [{ id: 11, name: "مصدر", server: "https://server.mp3quran.net/a", surah_total: 1, surah_list: "1" }] },
        { id: 2, name: "قارئ", moshaf: [{ id: 22, name: "   ", server: "https://server.mp3quran.net/b", surah_total: 1, surah_list: "1" }] },
      ],
    })).toThrow("لم يتضمن فهرس MP3Quran");
  });

  it("rejects an unexpected or empty API response", () => {
    expect(() => parseRecitersResponse({})).toThrow("صيغة فهرس القراء غير متوقعة");
    expect(() => parseRecitersResponse({ reciters: [] })).toThrow("لم يتضمن فهرس MP3Quran");
  });

  it("keeps the Minshawi teaching mushaf as its own complete dynamic recording", () => {
    const surahList = Array.from({ length: 114 }, (_, index) => index + 1).join(",");
    const entries = parseRecitersResponse({
      reciters: [{
        id: 112,
        name: "محمد صديق المنشاوي",
        moshaf: [{
          id: 114,
          name: "المصحف المعلم - المصحف المعلم",
          server: "https://server10.mp3quran.net/minsh/Almusshaf-Al-Mo-lim/",
          surah_total: 114,
          surah_list: surahList,
        }],
      }],
    });
    const teaching = searchReciters(entries, "المصحف المعلم")[0];
    expect(teaching?.name).toBe("محمد صديق المنشاوي");
    expect(teaching?.surahs).toHaveLength(114);
    expect(audioUrl(teaching!, 114)).toBe("https://server10.mp3quran.net/minsh/Almusshaf-Al-Mo-lim/114.mp3");
  });

  it("keeps the verified Husary teaching-mushaf catalogue as a source link, not a fabricated MP3Quran entry", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("المصحف المعلم — محمود خليل الحصري");
    expect(library).toContain("https://audio.islamweb.com/audio/quran/souras/463/");
    expect(library).toContain("114 مادة مفهرسة");
    expect(library).toContain("لم نتحقق من حقوق تنزيل أو إعادة نشر التسجيلات");
  });

  it("searches by both reciter name and moshaf/rewayah name", () => {
    const entries = parseRecitersResponse(payload);
    expect(searchReciters(entries, "قارئ تجريبي").map((entry) => entry.id)).toEqual(["120", "121"]);
    expect(searchReciters(entries, "ورش").map((entry) => entry.id)).toEqual(["121"]);
  });

  it("navigates only available surahs and does not wrap or guess", () => {
    const entries = parseRecitersResponse(payload);
    const hafs = reciterById(entries, "120");
    if (!hafs) throw new Error("Missing test moshaf");
    expect(nextAvailableSurah(hafs, 1, -1)).toBeNull();
    expect(nextAvailableSurah(hafs, 2, 1)).toBe(18);
    expect(nextAvailableSurah(hafs, 18, 1)).toBeNull();
    expect(nextAvailableSurah(hafs, 3, 1)).toBeNull();
  });
});

describe("recitation media session integration", () => {
  it("publishes lock-screen metadata and supported transport actions without making them required", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain('"mediaSession" in navigator');
    expect(player).toContain('title: `سورة ${track.name}`');
    expect(player).toContain('artist: track.reciter.name');
    expect(player).toContain('album: track.reciter.moshafName');
    expect(player).toContain('bind("play", () => begin())');
    expect(player).toContain('bind("pause", () => ref.current?.pause())');
    expect(player).toContain('bind("previoustrack", () => move(-1))');
    expect(player).toContain('bind("nexttrack", () => move(1))');
    expect(player).toContain('bind("seekto"');
    expect(player).toContain('session.setActionHandler(action, handler)');
    expect(player).toContain('session.metadata = null');
    expect(player).toContain('navigator.mediaSession.setPositionState');
    expect(player).toContain('navigator.mediaSession.playbackState = !track ? "none" : playing ? "playing" : "paused"');
    expect(player).toContain('navigator.mediaSession.playbackState = "none";');
  });

  it("keeps Media Session handlers stable across playback-progress renders", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("const begin = useCallback(() => {");
    expect(player).toContain("const startTrack = useCallback((next: Track) => {");
    expect(player).toContain("const move = useCallback((step: -1 | 1) => {");
    expect(player).toContain("}, [track, begin, move]);");
  });

  it("keeps unsupported Media Session actions from breaking audio playback", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain('catch { /* Unsupported action on this browser. */ }');
    expect(player).toContain('catch {\n      // Some browsers expose Media Session without position-state support.');
  });
});

describe("audio player accessibility", () => {
  it("keeps technical media elements out of the screen-reader and keyboard flow", () => {
    const recitations = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    const personal = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(recitations).toContain('aria-hidden="true" tabIndex={-1}');
    expect(personal).toContain('aria-hidden="true" tabIndex={-1}');
  });

  it("gives personal audio controls a named group and announces loading without announcing every time update", () => {
    const personal = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    expect(personal).toContain('role="group" aria-label={label}');
    expect(personal).toContain('role="status"');
    expect(personal).toContain("جارٍ تحميل التسجيل");
    expect(personal).toContain('onWaiting=');
    expect(personal).toContain('onStalled=');
    expect(personal).toContain("setLoading(false)");
    expect(personal).not.toContain('aria-live="assertive"');
  });

  it("preserves large touch targets and named controls for audio playback and seeking", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    const personal = readFileSync("src/components/ArabicAudio.tsx", "utf8");
    const button = readFileSync("src/components/ui/button.tsx", "utf8");
    const slider = readFileSync("src/components/ui/slider.tsx", "utf8");
    const dock = readFileSync("src/components/RecitationDock.tsx", "utf8");
    expect(dock).toContain('aria-label="موضع التلاوة"');
    expect(personal).toContain('aria-label="موضع التسجيل"');
    expect(dock).toContain('aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"}');
    expect(personal).toContain('aria-label={playing ? "إيقاف التسجيل مؤقتًا" : "تشغيل التسجيل"}');
    expect(button).toContain('icon: "h-11 w-11 shrink-0"');
    expect(slider).toContain('relative flex h-11 w-full');
  });
});

describe("recitation dock navigation controls", () => {
  it("matches the previous and next surah icons to their actions", () => {
    const dock = readFileSync("src/components/RecitationDock.tsx", "utf8");
    const previous = dock.split('aria-label="السورة السابقة"')[1]?.split("</Button>")[0] ?? "";
    const next = dock.split('aria-label="السورة التالية"')[1]?.split("</Button>")[0] ?? "";
    expect(previous).toContain("<SkipBack />");
    expect(previous).not.toContain("<SkipForward />");
    expect(next).toContain("<SkipForward />");
    expect(next).not.toContain("<SkipBack />");
  });
});

describe("experimental v4 catalogue controls", () => {
  it("loads the catalogue on first use and actually refetches it from the refresh button", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain('useQuery({ ...v4RecitationsQuery, enabled: showV4 })');
    expect(library).toContain('if (v4.data) void v4.refetch(); else setShowV4(true);');
    expect(library).toContain('disabled={v4.isFetching}');
  });

  it("keeps the v4 preview separate from the existing v3 playback path", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    expect(library).toContain("مصدر v4 مستقل للمعاينة والمقارنة فقط");
    expect(library).toContain("لا يغيّر مشغّل v3 ولا يتيح تشغيلًا أو تنزيلًا");
    expect(library).toContain("const { data, isLoading, isError, refetch } = useQuery(recitationsQuery);");
  });
});

describe("reciter identity and recording catalogue", () => {
  it("groups multiple moshaf records under one person without merging their coverage or identity", () => {
    const recitations = parseRecitersResponse(payload);
    const people = groupRecitersByPerson(recitations);

    expect(people).toHaveLength(2);
    const person = reciterPersonById(recitations, "12");
    expect(person?.name).toBe("قارئ تجريبي");
    expect(person?.recitations.map((item) => item.id)).toEqual(["120", "121"]);
    expect(person?.recitations[0]?.surahs).toEqual([1, 2, 18]);
    expect(person?.recitations[1]?.surahs).toEqual([1]);
    expect(reciterPersonById(recitations, "12.0")).toBeUndefined();
    expect(reciterPersonById(recitations, "999")).toBeUndefined();
  });

  it("finds a person by the name of one of their individual recordings", () => {
    const people = groupRecitersByPerson(parseRecitersResponse(payload));
    expect(searchReciterPeople(people, "ورش عن نافع").map((person) => person.id)).toEqual([12]);
    expect(searchReciterPeople(people, "قارئة تجريبية").map((person) => person.id)).toEqual([13]);
  });
});

describe("reciter library presentation", () => {
  it("shows each parent reciter once and selects an individual recording before playback", () => {
    const library = readFileSync("src/components/ReciterLibrary.tsx", "utf8");
    const route = readFileSync("src/routes/audio.reciter.$reciterId.tsx", "utf8");
    expect(library).toContain("groupRecitersByPerson(data ?? [])");
    expect(library).toContain("params={{ reciterId: String(person.id) }}");
    expect(library).toContain("reciter.recitations.map((item) => (");
    expect(library).toContain("player.play({ reciter: selected, surah: surah.id, name: surah.name })");
    expect(route).toContain("reciterPersonById(recitations, params.reciterId)");
    expect(route).toContain("const legacyMoshaf = reciter ? undefined : reciterById(recitations, params.reciterId)");
  });
});
