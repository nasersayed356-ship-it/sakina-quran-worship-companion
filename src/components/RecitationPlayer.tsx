import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
  const playAttempt = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [volumeSupported, setVolumeSupported] = useState(true);
  const names = useRef<string[]>([]);
  useEffect(() => { if (track && !names.current.length) void import("@/data/quran/quran.json").then((d) => { names.current = d.default.surahs.map((s) => s.name); }); }, [track]);
  const begin = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    const attempt = ++playAttempt.current;
    setError(false); setLoading(true);
    void audio.play().catch(() => {
      // A rejected play() from an older track must not overwrite the current track's state.
      if (attempt === playAttempt.current && ref.current === audio) { setLoading(false); setError(true); }
    });
  }, []);
  useEffect(() => {
    const audio = ref.current;
    if (!audio || !track) return;
    ++playAttempt.current;
    audio.pause(); setPlaying(false); setLoading(false); setTime(0); setDuration(0); setError(false);
    const url = audioUrl(track.reciter, track.surah);
    if (!url) { setError(true); return; }
    audio.src = url; audio.load(); begin();
    return () => {
      ++playAttempt.current;
      audio.pause();
    };
  }, [track]);
  const play = (next: Track) => {
    if (track?.reciter.id === next.reciter.id && track.surah === next.surah) begin(); else setTrack(next);
  };
  const move = useCallback((step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableSurah(track.reciter, track.surah, step);
    if (surah) setTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  }, [track]);
  // Publish playback metadata and transport controls to supported browser/OS media surfaces.
  // This is a progressive enhancement; it does not replace a native Android media service.
  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const session = navigator.mediaSession;
    if (!session) return;
    if (!track) {
      try { session.metadata = null; session.playbackState = "none"; } catch { /* Browser exposes a read-only or partial Media Session implementation. */ }
      return;
    }
    if ("MediaMetadata" in window) {
      try {
        session.metadata = new MediaMetadata({
          title: `سورة ${track.name}`,
          artist: track.reciter.name,
          album: "سَكِينَة",
          artwork: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          ],
        });
      } catch { /* Metadata is optional; audio playback must remain unaffected. */ }
    }
    const audio = () => ref.current;
    const seekBy = (offset: number) => {
      const element = audio();
      if (!element || !Number.isFinite(element.duration)) return;
      element.currentTime = Math.max(0, Math.min(element.duration, element.currentTime + offset));
    };
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ["play", () => begin()],
      ["pause", () => audio()?.pause()],
      ["stop", () => {
        const element = audio();
        if (element) { element.pause(); element.currentTime = 0; }
      }],
      ["previoustrack", () => move(-1)],
      ["nexttrack", () => move(1)],
      ["seekbackward", (details) => seekBy(-(details.seekOffset ?? 10))],
      ["seekforward", (details) => seekBy(details.seekOffset ?? 10)],
      ["seekto", (details) => {
        const element = audio();
        if (!element || details.seekTime === undefined || !Number.isFinite(element.duration)) return;
        element.currentTime = Math.max(0, Math.min(element.duration, details.seekTime));
      }],
    ];
    for (const [action, handler] of handlers) {
      try { session.setActionHandler(action, handler); } catch { /* Action is not supported by this browser. */ }
    }
    return () => {
      for (const [action] of handlers) {
        try { session.setActionHandler(action, null); } catch { /* Action is not supported by this browser. */ }
      }
      try { session.metadata = null; session.playbackState = "none"; } catch { /* Browser exposes a read-only or partial Media Session implementation. */ }
    };
  }, [track, begin, move]);

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const session = navigator.mediaSession;
    if (!session) return;
    try { session.playbackState = !track ? "none" : playing ? "playing" : "paused"; } catch { /* Media Session state is best-effort on partial implementations. */ }
  }, [track, playing]);
  return <PlayerContext.Provider value={{ track, play }}>
    <div className={track ? "has-recitation" : undefined}>{children}</div>
    <audio key={track ? `${track.reciter.id}:${track.surah}` : "idle"} ref={ref} preload="none" data-recitation-audio
      onPlay={(e) => { if (ref.current !== e.currentTarget) return; pauseOtherAudio(e.currentTarget); setPlaying(true); }}
      onPlaying={(e) => { if (ref.current === e.currentTarget) setLoading(false); }}
      onWaiting={(e) => { if (ref.current === e.currentTarget) setLoading(true); }}
      onPause={(e) => { if (ref.current === e.currentTarget) { setPlaying(false); setLoading(false); } }}
      onEnded={(e) => { if (ref.current === e.currentTarget) { setPlaying(false); setLoading(false); } }}
      onError={(e) => { if (ref.current === e.currentTarget) { setError(true); setLoading(false); setPlaying(false); } }}
      onTimeUpdate={(e) => { if (ref.current === e.currentTarget) setTime(e.currentTarget.currentTime); }}
      onLoadedMetadata={(e) => { if (ref.current === e.currentTarget) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} />
    {track && <section className="recitation-dock border-t border-gold/35 bg-card/95 text-card-foreground shadow-[0_-8px_28px_-20px_hsl(var(--emerald)/0.5)] backdrop-blur-xl" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1" aria-live="polite" aria-atomic="true"><Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>سورة {track.name}</Link><p className="truncate text-xs text-muted-foreground">{track.reciter.name}</p></div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!nextAvailableSurah(track.reciter, track.surah, -1)} onClick={() => move(-1)}><SkipBack /></Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => { if (playing) ref.current?.pause(); else begin(); }}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!nextAvailableSurah(track.reciter, track.surah, 1)} onClick={() => move(1)}><SkipForward /></Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={() => { ref.current?.pause(); ref.current?.removeAttribute("src"); ref.current?.load(); setTrack(null); }}><X /></Button>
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
        {error && <div role="alert" className="flex items-center gap-2 text-xs text-destructive"><span className="flex-1">تعذّر تحميل التلاوة؛ تحقق من الاتصال أو جرّب قارئًا آخر.</span><Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={() => { ref.current?.load(); begin(); }}><RotateCcw /></Button></div>}
      </div>
    </section>}
  </PlayerContext.Provider>;
}
