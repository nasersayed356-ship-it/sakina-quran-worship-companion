import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play, SkipBack, SkipForward, X, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { audioTime, audioUrl, nextAvailableSurah, type Reciter } from "@/lib/recitations";
import { pauseOtherAudio } from "@/components/ArabicAudio";

type Track = { reciter: Reciter; surah: number; name: string };
type State = { track: Track | null; play: (track: Track) => void };
const PlayerContext = createContext<State | null>(null);
export function useRecitations() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("تعذّر تهيئة مشغل التلاوات");
  return ctx;
}
export function RecitationProvider({ children }: { children: ReactNode }) {
  const [track, setTrack] = useState<Track | null>(null);
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [volumeSupported, setVolumeSupported] = useState(true);
  const names = useRef<string[]>([]);
  const playAttemptRef = useRef(0);
  const mountedRef = useRef(true);
  const sourceRef = useRef<string | null>(null);
  const isCurrentSource = (audio: HTMLAudioElement) => {
    const source = sourceRef.current;
    return source !== null && audio.currentSrc === new URL(source, document.baseURI).href;
  };
  useEffect(() => {
    const update = () => {
      const isOffline = !navigator.onLine;
      setOffline(isOffline);
      const audio = ref.current;
      // Do not restart playback on reconnect. Surface a retryable error only
      // when the selected source has not buffered enough data to continue.
      if (isOffline && audio && isCurrentSource(audio) && audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        setError(true);
        setLoading(false);
        audio.pause();
        setPlaying(false);
      }
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => { if (track && !names.current.length) void import("@/data/quran/quran.json").then((d) => { names.current = d.default.surahs.map((s) => s.name); }); }, [track]);
  const begin = () => {
    const audio = ref.current;
    if (!audio) return;
    const attempt = ++playAttemptRef.current;
    setError(false); setLoading(true);
    void audio.play().catch(() => {
      // Ignore a rejected play request if a newer track/play attempt has started.
      if (!mountedRef.current || playAttemptRef.current !== attempt) return;
      setLoading(false); setPlaying(false); setError(true);
    });
  };
  useEffect(() => {
    // Capture the element during setup; object refs may already be cleared by
    // the time a passive-effect cleanup runs during unmount.
    mountedRef.current = true;
    const audio = ref.current;
    return () => {
      mountedRef.current = false;
      sourceRef.current = null;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);
  // Start media directly inside the user's click handler. Deferring play() to
  // an effect can lose the browser's transient user activation on Android.
  const startTrack = (next: Track) => {
    const audio = ref.current;
    if (!audio) return;
    const url = audioUrl(next.reciter, next.surah);
    ++playAttemptRef.current;
    sourceRef.current = null;
    audio.pause();
    setPlaying(false); setLoading(false); setTime(0); setDuration(0); setError(false);
    setTrack(next);
    if (!url) { setError(true); return; }
    sourceRef.current = url;
    audio.src = url;
    begin();
  };
  const play = (next: Track) => {
    if (track?.reciter.id === next.reciter.id && track.surah === next.surah) begin();
    else startTrack(next);
  };
  const move = (step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableSurah(track.reciter, track.surah, step);
    if (surah) startTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  };
  return <PlayerContext.Provider value={{ track, play }}>
    <div className={track ? "has-recitation" : undefined}>{children}</div>
    <audio ref={ref} aria-hidden="true" tabIndex={-1} preload="none" data-recitation-audio onPlay={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio)) return; pauseOtherAudio(audio); setPlaying(true); }} onPlaying={(e) => { if (isCurrentSource(e.currentTarget)) setLoading(false); }} onWaiting={(e) => { if (isCurrentSource(e.currentTarget)) setLoading(true); }} onStalled={(e) => { if (isCurrentSource(e.currentTarget)) setLoading(true); }} onPause={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.paused) return; ++playAttemptRef.current; setPlaying(false); setLoading(false); }} onEnded={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.ended) return; setPlaying(false); setLoading(false); }} onError={(e) => { if (!isCurrentSource(e.currentTarget)) return; setError(true); setLoading(false); setPlaying(false); }} onTimeUpdate={(e) => { if (isCurrentSource(e.currentTarget)) setTime(e.currentTarget.currentTime); }} onLoadedMetadata={(e) => { if (isCurrentSource(e.currentTarget)) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} />
    {track && <section className="recitation-dock border-t border-border bg-card text-card-foreground" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>سورة {track.name}</Link><p className="truncate text-xs text-muted-foreground">{track.reciter.name} · {track.reciter.moshafName}</p></div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!nextAvailableSurah(track.reciter, track.surah, -1)} onClick={() => move(-1)}><SkipForward /></Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => { if (playing) ref.current?.pause(); else begin(); }}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!nextAvailableSurah(track.reciter, track.surah, 1)} onClick={() => move(1)}><SkipBack /></Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={() => { ++playAttemptRef.current; sourceRef.current = null; ref.current?.pause(); ref.current?.removeAttribute("src"); ref.current?.load(); setPlaying(false); setLoading(false); setTime(0); setDuration(0); setError(false); setTrack(null); }}><X /></Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs tabular-nums">{audioTime(time)}</span>
          <Slider dir="ltr" className="flex-1" aria-label="موضع التلاوة" min={0} max={duration || 1} step={1} value={[Math.min(time, duration || 1)]} disabled={!duration} onValueChange={([v]) => { if (ref.current && v !== undefined) ref.current.currentTime = v; }} />
          <span className="text-xs tabular-nums">{duration ? audioTime(duration) : "—"}</span>
          {volumeSupported && <div className="flex w-16 items-center gap-2 sm:w-28"><Volume2 className="hidden size-4 sm:block" /><Slider dir="ltr" aria-label="مستوى الصوت" min={0} max={1} step={0.05} value={[volume]} onValueChange={([v]) => {
            if (!ref.current || v === undefined) return;
            ref.current.volume = v;
            if (Math.abs(ref.current.volume - v) > 0.01) setVolumeSupported(false); else setVolume(v);
          }} /></div>}
        </div>
        {loading && !error && <p role="status" className="text-xs text-muted-foreground">جارٍ تحميل التلاوة…</p>}
        {error && <div role="alert" className="flex items-center gap-2 text-xs text-destructive"><span className="flex-1">{offline ? "الجهاز غير متصل بالشبكة. أعد الاتصال ثم اختر إعادة المحاولة." : "تعذّر تحميل التلاوة؛ يمكنك إعادة المحاولة أو اختيار قارئ آخر."}</span><Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={() => { ref.current?.load(); begin(); }}><RotateCcw /></Button></div>}
      </div>
    </section>}
  </PlayerContext.Provider>;
}