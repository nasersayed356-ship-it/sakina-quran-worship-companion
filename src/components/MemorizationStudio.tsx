import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Download, Eye, EyeOff, Mic, Pencil, Play, Square, Trash2, Check, X, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  defaultRecordingTitle,
  readStoragePersistence,
  requestStoragePersistence,
  formatDuration,
  hasRecordingPayload,
  recordingFileName,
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
import type { QuranData } from "@/lib/quran";
import { cn } from "@/lib/utils";
import { ArabicAudio } from "@/components/ArabicAudio";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

import { NumericInput } from "@/components/NumericInput";
import { arabicDigits } from "@/lib/numerals";

const ar = (n: number) => n.toLocaleString("ar-EG-u-nu-arab");

type RecorderStatus = "idle" | "requesting" | "recording" | "denied" | "unsupported" | "error";
type StorageProtection = "checking" | "granted" | "denied" | "unsupported" | "error";

export function MemorizationStudio({ data }: { data: QuranData }) {
  // Range selection
  const [surahId, setSurahId] = useState(1);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("5");
  const [showText, setShowText] = useState(false);
  // Recorder
  const [recorder, setRecorder] = useState<RecorderStatus>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [pending, setPending] = useState<{ blob: Blob; durationMs: number; surah: number; surahName: string; from: number; to: number } | null>(null);
  const [pendingUrl, setPendingUrl] = useState("");
  const [title, setTitle] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  // Library
  const [storageOk, setStorageOk] = useState(true);
  const [storageProtection, setStorageProtection] = useState<StorageProtection>("checking");
  const [library, setLibrary] = useState<RecordingMeta[]>([]);
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const audioUrlsRef = useRef(audioUrls);
  audioUrlsRef.current = audioUrls;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<RecordingMeta | null>(null);
  const [editTitle, setEditTitle] = useState("");
  // Test mode & review
  const [testActive, setTestActive] = useState(false);
  const [testRecorded, setTestRecorded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [note, setNote] = useState("");
  const [review, setReview] = useState<ReviewItem[]>([]);

  const surah = data.surahs[surahId - 1];
  const range: VerseRange = useMemo(
    () => ({ surah: surahId, from: Number(from) || 0, to: Number(to) || 0 }),
    [surahId, from, to],
  );
  const rangeOk = validRange(data, range);
  const rangeLocked = testActive || recorder === "recording" || recorder === "requesting" || pending !== null;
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
    if (typeof navigator !== "undefined") {
      void readStoragePersistence(navigator.storage).then((result) => {
        if (mountedRef.current) setStorageProtection(result);
      });
    }
    // Load the local recording library in browsers as well as non-browser test
    // environments. Storage-persistence support is independent of IndexedDB.
    void listRecordings()
      .then((items) => {
        if (mountedRef.current) setLibrary(items);
      })
      .catch(() => {
        if (mountedRef.current) setStorageOk(false);
      });
    try {
      setReview(loadReviewList(window.localStorage));
    } catch {
      /* storage unavailable; review list stays empty for this session */
    }
    return () => {
      mountedRef.current = false;
      const media = mediaRef.current;
      if (media && media.state !== "inactive") {
        media.ondataavailable = null;
        media.onstop = null;
        try {
          media.stop();
        } catch {
          // The browser may have already stopped the recorder.
        }
      }
      mediaRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      Object.values(audioUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (recorder !== "recording") return;
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
    return () => clearInterval(timer);
  }, [recorder]);

  const startRecording = async () => {
    if (pending) {
      toast.error("احفظ التسجيل السابق أو تجاهله قبل بدء تسجيل جديد");
      return;
    }
    if (!rangeOk || !surah) return;
    // The selected passage is captured now so later UI changes cannot mislabel this audio.
    const recordedPassage = { surah: surah.id, surahName: surah.name, from: range.from, to: range.to };
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    setRecorder("requesting");
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const media = new MediaRecorder(stream);
      streamRef.current = stream;
      mediaRef.current = media;
      chunksRef.current = [];
      media.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      media.onstop = () => {
        stream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        mediaRef.current = null;
        if (!mountedRef.current) return;
        const durationMs = Date.now() - startedAtRef.current;
        setElapsedMs(durationMs);
        const blob = new Blob(chunksRef.current, { type: media.mimeType || "audio/webm" });
        if (!hasRecordingPayload(blob)) {
          setRecorder("error");
          setTestRecorded(false);
          toast.error("لم ينتج التسجيل ملفًا صوتيًا؛ تحقق من الميكروفون ثم أعد المحاولة");
          return;
        }
        setPending({ blob, durationMs, ...recordedPassage });
        setRecorder("idle");
        setTestRecorded(true);
        setTitle((t) => t || defaultRecordingTitle(recordedPassage.surahName, recordedPassage.from, recordedPassage.to));
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      media.start();
      setRecorder("recording");
    } catch (err) {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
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

  const protectLocalStorage = async () => {
    if (typeof navigator === "undefined") {
      setStorageProtection("unsupported");
      return;
    }
    setStorageProtection("checking");
    const result = await requestStoragePersistence(navigator.storage);
    if (!mountedRef.current) return;
    setStorageProtection(result);
    if (result === "granted") toast.success("تم تفعيل حماية التخزين من الإخلاء التلقائي لهذا الموقع");
    else if (result === "denied") toast.error("لم يوافق المتصفح على حماية التخزين؛ احتفظ بنسخة احتياطية من تسجيلاتك");
    else if (result === "unsupported") toast.error("المتصفح لا يدعم طلب حماية التخزين");
    else toast.error("تعذّر التحقق من إعداد حماية التخزين");
  };

  const refreshLibrary = async () => {
    try {
      const items = await listRecordings();
      if (mountedRef.current) setLibrary(items);
    } catch {
      if (mountedRef.current) setStorageOk(false);
    }
  };

  const savePending = async () => {
    if (!pending) return;
    const recordedSurah = data.surahs[pending.surah - 1];
    if (!recordedSurah || pending.from < 1 || pending.to < pending.from || pending.to > recordedSurah.count) {
      toast.error("بيانات المقطع المسجّل غير صالحة؛ لم يُحفظ التسجيل");
      return;
    }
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
    }
  };

  const playRecording = async (id: string) => {
    if (audioUrls[id]) return;
    try {
      const blob = await getRecordingAudio(id);
      if (!mountedRef.current) return;
      if (!blob) {
        toast.error("تعذّر العثور على ملف التسجيل");
        return;
      }
      setAudioUrls((prev) => {
        if (prev[id]) return prev;
        return { ...prev, [id]: URL.createObjectURL(blob) };
      });
    } catch {
      if (mountedRef.current) toast.error("تعذّر تحميل التسجيل من التخزين المحلي");
    }
  };

  const downloadRecording = async (meta: RecordingMeta) => {
    try {
      const blob = await getRecordingAudio(meta.id);
      if (!blob) {
        toast.error("تعذّر العثور على ملف التسجيل");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = recordingFileName(meta.title, blob.type || meta.mimeType);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success("بدأ تنزيل تسجيلك إلى جهازك");
    } catch {
      toast.error("تعذّر تنزيل التسجيل من التخزين المحلي");
    }
  };

  const removeRecording = async (meta: RecordingMeta) => {
    try {
      await deleteRecording(meta.id);
      if (!mountedRef.current) return;
      const url = audioUrls[meta.id];
      if (url) URL.revokeObjectURL(url);
      setAudioUrls((prev) => {
        const next = { ...prev };
        delete next[meta.id];
        return next;
      });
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
      if (!mountedRef.current) return;
      setEditingId(null);
      await refreshLibrary();
    } catch {
      toast.error("تعذّر تغيير الاسم");
    }
  };

  const persistReview = async (items: ReviewItem[]): Promise<boolean> => {
    try {
      if (!await saveReviewList(window.localStorage, items)) {
        toast.error("تعذّر حفظ قائمة المراجعة على الجهاز");
        return false;
      }
      setReview(items);
      return true;
    } catch {
      toast.error("تعذّر حفظ قائمة المراجعة على الجهاز");
      return false;
    }
  };

  const addToReview = async () => {
    if (!rangeOk || !surah) return;
    const saved = await persistReview([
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
    if (saved) {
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
      <section className="sakina-surface space-y-4 rounded-2xl border border-gold/20 bg-card/75 p-5 shadow-sm shadow-emerald/5 backdrop-blur-sm" aria-label="اختيار المقطع">
        <h2 className="font-semibold">اختيار السورة والآيات</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1 text-xs">
            السورة
            <select
              className="flex min-h-11 w-48 rounded-md border border-input bg-background px-3 text-sm"
              aria-label="اختيار السورة"
              disabled={rangeLocked}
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
            <NumericInput className="w-20" aria-label="من آية" disabled={rangeLocked} value={from} onValueChange={setFrom} />
          </label>
          <label className="space-y-1 text-xs">
            إلى آية
            <NumericInput className="w-20" aria-label="إلى آية" disabled={rangeLocked} value={to} onValueChange={setTo} />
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
          <div className="space-y-3 rounded-2xl border border-gold/20 bg-card/45 p-4" aria-label="النص الموثّق للمقطع">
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
            <Button onClick={startRecording} disabled={recorder === "requesting" || recorder === "unsupported" || !rangeOk || pending !== null}>
              <Mic />
              {recorder === "requesting" ? "جارٍ طلب الإذن…" : pending ? "احفظ أو تجاهل التسجيل أولًا" : "بدء التسجيل"}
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
          <div className="space-y-3 rounded-2xl border border-gold/20 bg-card/45 p-4" aria-label="التسجيل الجاهز للحفظ">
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
          <div className="space-y-3 rounded-2xl border border-gold/35 bg-gold/10 p-4" aria-label="المقارنة والمراجعة">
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

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5" aria-label="حماية التخزين المحلي">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">حماية بياناتك على هذا الجهاز</h2>
          <Button variant="outline" size="sm" onClick={() => void protectLocalStorage()} disabled={storageProtection === "checking" || storageProtection === "granted" || storageProtection === "unsupported"}>
            {storageProtection === "checking" ? "جارٍ التحقق…" : storageProtection === "granted" ? "الحماية مفعّلة" : "طلب حماية التخزين"}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {storageProtection === "granted"
            ? "المتصفح يؤكد تفعيل الحماية من الإخلاء التلقائي لبيانات هذا الموقع. قد تُحذف البيانات إذا مسحت بيانات الموقع يدويًا أو أزلت التطبيق."
            : storageProtection === "denied"
              ? "لم تُفعّل حماية التخزين بعد. يمكنك طلبها، لكن قرار القبول يعود إلى المتصفح. نزّل نسخة من تسجيلاتك المهمة بانتظام."
              : storageProtection === "unsupported"
                ? "هذا المتصفح لا يتيح واجهة طلب حماية التخزين. نزّل نسخة من تسجيلاتك المهمة بانتظام."
                : storageProtection === "error"
                  ? "تعذّر قراءة حالة حماية التخزين. لا تفترض أن بياناتك محمية؛ احتفظ بنسخة احتياطية من تسجيلاتك."
                  : "جارٍ التحقق من حالة حماية التخزين لهذا الموقع."}
        </p>
        <p className="text-xs text-muted-foreground">هذه الحماية لا ترفع تسجيلاتك إلى أي خادم، ولا تمنع حذف بيانات الموقع يدويًا من إعدادات المتصفح.</p>
      </section>

      {/* Library */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-label="مكتبة التسجيلات">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">مكتبة التسجيلات ({ar(library.length)})</h2>
          <label className="space-y-1 text-xs">
            تصفية حسب السورة
            <select
              className="flex min-h-11 rounded-md border border-input bg-background px-3 text-sm"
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
              <li key={meta.id} className="space-y-3 rounded-2xl border border-gold/20 bg-card/45 p-4">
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
                      <Button size="icon" variant="ghost" aria-label={`تنزيل ${meta.title}`} title="تنزيل نسخة من التسجيل" onClick={() => void downloadRecording(meta)}><Download /></Button>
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
              <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold/20 bg-card/45 p-4">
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
