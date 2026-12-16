import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Eye, EyeOff, Mic, Pencil, Play, Square, Trash2, Check, X, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  defaultRecordingTitle,
  formatDuration,
  loadReviewList,
  saveReviewList,
  setReviewStatus,
  validRange,
  type RecordingMeta,
  type ReviewItem,
  type VerseRange,
} from "@/lib/memorization";
import {
  deleteRecording,
  getRecordingAudio,
  listRecordings,
  QuotaExceeded,
  recordingsSupported,
  saveRecording,
  updateRecordingMeta,
} from "@/lib/recordings-db";
import { validWordPosition, type QuranData } from "@/lib/quran";
import { cn } from "@/lib/utils";
import { ArabicAudio } from "@/components/ArabicAudio";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

import { NumericInput } from "@/components/NumericInput";
import { arabicDigits } from "@/lib/numerals";
import type { Tilawa, TilawaSession, Microphone, PreparedMicrophone } from "@tilawa/core/web";

const ar = (n: number) => n.toLocaleString("ar-EG-u-nu-arab");

type RecorderStatus = "idle" | "requesting" | "recording" | "denied" | "unsupported" | "error";

export function MemorizationStudio({ data }: { data: QuranData }) {
  // Range selection
  const [surahId, setSurahId] = useState(1);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("5");
  const [showText, setShowText] = useState(false);
  // Recorder
  const [recorder, setRecorder] = useState<RecorderStatus>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [pending, setPending] = useState<{ blob: Blob; durationMs: number } | null>(null);
  const [pendingUrl, setPendingUrl] = useState("");
  const [title, setTitle] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const mountedRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const audioUrlsRef = useRef<Record<string, string>>({});
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const smartSdkRef = useRef<typeof import("@tilawa/core/web") | null>(null);
  const smartEngineRef = useRef<Tilawa | null>(null);
  const smartSessionRef = useRef<TilawaSession | null>(null);
  const smartMicRef = useRef<Microphone | null>(null);
  const smartPreparedRef = useRef<PreparedMicrophone | null>(null);
  const smartAbortRef = useRef<AbortController | null>(null);
  // Library
  const [storageOk, setStorageOk] = useState(true);
  const [library, setLibrary] = useState<RecordingMeta[]>([]);
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<RecordingMeta | null>(null);
  const [editTitle, setEditTitle] = useState("");
  // Test mode & review
  const [testActive, setTestActive] = useState(false);
  const [testRecorded, setTestRecorded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("");
  const [review, setReview] = useState<ReviewItem[]>([]);
  // On-device smart recitation (Hafs memorization only; pronunciation grading stays disabled).
  const [smartSdkReady, setSmartSdkReady] = useState(false);
  const [smartStatus, setSmartStatus] = useState<"sdk-loading" | "idle" | "loading" | "listening" | "stopping" | "ready" | "error">("sdk-loading");
  const [smartProgress, setSmartProgress] = useState<{ stage: string; fraction: number } | null>(null);
  const [smartPosition, setSmartPosition] = useState<{ surah: number; ayah: number; word: number } | null>(null);
  const [smartWarnings, setSmartWarnings] = useState<Array<{ id: string; errorClass: string; state: string; location: { surah: number; ayah: number; word: number } }>>([]);
  const [smartSummary, setSmartSummary] = useState<number | null>(null);
  const [smartNotice, setSmartNotice] = useState("");

  const surah = data.surahs[surahId - 1];
  const range: VerseRange = useMemo(
    () => ({ surah: surahId, from: Number(from) || 0, to: Number(to) || 0 }),
    [surahId, from, to],
  );
  const rangeOk = validRange(data, range);
  const smartPositionValid = Boolean(
    smartPosition &&
    validPosition(data, smartPosition) &&
    validWordPosition(data, smartPosition),
  );
  const smartCurrentVerse = smartPositionValid && smartPosition
    ? data.surahs[smartPosition.surah - 1]?.verses[smartPosition.ayah - 1]
    : undefined;
  useEffect(() => {
    let active = true;
    import("@tilawa/core/web").then((sdk) => {
      if (!active) return;
      smartSdkRef.current = sdk;
      setSmartSdkReady(true);
      setSmartStatus("idle");
    }).catch(() => {
      if (!active) return;
      setSmartStatus("error");
      setSmartNotice("تعذّر تحميل مكوّن التسميع الذكي في هذا المتصفح.");
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!pending) { setPendingUrl(""); return; }
    const url = URL.createObjectURL(pending.blob);
    setPendingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pending]);
  const verses = useMemo(
    () => (rangeOk && surah ? surah.verses.slice(range.from - 1, range.to) : []),
    [rangeOk, surah, range.from, range.to],
  );

  useEffect(() => {
    mountedRef.current = true;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecorder("unsupported");
    }
    if (!recordingsSupported()) setStorageOk(false);
    else listRecordings().then(setLibrary).catch(() => setStorageOk(false));
    try {
      setReview(loadReviewList(window.localStorage));
    } catch {
      /* storage unavailable; review list stays empty for this session */
    }
    return () => {
      mountedRef.current = false;
      // Stop capture even when the user leaves the page while recording.
      const activeRecorder = mediaRef.current;
      if (activeRecorder) {
        activeRecorder.ondataavailable = null;
        activeRecorder.onstop = null;
        if (activeRecorder.state !== "inactive") activeRecorder.stop();
        mediaRef.current = null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      Object.values(audioUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
      audioUrlsRef.current = {};
      smartAbortRef.current?.abort();
      smartPreparedRef.current?.release();
      smartPreparedRef.current = null;
      const smartMic = smartMicRef.current;
      const smartSession = smartSessionRef.current;
      const smartEngine = smartEngineRef.current;
      smartMicRef.current = null;
      smartSessionRef.current = null;
      smartEngineRef.current = null;
      if (smartMic) {
        void smartMic.stop().catch(() => []).finally(() => {
          smartSession?.dispose();
          if (smartEngine) void smartEngine.dispose();
        });
      } else {
        smartSession?.dispose();
        if (smartEngine) void smartEngine.dispose();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (recorder !== "recording") return;
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
    return () => clearInterval(timer);
  }, [recorder]);

  const startRecording = async () => {
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    setRecorder("requesting");
    setPending(null);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const media = new MediaRecorder(stream);
      mediaRef.current = media;
      chunksRef.current = [];
      media.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      media.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (mediaRef.current === media) mediaRef.current = null;
        const durationMs = Date.now() - startedAtRef.current;
        setElapsedMs(durationMs);
        const blob = new Blob(chunksRef.current, { type: media.mimeType || "audio/webm" });
        setPending({ blob, durationMs });
        setRecorder("idle");
        setTestRecorded(true);
        setTitle((t) => t || defaultRecordingTitle(surah?.name ?? "", range.from, range.to));
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      media.start();
      setRecorder("recording");
    } catch (err) {
      const failedRecorder = mediaRef.current;
      if (failedRecorder) {
        failedRecorder.ondataavailable = null;
        failedRecorder.onstop = null;
        if (failedRecorder.state !== "inactive") failedRecorder.stop();
      }
      stream?.getTracks().forEach((track) => track.stop());
      if (streamRef.current === stream) streamRef.current = null;
      mediaRef.current = null;
      if (!mountedRef.current) return;
      if (err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError")) setRecorder("denied");
      else {
        setRecorder("error");
        toast.error("تعذّر الوصول إلى الميكروفون؛ تحقق من الجهاز ثم أعد المحاولة");
      }
    }
  };

  const stopRecording = () => {
    if (mediaRef.current?.state === "recording") mediaRef.current.stop();
  };

  const startSmartRecitation = async () => {
    const sdk = smartSdkRef.current;
    if (!sdk || !rangeOk || !surah || smartStatus === "loading" || smartStatus === "listening" || smartStatus === "stopping") return;

    // First tap downloads and prepares the model. A second explicit tap opens the microphone
    // synchronously in the user gesture, which is required by some mobile browsers.
    if (!smartEngineRef.current) {
      setSmartStatus("loading");
      setSmartProgress(null);
      setSmartNotice("يُجهّز محرك التسميع؛ لن يُفتح الميكروفون في أثناء التنزيل.");
      const abort = new AbortController();
      smartAbortRef.current = abort;
      try {
        const engine = await sdk.createTilawa({
          tier: "auto",
          telemetry: false,
          signal: abort.signal,
          onProgress: (progress) => {
            if (!mountedRef.current) return;
            setSmartProgress({ stage: progress.stage, fraction: progress.fraction });
          },
        });
        if (!mountedRef.current) {
          await engine.dispose();
          return;
        }
        smartEngineRef.current = engine;
        try { await navigator.storage?.persist?.(); } catch { /* browser storage persistence is optional */ }
        setSmartStatus("ready");
        setSmartNotice("اكتمل تجهيز المحرك. اضغط «بدء التسميع» الآن للسماح باستخدام الميكروفون.");
      } catch (error) {
        if (!mountedRef.current) return;
        setSmartStatus("error");
        const message = error instanceof Error ? error.message : "";
        setSmartNotice(message.includes("AbortError")
          ? "أُلغي تجهيز المحرك؛ يمكنك المحاولة مرة أخرى."
          : "تعذّر تنزيل أو تهيئة المحرك. تحقق من الاتصال والمساحة المتاحة ثم أعد المحاولة.");
        toast.error("تعذّر تجهيز محرك التسميع");
      } finally {
        smartAbortRef.current = null;
      }
      return;
    }

    const engine = smartEngineRef.current;
    if (!engine) return;
    let session: TilawaSession | null = null;
    let prepared: PreparedMicrophone | null = null;
    setSmartStatus("loading");
    setSmartProgress(null);
    setSmartWarnings([]);
    setSmartPosition(null);
    setSmartSummary(null);
    setSmartNotice("جارٍ طلب إذن الميكروفون وبدء جلسة التسميع…");
    try {
      // Called before the first await in this tap so mobile browsers can activate audio correctly.
      prepared = sdk.prepareMicrophone();
      smartPreparedRef.current = prepared;
      session = engine.startMemorization(
        { surah: range.surah, fromAyah: range.from, toAyah: range.to },
        { confirm: { after: "next-word" } },
      );
      smartSessionRef.current = session;
      session.subscribe((event) => {
        if (!mountedRef.current) return;
        if (event.type === "position") {
          if (event.state !== "locked") {
            // Never leave an old location visible while the tracker is acquiring,
            // ambiguous, or lost; it is not a reliable current reading position.
            setSmartPosition(null);
            return;
          }
          const position = event.expected ?? event.observed[0]?.word;
          setSmartPosition(position && validWordPosition(data, position) ? position : null);
        } else if (event.type === "checker") {
          if (event.state === "confirmed") {
            if (!validWordPosition(data, event.location)) return;
            setSmartWarnings((previous) => [
              ...previous.filter((item) => item.id !== event.id),
              { id: event.id, errorClass: event.errorClass, state: event.state, location: event.location },
            ].slice(-12));
            setSmartNotice("رُصد موضع يحتاج إلى مراجعة في النص؛ راجع الآية المحددة.");
          } else if (event.state === "resolved") {
            setSmartWarnings((previous) => previous.filter((item) => item.id !== event.id));
            setSmartNotice("أحسنت؛ رصد المحرك تصحيحك للموضع أثناء التلاوة.");
          } else if (event.state === "uncertain") {
            setSmartWarnings((previous) => previous.filter((item) => item.id !== event.id));
            setSmartNotice("الصوت غير واضح للحكم على موضع؛ لن نحتسبه خطأ مؤكداً.");
          }
        }
      });
      const microphone = await engine.listen(session, { prepared });
      smartPreparedRef.current = null;
      if (!mountedRef.current) {
        await microphone.stop().catch(() => []);
        session.dispose();
        return;
      }
      smartMicRef.current = microphone;
      setSmartStatus("listening");
      setSmartNotice("التسميع يعمل على جهازك. لا يُرفع صوتك ولا يُفعّل تقييم التجويد.");
    } catch (error) {
      prepared?.release();
      if (smartPreparedRef.current === prepared) smartPreparedRef.current = null;
      session?.dispose();
      if (smartSessionRef.current === session) smartSessionRef.current = null;
      if (!mountedRef.current) return;
      setSmartStatus("error");
      const message = error instanceof Error ? error.message : "";
      setSmartNotice(message.includes("denied") || message.includes("NotAllowed")
        ? "لم يُسمح باستخدام الميكروفون. فعّل الإذن من إعدادات الموقع ثم أعد المحاولة."
        : message.includes("insecure-context")
          ? "يلزم فتح سكينة عبر اتصال آمن HTTPS لاستخدام الميكروفون."
          : "تعذّر تشغيل جلسة التسميع. تحقق من الميكروفون ثم أعد المحاولة.");
      toast.error("تعذّر بدء التسميع الذكي");
    }
  };

  const stopSmartRecitation = async () => {
    const microphone = smartMicRef.current;
    const session = smartSessionRef.current;
    if (!microphone || !session) return;
    setSmartStatus("stopping");
    try {
      await microphone.stop();
      if (!mountedRef.current) { session.dispose(); return; }
      const mistakes = session.mistakes();
      setSmartSummary(mistakes.length);
      session.dispose();
      smartMicRef.current = null;
      smartSessionRef.current = null;
      setSmartStatus("ready");
      setSmartNotice(mistakes.length
        ? "انتهت الجلسة. راجع مواضع التنبيه في القائمة؛ هذه مساعدة آلية وليست تصحيحاً شرعياً نهائياً."
        : "انتهت الجلسة دون أخطاء مؤكدة رصدها المحرك. راجع حفظك أيضاً.");
    } catch {
      session.dispose();
      smartMicRef.current = null;
      smartSessionRef.current = null;
      if (!mountedRef.current) return;
      setSmartStatus("error");
      setSmartNotice("توقفت الجلسة مع تعذّر إكمال تحليلها؛ أعد المحاولة بعد التحقق من الميكروفون.");
    }
  };

  const refreshLibrary = async () => {
    try {
      setLibrary(await listRecordings());
    } catch {
      setStorageOk(false);
    }
  };

  const savePending = async () => {
    if (!pending || !rangeOk || !surah) return;
    const meta: RecordingMeta = {
      id: crypto.randomUUID(),
      title: title.trim() || defaultRecordingTitle(surah.name, range.from, range.to),
      surah: surah.id,
      surahName: surah.name,
      from: range.from,
      to: range.to,
      createdAt: new Date().toISOString(),
      durationMs: pending.durationMs,
      mimeType: pending.blob.type,
    };
    try {
      await saveRecording(meta, pending.blob);
      setPending(null);
      setTitle("");
      await refreshLibrary();
      toast.success("حُفظ التسجيل على هذا الجهاز فقط");
    } catch (err) {
      if (err instanceof QuotaExceeded) toast.error("مساحة التخزين على الجهاز ممتلئة؛ احذف تسجيلات قديمة ثم أعد المحاولة");
      else toast.error("تعذّر حفظ التسجيل على الجهاز");
    }
  };

  const playRecording = async (id: string) => {
    if (audioUrls[id]) return;
    const blob = await getRecordingAudio(id);
    if (!blob) {
      toast.error("تعذّر العثور على ملف التسجيل");
      return;
    }
    const url = URL.createObjectURL(blob);
    audioUrlsRef.current = { ...audioUrlsRef.current, [id]: url };
    setAudioUrls(audioUrlsRef.current);
  };

  const removeRecording = async (meta: RecordingMeta) => {
    try {
      await deleteRecording(meta.id);
      const url = audioUrls[meta.id];
      if (url) URL.revokeObjectURL(url);
      const nextUrls = { ...audioUrlsRef.current };
      delete nextUrls[meta.id];
      audioUrlsRef.current = nextUrls;
      setAudioUrls(nextUrls);
      await refreshLibrary();
      toast.success("حُذف التسجيل");
      setDeleting(null);
    } catch {
      toast.error("تعذّر حذف التسجيل");
    }
  };

  const saveRename = async (meta: RecordingMeta) => {
    const next = editTitle.trim();
    if (!next) return;
    try {
      await updateRecordingMeta({ ...meta, title: next });
      setEditingId(null);
      await refreshLibrary();
    } catch {
      toast.error("تعذّر تغيير الاسم");
    }
  };

  const persistReview = (items: ReviewItem[]) => {
    setReview(items);
    try {
      if (!saveReviewList(window.localStorage, items)) toast.error("تعذّر حفظ قائمة المراجعة على الجهاز");
    } catch {
      toast.error("تعذّر حفظ قائمة المراجعة على الجهاز");
    }
  };

  const addToReview = () => {
    if (!rangeOk || !surah) return;
    persistReview([
      {
        id: crypto.randomUUID(),
        surah: surah.id,
        surahName: surah.name,
        from: range.from,
        to: range.to,
        note: note.trim(),
        createdAt: new Date().toISOString(),
        status: "needs-review",
      },
      ...review,
    ]);
    setNote("");
    toast.success("أُضيف المقطع إلى قائمة المراجعة");
  };

  const startTest = () => {
    if (!rangeOk) {
      toast.error("اختر نطاق آيات صحيحاً قبل بدء الاختبار");
      return;
    }
    setTestActive(true);
    setTestRecorded(false);
    setRevealed(false);
    setShowText(false);
    setPending(null);
  };

  const endTest = () => {
    setTestActive(false);
    setRevealed(false);
    setTestRecorded(false);
  };

  const filteredLibrary = libraryFilter === "all" ? library : library.filter((r) => String(r.surah) === libraryFilter);

  return (
    <div className="space-y-8">
      {recorder === "unsupported" && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          هذا المتصفح لا يدعم التسجيل الصوتي. جرّب أحدث إصدار من كروم أو فايرفوكس أو سفاري؛ على آيفون يلزم نظام حديث ومتصفح سفاري.
        </p>
      )}
      {!storageOk && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          التخزين المحلي غير متاح في هذا المتصفح؛ لن تُحفظ التسجيلات بعد إغلاق الصفحة.
        </p>
      )}

      {/* Range selection */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="اختيار المقطع">
        <h2 className="font-semibold">اختيار السورة والآيات</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-xs">
            السورة
            <select
              className="flex h-9 w-48 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="اختيار السورة"
              disabled={smartStatus === "loading" || smartStatus === "listening" || smartStatus === "stopping"}
              value={surahId}
              onChange={(e) => {
                setSurahId(Number(e.target.value));
                setFrom("1");
                setTo("1");
              }}
            >
              {data.surahs.map((s) => (
                <option key={s.id} value={s.id}>
                  {ar(s.id)} · {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            من آية
            <NumericInput className="w-20" aria-label="من آية" disabled={smartStatus === "loading" || smartStatus === "listening" || smartStatus === "stopping"} value={from} onValueChange={setFrom} />
          </label>
          <label className="space-y-1 text-xs">
            إلى آية
            <NumericInput className="w-20" aria-label="إلى آية" disabled={smartStatus === "loading" || smartStatus === "listening" || smartStatus === "stopping"} value={to} onValueChange={setTo} />
          </label>
          {!testActive && (
            <Button variant="outline" onClick={() => setShowText(!showText)} disabled={!rangeOk}>
              {showText ? <EyeOff /> : <Eye />}
              {showText ? "إخفاء النص" : "معاينة النص الموثّق"}
            </Button>
          )}
          {!testActive ? (
            <Button onClick={startTest} disabled={!rangeOk}>
              <Mic />
              بدء اختبار الحفظ
            </Button>
          ) : (
            <Button variant="secondary" onClick={endTest}>
              إنهاء الاختبار
            </Button>
          )}
        </div>
        {!rangeOk && <p role="alert" className="text-sm text-destructive">نطاق الآيات غير صحيح؛ تأكد أن «من» أصغر من «إلى» أو تساويها وأنهما ضمن آيات السورة ({ar(surah?.count ?? 0)} آية).</p>}
        {rangeOk && surah && (
          <p className="text-sm text-muted-foreground">
            المقطع: سورة {surah.name} من الآية {ar(range.from)} إلى {ar(range.to)} · {ar(verses.length)} آية
          </p>
        )}

        {testActive && !revealed && (
          <div className="rounded-xl border border-gold/40 bg-gold/10 p-4" role="status">
            <p className="text-sm font-medium">النص مخفي أثناء الاختبار — اقرأ من حفظك ثم سجّل تلاوتك.</p>
            <div className="mt-3 flex flex-wrap gap-2" aria-hidden>
              {verses.map((v) => (
                <span key={v.id} className="grid size-9 place-items-center rounded-md bg-secondary text-muted-foreground">؟</span>
              ))}
            </div>
          </div>
        )}

        {(showText || (testActive && revealed)) && rangeOk && surah && (
          <div className="space-y-3 rounded-xl border border-border p-4" aria-label="النص الموثّق للمقطع">
            {verses.map((v) => (
              <p key={v.id} className="font-quran break-words text-start leading-loose" dir="rtl" lang="ar">
                {v.text} <span className="whitespace-nowrap text-gold">﴿{ar(v.id)}﴾</span>
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Recorder */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="التسجيل">
        <h2 className="font-semibold">التسجيل الصوتي</h2>
        <p className="text-sm text-muted-foreground">
          يطلب المتصفح إذن الميكروفون لتسجيل تلاوتك فقط. التسجيلات تُحفظ على جهازك ولا تُرفع إلى أي خادم.
        </p>
        {recorder === "denied" && (
          <div role="alert" className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <p className="font-medium">رُفض إذن الميكروفون، لذا لا يمكن التسجيل.</p>
            <p>للسماح: افتح إعدادات الموقع في المتصفح (أيقونة القفل بجانب العنوان)، فعّل الميكروفون، ثم أعد تحميل الصفحة وحاول مجدداً.</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {recorder !== "recording" ? (
            <Button onClick={startRecording} disabled={recorder === "requesting" || recorder === "unsupported" || !rangeOk || smartStatus === "loading" || smartStatus === "listening" || smartStatus === "stopping"}>
              <Mic />
              {recorder === "requesting" ? "جارٍ طلب الإذن…" : pending ? "تسجيل مرة أخرى" : "بدء التسجيل"}
            </Button>
          ) : (
            <Button variant="destructive" onClick={stopRecording}>
              <Square />
              إيقاف التسجيل
            </Button>
          )}
          <span className="text-sm tabular-nums text-muted-foreground" role="timer" aria-label="مدة التسجيل">
            {formatDuration(elapsedMs)}
          </span>
        </div>

        {pending && (
          <div className="space-y-3 rounded-xl border border-border p-4" aria-label="التسجيل الجاهز للحفظ">
            <p className="text-sm">اكتمل التسجيل ({formatDuration(pending.durationMs)}). استمع إليه ثم احفظه أو أعد التسجيل.</p>
            {pendingUrl && <ArabicAudio src={pendingUrl} label="استماع للتسجيل قبل الحفظ" />}
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-52 flex-1 space-y-1 text-xs">
                اسم التسجيل
                <Input aria-label="اسم التسجيل" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={surah ? arabicDigits(defaultRecordingTitle(surah.name, range.from, range.to)) : ""} />
              </label>
              <Button onClick={savePending} disabled={!storageOk}>حفظ على الجهاز</Button>
              <Button variant="ghost" onClick={() => { setPending(null); setTitle(""); }}>تجاهل</Button>
            </div>
          </div>
        )}

        {testActive && testRecorded && !revealed && (
          <Button variant="secondary" onClick={() => setRevealed(true)}>
            <Eye />
            إظهار النص الموثّق للمقارنة
          </Button>
        )}

        {testActive && revealed && (
          <div className="space-y-3 rounded-xl border border-gold/40 bg-gold/10 p-4" aria-label="المقارنة والمراجعة">
            <p className="text-sm">قارن تلاوتك بالنص الموثّق أعلاه بنفسك؛ التطبيق لا يقيّم النطق أو التجويد تلقائياً.</p>
            <label className="block space-y-1 text-xs">
              ملاحظاتك (اختياري)
              <Input aria-label="ملاحظات المراجعة" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: أخطأت في الآية الثالثة" />
            </label>
            <Button variant="outline" onClick={addToReview}>
              <ListChecks />
              إضافة إلى قائمة المراجعة
            </Button>
          </div>
        )}
      </section>

      {/* Smart on-device recitation */}
      <section className="space-y-4 rounded-2xl border border-gold/40 bg-card p-5" aria-label="التسميع الذكي">
        <div className="space-y-1">
          <h2 className="font-semibold">التسميع الذكي كلمةً بكلمة</h2>
          <p className="text-sm text-muted-foreground">
            يتابع موضع القراءة ويرصد الكلمات الزائدة أو الناقصة أو المستبدلة داخل المقطع المحدد. يعمل النموذج على جهازك؛ لا يُرسل التسجيل الصوتي إلى خادم.
          </p>
          <p className="text-xs text-muted-foreground">
            أول تشغيل يحتاج اتصالاً لتنزيل النموذج ومرجع القراءة من مستضيف Tilawa الرسمي وتخزينهما محلياً (قد يتجاوز إجمالي التنزيل ٣٠ ميجابايت على الهاتف). بعد اكتمال التخزين يمكن إعادة الاستخدام دون اتصال، مع احتمال أن يمسح المتصفح الملفات المؤقتة.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {smartStatus === "listening" || smartStatus === "stopping" ? (
            <Button variant="destructive" onClick={stopSmartRecitation} disabled={smartStatus === "stopping"}>
              <Square />
              {smartStatus === "stopping" ? "جارٍ إنهاء الجلسة…" : "إيقاف التسميع الذكي"}
            </Button>
          ) : (
            <Button onClick={startSmartRecitation} disabled={!smartSdkReady || !rangeOk || smartStatus === "loading" || recorder === "recording" || recorder === "requesting"}>
              <Mic />
              {smartStatus === "loading" ? (smartProgress ? "جارٍ تنزيل المحرك…" : "جارٍ تفعيل الميكروفون…") : smartStatus === "sdk-loading" ? "جارٍ تحميل مكوّن التسميع…" : smartStatus === "error" ? (smartEngineRef.current ? "إعادة طلب الميكروفون" : "إعادة المحاولة") : smartEngineRef.current ? "بدء التسميع" : "تحميل محرك التسميع"}
            </Button>
          )}
          {smartStatus === "listening" && <span className="text-sm text-emerald-600" role="status">يستمع الآن</span>}
        </div>
        {smartStatus === "loading" && smartProgress && (
          <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{smartProgress.stage === "model" ? "تنزيل نموذج التسميع" : smartProgress.stage === "reference" ? "تحميل مرجع الآيات" : "تهيئة المحرك"}</span>
              <span>{Math.round(smartProgress.fraction * 100)}٪</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${Math.round(smartProgress.fraction * 100)}%` }} />
            </div>
          </div>
        )}
        {smartNotice && <p className="text-sm text-muted-foreground" role="status" aria-live="polite">{smartNotice}</p>}
        {smartPositionValid && smartPosition && (
          <div className="space-y-2 rounded-xl border border-border p-3 text-sm" aria-live="polite">
            <p><strong>موضع القراءة الحالي:</strong> سورة {data.surahs[smartPosition.surah - 1]?.name ?? ar(smartPosition.surah)} · الآية {ar(smartPosition.ayah)} · الكلمة {ar(smartPosition.word)}</p>
            {smartCurrentVerse && (
              <p className="font-quran break-words text-start text-lg leading-loose" dir="rtl" lang="ar">
                {smartCurrentVerse.text} <span className="whitespace-nowrap text-gold">﴿{ar(smartPosition.ayah)}﴾</span>
              </p>
            )}
            <Link className="text-primary underline underline-offset-4" to="/quran" search={{ surah: smartPosition.surah, ayah: smartPosition.ayah }}>
              فتح الآية في المصحف
            </Link>
          </div>
        )}
        {smartWarnings.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium">مواضع تحتاج إلى مراجعة</h3>
            <ul className="space-y-2">
              {smartWarnings.map((warning) => (
                <li key={warning.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
                  <span>{warning.errorClass === "wrong_word" ? "كلمة مختلفة" : warning.errorClass === "omitted_word" ? "كلمة سقطت" : warning.errorClass === "added_word" ? "كلمة زائدة" : warning.errorClass === "skipped_passage" ? "انتقال أو تجاوز موضع" : "موضع يحتاج إلى مراجعة"}</span>
                  <span className="text-muted-foreground">الآية {ar(warning.location.ayah)} · الكلمة {ar(warning.location.word)}</span>
                  <Link className="text-primary underline underline-offset-4" to="/quran" search={{ surah: warning.location.surah, ayah: warning.location.ayah }}>فتح الآية</Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {smartSummary !== null && (
          <p className="rounded-lg bg-secondary p-3 text-sm">ملخص الجلسة: {ar(smartSummary)} موضعاً مؤكداً يحتاج إلى مراجعة.</p>
        )}
        <p className="text-xs text-muted-foreground">
          هذه النسخة للتسميع والحفظ برواية حفص فقط. لا تُصدر حكماً على التجويد أو المخارج أو الحركات، ولا تستبدل نص المصحف الموثّق؛ التنبيهات الآلية قابلة للخطأ وتحتاج مراجعتك.
        </p>
        <a className="text-xs text-primary underline underline-offset-4" href={`${import.meta.env.BASE_URL}licenses/THIRD_PARTY_NOTICES.md`} target="_blank" rel="noreferrer">
          تراخيص محرك التسميع ومصادره
        </a>
      </section>

      {/* Library */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="مكتبة التسجيلات">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">مكتبة التسجيلات ({ar(library.length)})</h2>
          <label className="space-y-1 text-xs">
            تصفية حسب السورة
            <select
              className="flex h-9 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="تصفية حسب السورة"
              value={libraryFilter}
              onChange={(e) => setLibraryFilter(e.target.value)}
            >
              <option value="all">كل السور</option>
              {data.surahs.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.name}</option>
              ))}
            </select>
          </label>
        </div>
        {!library.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">لا توجد تسجيلات بعد. اختر مقطعاً وسجّل تلاوتك لتظهر هنا؛ التسجيلات تبقى على جهازك فقط.</p>
        ) : !filteredLibrary.length ? (
          <p role="status" className="py-6 text-center text-sm text-muted-foreground">لا توجد تسجيلات لهذه السورة.</p>
        ) : (
          <ul className="space-y-3">
            {filteredLibrary.map((meta) => (
              <li key={meta.id} className="space-y-3 rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {editingId === meta.id ? (
                    <>
                      <Input className="min-w-40 flex-1" aria-label="الاسم الجديد" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                      <Button size="icon" variant="ghost" aria-label="حفظ الاسم" onClick={() => saveRename(meta)}><Check /></Button>
                      <Button size="icon" variant="ghost" aria-label="إلغاء التعديل" onClick={() => setEditingId(null)}><X /></Button>
                    </>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{arabicDigits(meta.title)}</p>
                        <p className="text-xs text-muted-foreground">
                          سورة {meta.surahName} · الآيات {ar(meta.from)}–{ar(meta.to)} · {formatDuration(meta.durationMs)} · {new Date(meta.createdAt).toLocaleDateString("ar-EG-u-nu-arab")}
                        </p>
                      </div>
                      <Button size="icon" variant="ghost" aria-label={`إعادة تسمية ${meta.title}`} title="إعادة التسمية" onClick={() => { setEditingId(meta.id); setEditTitle(meta.title); }}><Pencil /></Button>
                      <Button size="icon" variant="ghost" aria-label={`حذف ${meta.title}`} title="حذف" onClick={() => setDeleting(meta)}><Trash2 /></Button>
                      <Button variant="outline" asChild>
                        <Link to="/quran" search={{ surah: meta.surah, ayah: meta.from }}>
                          <BookOpen />
                          فتح المقطع في المصحف
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
                {audioUrls[meta.id] ? (
                  <ArabicAudio src={audioUrls[meta.id] ?? ""} label={`تشغيل ${meta.title}`} />
                ) : (
                  <Button variant="outline" size="sm" onClick={() => playRecording(meta.id)}>
                    <Play />
                    تشغيل
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <DialogContent dir="rtl"><DialogHeader><DialogTitle>حذف التسجيل</DialogTitle><DialogDescription>هل تريد حذف «{deleting?.title}» نهائيًا من هذا الجهاز؟</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setDeleting(null)}>إلغاء</Button><Button variant="destructive" onClick={() => { if (deleting) void removeRecording(deleting); }}>حذف</Button></DialogFooter></DialogContent>
      </Dialog>
      {/* Review list */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="قائمة المراجعة">
        <h2 className="font-semibold">قائمة المراجعة ({ar(review.length)})</h2>
        {!review.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">لا توجد مقاطع للمراجعة. بعد اختبار الحفظ أضف المقاطع التي تحتاج تكراراً هنا.</p>
        ) : (
          <ul className="space-y-3">
            {review.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    سورة {item.surahName} · الآيات {ar(item.from)}–{ar(item.to)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString("ar-EG-u-nu-arab")} · {item.status === "needs-review" ? "يحتاج مراجعة" : "تمت المراجعة"}
                  </p>
                  {item.note && <p className="mt-1 text-sm">{item.note}</p>}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  aria-pressed={item.status === "reviewed"}
                  onClick={() => persistReview(setReviewStatus(review, item.id, item.status === "needs-review" ? "reviewed" : "needs-review"))}
                >
                  <Check className={cn(item.status === "reviewed" && "text-emerald")} />
                  {item.status === "needs-review" ? "تمت المراجعة" : "إعادة للمراجعة"}
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/quran" search={{ surah: item.surah, ayah: item.from }}>
                    <BookOpen />
                    فتح في المصحف
                  </Link>
                </Button>
                <Button size="icon" variant="ghost" aria-label={`حذف مقطع ${item.surahName} من قائمة المراجعة`} onClick={() => persistReview(review.filter((r) => r.id !== item.id))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
