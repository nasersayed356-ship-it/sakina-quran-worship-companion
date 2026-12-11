import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play, SkipBack, SkipForward, X, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { audioTime, audioUrlForRecitation, nextAvailableRecitationSurah, recitationLabel, type Reciter, type Recitation } from "@/lib/recitations";
import { pauseOtherAudio } from "@/components/ArabicAudio";

export type Track = { reciter: Reciter; recitation: Recitation; surah: number; name: string };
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
  const playAttempt = useRef(0);
  const mounted = useRef(true);
  const activeUrl = useRef<string | null>(null);
  const isCurrentAudio = useCallback((audio: HTMLAudioElement) => Boolean(activeUrl.current && audio.currentSrc === new URL(activeUrl.current, document.baseURI).href), []);

  useEffect(() => {
    const updateConnection = () => {
      const isOffline = !navigator.onLine;
      setOffline(isOffline);
      const audio = ref.current;
      if (isOffline && audio && isCurrentAudio(audio) && audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
        setError(true);
        setLoading(false);
        audio.pause();
        setPlaying(false);
      }
    };
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, [isCurrentAudio]);

  useEffect(() => {
    if (track && !names.current.length) {
      void import("@/data/quran/quran.json").then((data) => {
        names.current = data.default.surahs.map((surah) => surah.name);
      });
    }
  }, [track]);

  const begin = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.ended) audio.currentTime = 0;
    const attempt = ++playAttempt.current;
    setError(false);
    setLoading(true);
    void audio.play().catch(() => {
      if (!mounted.current || attempt !== playAttempt.current) return;
      setLoading(false);
      setPlaying(false);
      setError(true);
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    const audio = ref.current;
    return () => {
      mounted.current = false;
      ++playAttempt.current;
      activeUrl.current = null;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  // Assign only a bundled, reviewed URL; start playback synchronously in the user's gesture.
  const startTrack = useCallback((next: Track) => {
    const audio = ref.current;
    if (!audio) return;
    const url = audioUrlForRecitation(next.recitation, next.surah);
    ++playAttempt.current;
    activeUrl.current = null;
    audio.pause();
    setPlaying(false);
    setLoading(false);
    setTime(0);
    setDuration(0);
    setError(false);
    setTrack(next);
    if (!url) {
      audio.removeAttribute("src");
      audio.load();
      setError(true);
      return;
    }
    activeUrl.current = url;
    audio.src = url;
    audio.load();
    const attempt = ++playAttempt.current;
    setLoading(true);
    void audio.play().catch(() => {
      if (mounted.current && attempt === playAttempt.current) {
        setLoading(false);
        setPlaying(false);
        setError(true);
      }
    });
  }, []);

  const play = (next: Track) => {
    if (track?.recitation.id === next.recitation.id && track.surah === next.surah) begin();
    else startTrack(next);
  };

  const move = useCallback((step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableRecitationSurah(track.recitation, track.surah, step);
    if (surah) startTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  }, [track, startTrack]);

  const close = () => {
    ++playAttempt.current;
    activeUrl.current = null;
    ref.current?.pause();
    ref.current?.removeAttribute("src");
    ref.current?.load();
    setPlaying(false);
    setLoading(false);
    setTime(0);
    setDuration(0);
    setError(false);
    setTrack(null);
  };

  const retry = () => {
    const audio = ref.current;
    if (!audio || !activeUrl.current) return;
    audio.load();
    begin();
  };

  // Android lock-screen and headset controls, where the browser supports Media Session.
  useEffect(() => {
    if (!track || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = new MediaMetadata({
        title: `سورة ${track.name}`,
        artist: track.reciter.name,
        album: recitationLabel(track.recitation),
      });
    } catch {
      // Optional metadata must never block playback.
    }
    const bind = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try { session.setActionHandler(action, handler); } catch { /* Browser does not support this action. */ }
    };
    bind("play", () => begin());
    bind("pause", () => ref.current?.pause());
    bind("previoustrack", () => move(-1));
    bind("nexttrack", () => move(1));
    bind("seekbackward", (details) => {
      const audio = ref.current;
      if (audio && Number.isFinite(audio.duration)) audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset ?? 10));
    });
    bind("seekforward", (details) => {
      const audio = ref.current;
      if (audio && Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + (details.seekOffset ?? 10));
    });
    bind("seekto", (details) => {
      const audio = ref.current;
      if (audio && details.seekTime !== undefined && Number.isFinite(details.seekTime)) {
        audio.currentTime = Math.max(0, Math.min(details.seekTime, Number.isFinite(audio.duration) ? audio.duration : details.seekTime));
      }
    });
    return () => {
      for (const action of ["play", "pause", "previoustrack", "nexttrack", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]) bind(action, null);
      session.metadata = null;
      try { session.setPositionState(); } catch { /* Position state is optional. */ }
    };
  }, [track, begin, move]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = !track ? "none" : playing ? "playing" : "paused";
  }, [track, playing]);

  useEffect(() => () => {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) navigator.mediaSession.playbackState = "none";
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      if (duration > 0 && Number.isFinite(duration)) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: ref.current?.playbackRate || 1,
          position: Math.max(0, Math.min(time, duration)),
        });
      } else {
        navigator.mediaSession.setPositionState();
      }
    } catch {
      // Some browsers expose Media Session without position-state support.
    }
  }, [time, duration, playing]);

  return <PlayerContext.Provider value={{ track, play }}>
    <div className={track ? "has-recitation" : undefined}>{children}</div>
    <audio ref={ref} preload="none" data-recitation-audio
      onPlay={(event) => { const audio = event.currentTarget; if (isCurrentAudio(audio)) { pauseOtherAudio(audio); setPlaying(true); } }}
      onPlaying={(event) => { if (isCurrentAudio(event.currentTarget)) setLoading(false); }}
      onWaiting={(event) => { if (isCurrentAudio(event.currentTarget)) setLoading(true); }}
      onStalled={(event) => { if (isCurrentAudio(event.currentTarget)) setLoading(true); }}
      onPause={(event) => {
        const audio = event.currentTarget;
        if (isCurrentAudio(audio) && audio.paused) {
          ++playAttempt.current;
          setPlaying(false);
          setLoading(false);
        }
      }}
      onEnded={(event) => { if (isCurrentAudio(event.currentTarget)) { setPlaying(false); setLoading(false); } }}
      onError={(event) => { if (isCurrentAudio(event.currentTarget)) { setError(true); setLoading(false); setPlaying(false); } }}
      onTimeUpdate={(event) => { if (isCurrentAudio(event.currentTarget)) setTime(event.currentTarget.currentTime); }}
      onLoadedMetadata={(event) => { if (isCurrentAudio(event.currentTarget)) setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0); }}
    />
    {track && <section className="recitation-dock border-t border-border bg-card text-card-foreground" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>سورة {track.name}</Link><p className="truncate text-xs text-muted-foreground">{track.reciter.name} · {recitationLabel(track.recitation)}</p></div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!nextAvailableRecitationSurah(track.recitation, track.surah, -1)} onClick={() => move(-1)}><SkipBack /></Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => { if (playing) ref.current?.pause(); else begin(); }}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!nextAvailableRecitationSurah(track.recitation, track.surah, 1)} onClick={() => move(1)}><SkipForward /></Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={close}><X /></Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs tabular-nums">{audioTime(time)}</span>
          <Slider dir="ltr" className="flex-1" aria-label="موضع التلاوة" min={0} max={duration || 1} step={1} value={[Math.min(time, duration || 1)]} disabled={!duration} onValueChange={([value]) => { if (ref.current && value !== undefined) ref.current.currentTime = value; }} />
          <span className="text-xs tabular-nums">{duration ? audioTime(duration) : "—"}</span>
          {volumeSupported && <div className="flex w-16 items-center gap-2 sm:w-28"><Volume2 className="hidden size-4 sm:block" /><Slider dir="ltr" aria-label="مستوى الصوت" min={0} max={1} step={0.05} value={[volume]} onValueChange={([value]) => {
            if (!ref.current || value === undefined) return;
            ref.current.volume = value;
            if (Math.abs(ref.current.volume - value) > 0.01) setVolumeSupported(false); else setVolume(value);
          }} /></div>}
        </div>
        {loading && !error && <p role="status" className="text-xs text-muted-foreground">جارٍ تحميل التلاوة…</p>}
        {error && <div role="alert" className="flex items-center gap-2 text-xs text-destructive"><span className="flex-1">{offline ? "الجهاز غير متصل بالشبكة. أعد الاتصال ثم أعد المحاولة." : "تعذّر تحميل التلاوة؛ تحقق من الاتصال أو جرّب تسجيلًا آخر."}</span><Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={retry}><RotateCcw /></Button></div>}
      </div>
    </section>}
  </PlayerContext.Provider>;
}
