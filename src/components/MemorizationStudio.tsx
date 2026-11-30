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
  appendRecordingDraftChunk,
  completeRecordingDraft,
  createRecordingDraft,
  deleteRecording,
  discardRecordingDraft,
  getRecordingAudio,
  getRecordingDraftAudio,
  listRecordingDrafts,
  listRecordings,
  QuotaExceeded,
  recordingsSupported,
  saveRecording,
  updateRecordingMeta,
  type RecordingDraft,
} from "@/lib/recordings-db";
import type { QuranData } from "@/lib/quran";
import { cn } from "@/lib/utils";
import { ArabicAudio } from "@/components/ArabicAudio";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

import { NumericInput } from "@/components/NumericInput";
import { arabicDigits } from "@/lib/numerals";
import { revokeTrackedObjectUrls } from "@/lib/object-urls";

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
  const [pending, setPending] = useState<{
    blob: Blob;
    durationMs: number | null;
    draft: RecordingDraft | null;
    surah: number;
    surahName: string;
    from: number;
    to: number;
  } | null>(null);
  const [pendingUrl, setPendingUrl] = useState("");
  const [title, setTitle] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const savingRecordingRef = useRef(false);
  const mutatingRecordingIdsRef = useRef(new Set<string>());
  const microphoneRequestRef = useRef(0);
  const microphoneRequestPendingRef = useRef(false);
  const activeDraftIdsRef = useRef(new Set<string>());
  const draftWriteChainRef = useRef<Promise<void>>(Promise.resolve());
  const draftSequenceRef = useRef(0);
  const draftWriteFailedRef = useRef(false);
  const recorderFailedRef = useRef(false);
  const startedAtRef = useRef(0);
  // Library
  const [storageOk, setStorageOk] = useState(true);
  const [library, setLibrary] = useState<RecordingMeta[]>([]);
  const [recoveryDrafts, setRecoveryDrafts] = useState<RecordingDraft[]>([]);
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const audioUrlsRef = useRef(new Set<string>());
  const pendingAudioLoadsRef = useRef(new Set<string>());
  const audioLoadTokensRef = useRef(new Map<string, number>());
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
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecorder("unsupported");
    }
    if (!recordingsSupported()) setStorageOk(false);
    else {
      listRecordings()
        .then((items) => {
          if (mountedRef.current) setLibrary(items);
        })
        .catch(() => {
          if (mountedRef.current) setStorageOk(false);
        });
      listRecordingDrafts()
        .then((items) => {
          if (mountedRef.current) setRecoveryDrafts(items.filter((item) => !activeDraftIdsRef.current.has(item.id)));
        })
        .catch(() => {
          if (mountedRef.current) setStorageOk(false);
        });
    }
    try {
      setReview(loadReviewList(window.localStorage));
    } catch {
      /* storage unavailable; review list stays empty for this session */
    }
    return () => {
      mountedRef.current = false;
      ++microphoneRequestRef.current;
      microphoneRequestPendingRef.current = false;
      const media = mediaRef.current;
      mediaRef.current = null;
      if (media) {
        // Prevent late recorder events from retaining data or touching an unmounted screen.
        media.ondataavailable = null;
        media.onstop = null;
        media.onerror = null;
        if (media.state !== "inactive") {
          try {
            media.stop();
          } catch {
            // Stopping the stream tracks below remains the final cleanup path.
          }
        }
        media.stream.getTracks().forEach((track) => track.stop());
      }
      revokeTrackedObjectUrls(audioUrlsRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (recorder !== "recording") return;
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
    return () => clearInterval(timer);
  }, [recorder]);

  const startRecording = async () => {
    if (microphoneRequestPendingRef.current || mediaRef.current?.state === "recording") return;
    if (pending?.draft) {
      try {
        await discardRecordingDraft(pending.draft.id);
        activeDraftIdsRef.current.delete(pending.draft.id);
        setRecoveryDrafts((items) => items.filter((item) => item.id !== pending.draft?.id));
      } catch {
        toast.error("تعذّر تنظيف التسجيل المرحلي السابق؛ لم نبدأ تسجيلًا جديدًا");
        return;
      }
    }
    const recordingSelection = {
      surah: surah?.id ?? surahId,
      surahName: surah?.name ?? "",
      from: range.from,
      to: range.to,
    };
    microphoneRequestPendingRef.current = true;
    const requestId = ++microphoneRequestRef.current;
    document.querySelectorAll("audio").forEach((audio) => audio.pause());
    setRecorder("requesting");
    setPending(null);
    let acquiredStream: MediaStream | null = null;
    let draft: RecordingDraft | null = null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      acquiredStream = stream;
      if (!mountedRef.current || microphoneRequestRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop());
        acquiredStream = null;
        return;
      }
      const media = new MediaRecorder(stream);
      mediaRef.current = media;
      draft = {
        id: crypto.randomUUID(),
        ...recordingSelection,
        startedAt: new Date().toISOString(),
        mimeType: media.mimeType || "audio/webm",
      };
      await createRecordingDraft(draft);
      activeDraftIdsRef.current.add(draft.id);
      if (!mountedRef.current || microphoneRequestRef.current !== requestId) {
        await discardRecordingDraft(draft.id);
        activeDraftIdsRef.current.delete(draft.id);
        if (mediaRef.current === media) mediaRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
        acquiredStream = null;
        return;
      }
      draftSequenceRef.current = 0;
      draftWriteChainRef.current = Promise.resolve();
      draftWriteFailedRef.current = false;
      recorderFailedRef.current = false;
      media.ondataavailable = (e) => {
        if (mediaRef.current !== media || e.data.size <= 0) return;
        const sequence = draftSequenceRef.current++;
        const chunk = e.data;
        draftWriteChainRef.current = draftWriteChainRef.current
          .then(() => appendRecordingDraftChunk(draft!.id, sequence, chunk))
          .catch(() => {
            draftWriteFailedRef.current = true;
          });
      };
      media.onerror = () => {
        if (mediaRef.current === media) recorderFailedRef.current = true;
      };
      media.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (mediaRef.current === media) mediaRef.current = null;
        void (async () => {
          let blob: Blob | null = null;
          try {
            await draftWriteChainRef.current;
            if (!mountedRef.current) return;
            blob = await getRecordingDraftAudio(draft!.id);
          } catch {
            draftWriteFailedRef.current = true;
          }
          if (!mountedRef.current) return;
          const durationMs = Date.now() - startedAtRef.current;
          setElapsedMs(durationMs);
          if (recorderFailedRef.current || draftWriteFailedRef.current || !blob || blob.size === 0) {
            recorderFailedRef.current = false;
            draftWriteFailedRef.current = false;
            try {
              await discardRecordingDraft(draft!.id);
              activeDraftIdsRef.current.delete(draft!.id);
            } catch {
              // Keep the draft visible for explicit recovery/discard if cleanup fails.
              activeDraftIdsRef.current.delete(draft!.id);
              setRecoveryDrafts((items) => [draft!, ...items.filter((item) => item.id !== draft!.id)]);
            }
            setRecorder("error");
            setTestRecorded(false);
            toast.error("تعذّر إكمال التسجيل أو حفظ أجزائه؛ لم نعتمده كتسجيل مكتمل");
            return;
          }
          setPending({ blob, durationMs, draft, ...recordingSelection });
          setRecoveryDrafts((items) => items.filter((item) => item.id !== draft!.id));
          setRecorder("idle");
          setTestRecorded(true);
          setTitle((t) => t || defaultRecordingTitle(recordingSelection.surahName, recordingSelection.from, recordingSelection.to));
        })();
      };
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      media.start(1000);
      acquiredStream = null; // The recorder's stop handler now owns track cleanup.
      setRecorder("recording");
    } catch (err) {
      const failedRecorder = mediaRef.current;
      if (failedRecorder) {
        failedRecorder.ondataavailable = null;
        failedRecorder.onstop = null;
        failedRecorder.onerror = null;
        if (failedRecorder.state !== "inactive") {
          try {
            failedRecorder.stop();
          } catch {
            /* The stream tracks below are the final cleanup fallback. */
          }
        }
        mediaRef.current = null;
      }
      acquiredStream?.getTracks().forEach((track) => track.stop());
      if (draft) {
        try {
          await discardRecordingDraft(draft.id);
          activeDraftIdsRef.current.delete(draft.id);
        } catch {
          activeDraftIdsRef.current.delete(draft.id);
          setRecoveryDrafts((items) => [draft!, ...items.filter((item) => item.id !== draft!.id)]);
        }
      }
      if (!mountedRef.current || microphoneRequestRef.current !== requestId) return;
      if (err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError")) setRecorder("denied");
      else {
        setRecorder("error");
        toast.error("تعذّر بدء التسجيل أو تهيئة التخزين المرحلي؛ تحقق من الجهاز ثم أعد المحاولة");
      }
    } finally {
      if (microphoneRequestRef.current === requestId) microphoneRequestPendingRef.current = false;
    }
  };

  const stopRecording = () => {
    if (mediaRef.current?.state === "recording") mediaRef.current.stop();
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
    if (savingRecordingRef.current || !pending) return;
    savingRecordingRef.current = true;
    const meta: RecordingMeta = {
      id: pending.draft?.id ?? crypto.randomUUID(),
      title: title.trim() || defaultRecordingTitle(pending.surahName, pending.from, pending.to),
      surah: pending.surah,
      surahName: pending.surahName,
      from: pending.from,
      to: pending.to,
      createdAt: pending.draft?.startedAt ?? new Date().toISOString(),
      durationMs: pending.durationMs,
      mimeType: pending.blob.type,
    };
    try {
      if (pending.draft) {
        await completeRecordingDraft(meta, pending.blob);
        activeDraftIdsRef.current.delete(pending.draft.id);
      } else await saveRecording(meta, pending.blob);
      if (!mountedRef.current) return;
      setRecoveryDrafts((items) => items.filter((item) => item.id !== meta.id));
      setPending(null);
      setTitle("");
      await refreshLibrary();
      toast.success("حُفظ التسجيل على هذا الجهاز فقط");
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof QuotaExceeded) toast.error("مساحة التخزين على الجهاز ممتلئة؛ احذف تسجيلات قديمة ثم أعد المحاولة");
      else toast.error("تعذّر حفظ التسجيل على الجهاز؛ بقيت النسخة المرحلية متاحة للاسترداد");
    } finally {
      savingRecordingRef.current = false;
    }
  };

  const recoverDraft = async (draft: RecordingDraft) => {
    try {
      const blob = await getRecordingDraftAudio(draft.id);
      if (!blob || blob.size <= 0) {
        toast.error("تعذّر استرداد هذا التسجيل؛ أجزاؤه غير مكتملة أو تالفة");
        return;
      }
      activeDraftIdsRef.current.add(draft.id);
      setPending({
        blob,
        durationMs: null,
        draft,
        surah: draft.surah,
        surahName: draft.surahName,
        from: draft.from,
        to: draft.to,
      });
      setTitle(defaultRecordingTitle(draft.surahName, draft.from, draft.to));
      setRecoveryDrafts((items) => items.filter((item) => item.id !== draft.id));
      toast.success("تم استرداد التسجيل المرحلي؛ استمع إليه قبل حفظه");
    } catch {
      toast.error("تعذّر قراءة التسجيل المرحلي من مساحة التخزين المحلية");
    }
  };

  const discardDraft = async (draft: RecordingDraft) => {
    try {
      await discardRecordingDraft(draft.id);
      activeDraftIdsRef.current.delete(draft.id);
      setRecoveryDrafts((items) => items.filter((item) => item.id !== draft.id));
      if (pending?.draft?.id === draft.id) {
        setPending(null);
        setTitle("");
      }
      toast.success("حُذف التسجيل المرحلي");
    } catch {
      toast.error("تعذّر حذف التسجيل المرحلي");
    }
  };

  const playRecording = async (id: string) => {
    if (audioUrls[id] || pendingAudioLoadsRef.current.has(id)) return;
    pendingAudioLoadsRef.current.add(id);
    const token = (audioLoadTokensRef.current.get(id) ?? 0) + 1;
    audioLoadTokensRef.current.set(id, token);
    try {
      const blob = await getRecordingAudio(id);
      if (!blob) {
        if (mountedRef.current && audioLoadTokensRef.current.get(id) === token) {
          toast.error("تعذّر العثور على ملف التسجيل");
        }
        return;
      }
      if (!mountedRef.current || audioLoadTokensRef.current.get(id) !== token) return;
      const url = URL.createObjectURL(blob);
      audioUrlsRef.current.add(url);
      setAudioUrls((prev) => ({ ...prev, [id]: url }));
    } catch {
      if (mountedRef.current && audioLoadTokensRef.current.get(id) === token) {
        toast.error("تعذّر تحميل التسجيل من مساحة التخزين المحلية");
      }
    } finally {
      pendingAudioLoadsRef.current.delete(id);
    }
  };

  const removeRecording = async (meta: RecordingMeta) => {
    if (mutatingRecordingIdsRef.current.has(meta.id)) return;
    mutatingRecordingIdsRef.current.add(meta.id);
    audioLoadTokensRef.current.set(meta.id, (audioLoadTokensRef.current.get(meta.id) ?? 0) + 1);
    try {
      await deleteRecording(meta.id);
      if (!mountedRef.current) return;
      const url = audioUrls[meta.id];
      if (url) {
        audioUrlsRef.current.delete(url);
        URL.revokeObjectURL(url);
      }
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
    } finally {
      mutatingRecordingIdsRef.current.delete(meta.id);
    }
  };

  const saveRename = async (meta: RecordingMeta) => {
    const next = editTitle.trim();
    if (!next || mutatingRecordingIdsRef.current.has(meta.id)) return;
    mutatingRecordingIdsRef.current.add(meta.id);
    try {
      await updateRecordingMeta({ ...meta, title: next });
      if (!mountedRef.current) return;
      setEditingId(null);
      await refreshLibrary();
    } catch {
      if (mountedRef.current) toast.error("تعذّر تغيير الاسم");
    } finally {
      mutatingRecordingIdsRef.current.delete(meta.id);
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
    if (pending?.draft) {
      activeDraftIdsRef.current.delete(pending.draft.id);
      setRecoveryDrafts((items) => [pending.draft!, ...items.filter((item) => item.id !== pending.draft!.id)]);
    }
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

      {recoveryDrafts.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-gold/40 bg-gold/10 p-5" aria-label="تسجيلات قابلة للاسترداد">
          <h2 className="font-semibold">تسجيلات غير مكتملة قابلة للاسترداد</h2>
          <p className="text-sm text-muted-foreground">قد تكون هذه التسجيلات قد توقفت بسبب إغلاق الصفحة أو انقطاع مفاجئ. استمع إلى الملف المسترد قبل حفظه، ولا يُعتمد تلقائيًا كتسجيل مكتمل.</p>
          <ul className="space-y-2">
            {recoveryDrafts.map((draft) => (
              <li key={draft.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">سورة {draft.surahName} · الآيات {ar(draft.from)}–{ar(draft.to)}</p>
                  <p className="text-xs text-muted-foreground">بدأ في {new Date(draft.startedAt).toLocaleString("ar-EG-u-nu-arab")}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => void recoverDraft(draft)}>استرداد والاستماع</Button>
                <Button size="sm" variant="ghost" onClick={() => void discardDraft(draft)}>حذف</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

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
            <Button onClick={startRecording} disabled={recorder === "requesting" || recorder === "unsupported" || !rangeOk}>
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
              <Button onClick={savePending} disabled={!storageOk || !pending}>حفظ على الجهاز</Button>
              <Button variant="ghost" onClick={() => { if (pending.draft) void discardDraft(pending.draft); else { setPending(null); setTitle(""); } }}>تجاهل</Button>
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
