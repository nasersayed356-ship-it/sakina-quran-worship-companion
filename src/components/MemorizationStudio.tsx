import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Eye, EyeOff, Mic, Pencil, Play, Square, Trash2, Check, X, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  captureRecordingSelection,
  defaultRecordingTitle,
  formatDuration,
  preferredRecordingMimeType,
  readReviewList,
  saveReviewList,
  setReviewStatus,
  validRange,
  type RecordingMeta,
  type RecordingSelection,
  type ReviewItem,
  type ReviewListLoadStatus,
  type VerseRange,
} from "@/lib/memorization";
import {
  deleteRecording,
  getRecordingAudio,
  listRecordingsWithStatus,
  QuotaExceeded,
  recordingsSupported,
  saveRecording,
  updateRecordingMeta,
} from "@/lib/recordings-db";
import type { QuranData } from "@/lib/quran";
import { cn } from "@/lib/utils";
import { ArabicAudio } from "@/components/ArabicAudio";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

import { NumericInput } from "@/components/NumericInput";
import { arabicDigits } from "@/lib/numerals";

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
  const [pending, setPending] = useState<{ blob: Blob; durationMs: number } & RecordingSelection | null>(null);
  const [pendingUrl, setPendingUrl] = useState("");
  const [title, setTitle] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const startInProgressRef = useRef(false);
  const recorderFailedRef = useRef(false);
  const saveInProgressRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  // Library
  const [storageOk, setStorageOk] = useState(true);
  const [libraryStatus, setLibraryStatus] = useState<"loading" | "ok" | "partial" | "unavailable">("loading");
  const [invalidLibraryRows, setInvalidLibraryRows] = useState(0);
  const [library, setLibrary] = useState<RecordingMeta[]>([]);
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [unavailableAudioIds, setUnavailableAudioIds] = useState<Record<string, boolean>>({});
  const audioUrlsRef = useRef(new Map<string, string>());
  // Tokens invalidate an IndexedDB read that finishes after delete or unmount.
  const audioReadTokensRef = useRef(new Map<string, object>());
  const mountedRef = useRef(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<RecordingMeta | null>(null);
  const [editTitle, setEditTitle] = useState("");
  // Test mode & review
  const [testActive, setTestActive] = useState(false);
  const [testRecorded, setTestRecorded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("");
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [reviewStorageStatus, setReviewStorageStatus] = useState<ReviewListLoadStatus | "loading">("loading");

  const surah = data.surahs[surahId - 1];
  const range: VerseRange = useMemo(
    () => ({ surah: surahId, from: Number(from) || 0, to: Number(to) || 0 }),
    [surahId, from, to],
  );
  const rangeOk = validRange(data, range);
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
    const audioUrlsOnMount = audioUrlsRef.current;
    const audioReadTokensOnMount = audioReadTokensRef.current;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecorder("unsupported");
    }
    if (!recordingsSupported()) {
      setStorageOk(false);
      setLibraryStatus("unavailable");
    } else listRecordingsWithStatus().then((result) => {
      if (mountedRef.current) {
        setLibrary(result.items);
        setLibraryStatus(result.status);
        setInvalidLibraryRows(result.invalidRows);
      }
    }).catch(() => {
      if (mountedRef.current) {
        setStorageOk(false);
        setLibraryStatus("unavailable");
        setInvalidLibraryRows(0);
      }
    });
    try {
      const result = readReviewList(window.localStorage);
      setReview(result.items);
      setReviewStorageStatus(result.status);
    } catch {
      setReview([]);
      setReviewStorageStatus("unavailable");
    }
    return () => {
      mountedRef.current = false;
      const activeRecorder = mediaRef.current;
      if (activeRecorder) {
        activeRecorder.ondataavailable = null;
        activeRecorder.onerror = null;
        activeRecorder.onstop = null;
        if (activeRecorder.state !== "inactive") activeRecorder.stop();
        activeRecorder.stream.getTracks().forEach((track) => track.stop());
        mediaRef.current = null;
      }
      for (const url of audioUrlsOnMount.values()) URL.revokeObjectURL(url);
      audioUrlsOnMount.clear();
      audioReadTokensOnMount.clear();
    };
  }, []);

  useEffect(() => {
    if (recorder !== "recording") return;
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
    return () => clearInterval(timer);
  }, [recorder]);

  const startRecording = async () => {
    if (!storageOk) {
      toast.error("التخزين المحلي غير متاح؛ لن نطلب الميكروفون لأن التسجيل لن يمكن حفظه على هذا الجهاز.");
      return;
    }
    // React state updates are asynchronous; this ref closes the same-tick
    // double-click window before a second permission prompt can be opened.
    if (startInProgressRef.current || recorder === "requesting" || recorder === "recording" || !rangeOk || !surah) return;
    const recordingSelection = captureRecordingSelection(surah, range);
    startInProgressRef.current = true;
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    setRecorder("requesting");
    setPending(null);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Permission prompts can resolve after the user has left this screen.
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const supportedMimeType = preferredRecordingMimeType(
        typeof MediaRecorder.isTypeSupported === "function"
          ? (mimeType) => MediaRecorder.isTypeSupported(mimeType)
          : undefined,
      );
      let media: MediaRecorder;
      if (supportedMimeType) {
        try {
          media = new MediaRecorder(stream, { mimeType: supportedMimeType });
        } catch {
          // Capability probes can be optimistic; retry with the browser's default.
          media = new MediaRecorder(stream);
        }
      } else {
        media = new MediaRecorder(stream);
      }
      mediaRef.current = media;
      recorderFailedRef.current = false;
      chunksRef.current = [];
      media.ondataavailable = (e) => {
        // A late event from an older recorder must never enter a newer take.
        if (mediaRef.current === media && !recorderFailedRef.current && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      media.onerror = () => {
        // Ignore stale recorder errors after a newer recorder has taken ownership.
        if (mediaRef.current !== media) {
          stream?.getTracks().forEach((track) => track.stop());
          return;
        }
        recorderFailedRef.current = true;
        chunksRef.current = [];
        stream?.getTracks().forEach((track) => track.stop());
        if (!mountedRef.current) return;
        setRecorder("error");
        setTestRecorded(false);
        toast.error("حدث خطأ أثناء التسجيل؛ لم يُعتمد هذا التسجيل، أعد المحاولة");
      };
      media.onstop = () => {
        stream?.getTracks().forEach((track) => track.stop());
        // A prior recorder may finish after a retry has already started.
        if (mediaRef.current !== media) return;
        if (recorderFailedRef.current) {
          recorderFailedRef.current = false;
          chunksRef.current = [];
          if (mediaRef.current === media) mediaRef.current = null;
          return;
        }
        if (!mountedRef.current) return;
        const durationMs = Date.now() - startedAtRef.current;
        setElapsedMs(durationMs);
        const chunkMimeType = chunksRef.current.find((chunk) => chunk.type)?.type;
        const actualMimeType = media.mimeType || chunkMimeType || "";
        const blob = actualMimeType
          ? new Blob(chunksRef.current, { type: actualMimeType })
          : new Blob(chunksRef.current);
        chunksRef.current = [];
        if (mediaRef.current === media) mediaRef.current = null;
        setRecorder("idle");
        if (blob.size === 0) {
          setTestRecorded(false);
          toast.error("لم ينتج التسجيل ملفًا صوتيًا؛ تحقق من الميكروفون ثم أعد المحاولة");
          return;
        }
        setPending({ blob, durationMs, ...recordingSelection });
        setTestRecorded(true);
        setTitle((t) => t || defaultRecordingTitle(recordingSelection.surahName, recordingSelection.from, recordingSelection.to));
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      media.start();
      setRecorder("recording");
    } catch (err) {
      // MediaRecorder.start() can throw after the recorder has been assigned.
      // Detach callbacks and release that recorder as well as its microphone
      // tracks so a failed start cannot leave a stale recorder reference.
      const failedRecorder = mediaRef.current;
      if (failedRecorder && failedRecorder.stream === stream) {
        failedRecorder.ondataavailable = null;
        failedRecorder.onerror = null;
        failedRecorder.onstop = null;
        if (failedRecorder.state !== "inactive") {
          try {
            failedRecorder.stop();
          } catch {
            // The recorder may already have transitioned to an inactive state.
          }
        }
        mediaRef.current = null;
      }
      stream?.getTracks().forEach((track) => track.stop());
      chunksRef.current = [];
      if (!mountedRef.current) return;
      if (err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError")) setRecorder("denied");
      else {
        setRecorder("error");
        toast.error("تعذّر الوصول إلى الميكروفون؛ تحقق من الجهاز ثم أعد المحاولة");
      }
    } finally {
      startInProgressRef.current = false;
    }
  };

  const stopRecording = () => {
    if (mediaRef.current?.state === "recording") mediaRef.current.stop();
  };

  const refreshLibrary = async () => {
    try {
      const result = await listRecordingsWithStatus();
      if (mountedRef.current) {
        setLibrary(result.items);
        setLibraryStatus(result.status);
        setInvalidLibraryRows(result.invalidRows);
        setStorageOk(true);
      }
    } catch {
      if (mountedRef.current) {
        setStorageOk(false);
        setLibraryStatus("unavailable");
      }
    }
  };

  const savePending = async () => {
    if (!pending || saveInProgressRef.current) return;
    saveInProgressRef.current = true;
    const meta: RecordingMeta = {
      id: crypto.randomUUID(),
      title: title.trim() || defaultRecordingTitle(pending.surahName, pending.from, pending.to),
      surah: pending.surah,
      surahName: pending.surahName,
      from: pending.from,
      to: pending.to,
      createdAt: new Date().toISOString(),
      durationMs: pending.durationMs,
      mimeType: pending.blob.type,
    };
    try {
      await saveRecording(meta, pending.blob);
      if (!mountedRef.current) return;
      setPending(null);
      setTitle("");
      await refreshLibrary();
      toast.success("حُفظ التسجيل على هذا الجهاز فقط");
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof QuotaExceeded) toast.error("مساحة التخزين على الجهاز ممتلئة؛ احذف تسجيلات قديمة ثم أعد المحاولة");
      else toast.error("تعذّر حفظ التسجيل على الجهاز");
    } finally {
      saveInProgressRef.current = false;
    }
  };

  const playRecording = async (id: string) => {
    if (audioUrlsRef.current.has(id) || audioReadTokensRef.current.has(id)) return;
    const requestToken = {};
    audioReadTokensRef.current.set(id, requestToken);
    try {
      const blob = await getRecordingAudio(id);
      // Deletion or unmount invalidates the token while the IndexedDB read is pending.
      if (!mountedRef.current || audioReadTokensRef.current.get(id) !== requestToken) return;
      audioReadTokensRef.current.delete(id);
      if (!blob) {
        setUnavailableAudioIds((prev) => ({ ...prev, [id]: true }));
        return;
      }
      setUnavailableAudioIds((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      if (audioUrlsRef.current.has(id)) return;
      const url = URL.createObjectURL(blob);
      audioUrlsRef.current.set(id, url);
      setAudioUrls((prev) => ({ ...prev, [id]: url }));
    } catch {
      if (audioReadTokensRef.current.get(id) === requestToken) {
        audioReadTokensRef.current.delete(id);
        if (mountedRef.current) toast.error("تعذّر تشغيل التسجيل من التخزين المحلي");
      }
    }
  };

  const removeRecording = async (meta: RecordingMeta) => {
    try {
      await deleteRecording(meta.id);
      // Invalidate any playback read that began before the delete completed.
      audioReadTokensRef.current.delete(meta.id);
      if (!mountedRef.current) return;
      const url = audioUrlsRef.current.get(meta.id);
      if (url) URL.revokeObjectURL(url);
      audioUrlsRef.current.delete(meta.id);
      setUnavailableAudioIds((prev) => {
        if (!prev[meta.id]) return prev;
        const next = { ...prev };
        delete next[meta.id];
        return next;
      });
      setAudioUrls((prev) => {
        const next = { ...prev };
        delete next[meta.id];
        return next;
      });
      await refreshLibrary();
      toast.success("حُذف التسجيل");
      setDeleting(null);
    } catch {
      if (mountedRef.current) toast.error("تعذّر حذف التسجيل");
    }
  };

  const saveRename = async (meta: RecordingMeta) => {
    const next = editTitle.trim();
    if (!next) return;
    try {
      await updateRecordingMeta({ ...meta, title: next });
      if (!mountedRef.current) return;
      setEditingId(null);
      await refreshLibrary();
    } catch {
      if (mountedRef.current) toast.error("تعذّر تغيير الاسم");
    }
  };

  const persistReview = (items: ReviewItem[]) => {
    try {
      if (!saveReviewList(window.localStorage, items)) {
        toast.error("تعذّر الحفظ الآمن؛ لم نغيّر قائمة المراجعة السابقة");
        return false;
      }
      setReview(items);
      setReviewStorageStatus("ok");
      return true;
    } catch {
      toast.error("تعذّر حفظ قائمة المراجعة على الجهاز");
      return false;
    }
  };

  const addToReview = () => {
    if (!rangeOk || !surah) return;
    if (persistReview([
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
    ])) {
      setNote("");
      toast.success("أُضيف المقطع إلى قائمة المراجعة");
    }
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
            <NumericInput className="w-20" aria-label="من آية" value={from} onValueChange={setFrom} />
          </label>
          <label className="space-y-1 text-xs">
            إلى آية
            <NumericInput className="w-20" aria-label="إلى آية" value={to} onValueChange={setTo} />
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
        {!storageOk && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
            لن نبدأ التسجيل حتى يصبح التخزين المحلي متاحًا؛ حتى لا تسجّل تلاوتك ثم تكتشف أنه لا يمكن حفظها. أعد تحميل الصفحة أو استخدم متصفحًا يدعم التخزين المحلي.
          </p>
        )}
        {recorder === "denied" && (
          <div role="alert" className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <p className="font-medium">رُفض إذن الميكروفون، لذا لا يمكن التسجيل.</p>
            <p>للسماح: افتح إعدادات الموقع في المتصفح (أيقونة القفل بجانب العنوان)، فعّل الميكروفون، ثم أعد تحميل الصفحة وحاول مجدداً.</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {recorder !== "recording" ? (
            <Button onClick={startRecording} disabled={recorder === "requesting" || recorder === "unsupported" || !rangeOk || !storageOk}>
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
                <Input aria-label="اسم التسجيل" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={arabicDigits(defaultRecordingTitle(pending.surahName, pending.from, pending.to))} />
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

      {/* Library */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="مكتبة التسجيلات">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">مكتبة التسجيلات ({ar(library.length)})</h2>
            {libraryStatus === "loading" && <p role="status" className="mt-1 text-xs text-muted-foreground">جارٍ فحص التسجيلات المحفوظة…</p>}
            {libraryStatus === "partial" && <p role="alert" className="mt-2 text-sm text-destructive">تعذّرت قراءة بيانات {ar(invalidLibraryRows)} من التسجيلات؛ أظهرنا السجلات السليمة فقط ولم نحذف أي ملف.</p>}
            {libraryStatus === "unavailable" && <p role="alert" className="mt-2 text-sm text-destructive">تعذّر الوصول إلى مكتبة التسجيلات؛ لم نعرضها كأنها فارغة.</p>}
          </div>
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
        {libraryStatus === "loading" ? (
          <p role="status" className="py-6 text-center text-sm text-muted-foreground">جارٍ استعادة مكتبة التسجيلات…</p>
        ) : libraryStatus === "unavailable" ? (
          <p role="alert" className="py-6 text-center text-sm text-destructive">تعذّر فحص المكتبة؛ لا يمكن تأكيد خلوّها من التسجيلات.</p>
        ) : !library.length ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{libraryStatus === "partial" ? "لم نعثر على تسجيلات سليمة قابلة للعرض؛ توجد بيانات تحتاج إلى استعادة. لم نحذف أي ملف." : "لا توجد تسجيلات بعد. اختر مقطعاً وسجّل تلاوتك لتظهر هنا؛ التسجيلات تبقى على هذا الجهاز فقط."}</p>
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
                  <div className="space-y-2">
                    {unavailableAudioIds[meta.id] && (
                      <p role="alert" className="text-sm text-destructive">
                        ملف الصوت غير موجود أو تالف. احتفظنا ببيانات التسجيل ولم نحذفها؛ يمكنك استعادة الملف من نسخة احتياطية.
                      </p>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setUnavailableAudioIds((prev) => {
                          if (!prev[meta.id]) return prev;
                          const next = { ...prev };
                          delete next[meta.id];
                          return next;
                        });
                        void playRecording(meta.id);
                      }}
                    >
                      <Play />
                      {unavailableAudioIds[meta.id] ? "إعادة فحص الملف" : "تشغيل"}
                    </Button>
                  </div>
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
        {reviewStorageStatus === "loading" ? (
          <p role="status" className="py-4 text-sm text-muted-foreground">جارٍ استعادة قائمة المراجعة…</p>
        ) : reviewStorageStatus === "corrupt" || reviewStorageStatus === "unavailable" ? (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
            {reviewStorageStatus === "corrupt" ? "تعذّرت قراءة قائمة المراجعة؛ حافظنا على البيانات القديمة ولن نستبدلها بقائمة فارغة. لا تمسح بيانات المتصفح." : "تعذّر الوصول إلى تخزين الجهاز؛ لم نتمكن من استعادة قائمة المراجعة."}
          </p>
        ) : !review.length ? (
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
