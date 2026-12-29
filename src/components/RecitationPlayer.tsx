import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Pause, Play, SkipBack, SkipForward, X, RotateCcw, Volume2, Repeat } from "lucide-react";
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
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [volumeSupported, setVolumeSupported] = useState(true);
  const [repeatSurah, setRepeatSurah] = useState(false);
  const names = useRef<string[]>([]);
  const playRequest = useRef(0);
  useEffect(() => { if (track && !names.current.length) void import("@/data/quran/quran.json").then((d) => { names.current = d.default.surahs.map((s) => s.name); }); }, [track]);
  const begin = (selected: Track | null = track) => {
    const audio = ref.current;
    if (!audio || !selected) return;
    const request = ++playRequest.current;
    const url = audioUrl(selected.reciter, selected.surah);
    setError(false);
    setPlaying(false);
    setTime(0);
    setDuration(0);
    if (!url) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    if (audio.getAttribute("src") !== url) {
      audio.src = url;
      audio.load();
    }
    void audio.play().catch(() => {
      if (playRequest.current !== request) return;
      setLoading(false);
      setError(true);
      setPlaying(false);
    });
  };
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    audio.pause();
    setRepeatSurah(false);
    setPlaying(false);
    setTime(0);
    setDuration(0);
    if (track) begin(track);
    else {
      ++playRequest.current;
      audio.removeAttribute("src");
      audio.load();
      setLoading(false);
      setError(false);
    }
    // Pause the element captured by this effect before a track change
    // replaces it, so the previous recording cannot keep playing.
    return () => {
      ++playRequest.current;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [track]);
  const play = (next: Track) => {
    if (track?.reciter.id === next.reciter.id && track.surah === next.surah) begin(); else setTrack(next);
  };
  const move = (step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableSurah(track.reciter, track.surah, step);
    if (surah) setTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  };
  return <PlayerContext.Provider value={{ track, play }}>
    <div className={track ? "has-recitation" : undefined}>{children}</div>
    <audio key={track ? `${track.reciter.id}:${track.surah}` : "idle"} ref={ref} preload="none" data-recitation-audio loop={repeatSurah} onPlay={(e) => { if (ref.current !== e.currentTarget) return; pauseOtherAudio(e.currentTarget); setPlaying(true); }} onPlaying={(e) => { if (ref.current === e.currentTarget) setLoading(false); }} onWaiting={(e) => { if (ref.current === e.currentTarget) setLoading(true); }} onPause={(e) => { if (ref.current !== e.currentTarget) return; setPlaying(false); setLoading(false); }} onEnded={(e) => { if (ref.current !== e.currentTarget) return; if (!e.currentTarget.loop) setPlaying(false); setLoading(false); }} onError={(e) => { if (ref.current !== e.currentTarget) return; setError(true); setLoading(false); setPlaying(false); }} onTimeUpdate={(e) => { if (ref.current === e.currentTarget) setTime(e.currentTarget.currentTime); }} onLoadedMetadata={(e) => { if (ref.current === e.currentTarget) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} />
    {track && <section className="recitation-dock border-t border-border bg-card text-card-foreground" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>سورة {track.name}</Link><p className="truncate text-xs text-muted-foreground">{track.reciter.name}</p></div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!nextAvailableSurah(track.reciter, track.surah, -1)} onClick={() => move(-1)}><SkipBack /></Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => { if (playing) { ++playRequest.current; ref.current?.pause(); } else begin(); }}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!nextAvailableSurah(track.reciter, track.surah, 1)} onClick={() => move(1)}><SkipForward /></Button>
          <Button variant="ghost" size="icon" aria-label={repeatSurah ? "إيقاف تكرار السورة" : "تكرار السورة"} aria-pressed={repeatSurah} title={repeatSurah ? "تكرار السورة مفعّل" : "تكرار السورة"} onClick={() => setRepeatSurah((value) => !value)}><Repeat /></Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={() => { ++playRequest.current; ref.current?.pause(); ref.current?.removeAttribute("src"); ref.current?.load(); setTrack(null); }}><X /></Button>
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
        {error && <div role="alert" className="flex items-center gap-2 text-xs text-destructive"><span className="flex-1">تعذّر تحميل التلاوة؛ تحقق من الاتصال أو جرّب قارئًا آخر.</span><Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={() => begin(track)}><RotateCcw /></Button></div>}
      </div>
    </section>}
  </PlayerContext.Provider>;
}