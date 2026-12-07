import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [volumeSupported, setVolumeSupported] = useState(true);
  const names = useRef<string[]>([]);
  const playAttempt = useRef(0);
  const activeUrl = useRef<string | null>(null);
  const isCurrentAudio = (audio: HTMLAudioElement) => Boolean(activeUrl.current && audio.currentSrc === activeUrl.current);
  useEffect(() => { if (track && !names.current.length) void import("@/data/quran/quran.json").then((d) => { names.current = d.default.surahs.map((s) => s.name); }); }, [track]);

  const begin = () => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.ended) audio.currentTime = 0;
    const attempt = playAttempt.current;
    setError(false);
    setLoading(true);
    void audio.play().catch(() => {
      if (attempt === playAttempt.current) { setLoading(false); setError(true); }
    });
  };

  // Assign the bundled, reviewed URL and call play in the actual user gesture.
  const startTrack = (next: Track) => {
    const attempt = ++playAttempt.current;
    const audio = ref.current;
    const url = audioUrlForRecitation(next.recitation, next.surah);
    setTrack(next);
    setTime(0);
    setDuration(0);
    setPlaying(false);
    setError(false);
    if (!audio || !url) {
      activeUrl.current = null;
      audio?.pause();
      audio?.removeAttribute("src");
      audio?.load();
      setLoading(false);
      setError(true);
      return;
    }
    activeUrl.current = url;
    audio.pause();
    audio.src = url;
    audio.load();
    setLoading(true);
    void audio.play().catch(() => {
      if (attempt === playAttempt.current) { setLoading(false); setError(true); }
    });
  };

  const play = (next: Track) => {
    if (track?.recitation.id === next.recitation.id && track.surah === next.surah) begin();
    else startTrack(next);
  };
  const move = (step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableRecitationSurah(track.recitation, track.surah, step);
    if (surah) startTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  };
  return <PlayerContext.Provider value={{ track, play }}>
    <div className={track ? "has-recitation" : undefined}>{children}</div>
    <audio ref={ref} preload="none" data-recitation-audio onPlay={(e) => { if (isCurrentAudio(e.currentTarget)) { pauseOtherAudio(e.currentTarget); setPlaying(true); } }} onPlaying={(e) => { if (isCurrentAudio(e.currentTarget)) setLoading(false); }} onWaiting={(e) => { if (isCurrentAudio(e.currentTarget)) setLoading(true); }} onPause={(e) => { if (isCurrentAudio(e.currentTarget) && e.currentTarget.paused) { setPlaying(false); setLoading(false); } }} onEnded={(e) => { if (isCurrentAudio(e.currentTarget)) { setPlaying(false); setLoading(false); } }} onError={(e) => { if (isCurrentAudio(e.currentTarget)) { setError(true); setLoading(false); setPlaying(false); } }} onTimeUpdate={(e) => { if (isCurrentAudio(e.currentTarget)) setTime(e.currentTarget.currentTime); }} onLoadedMetadata={(e) => { if (isCurrentAudio(e.currentTarget)) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} />
    {track && <section className="recitation-dock border-t border-border bg-card text-card-foreground" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>سورة {track.name}</Link><p className="truncate text-xs text-muted-foreground">{track.reciter.name} · {recitationLabel(track.recitation)}</p></div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!nextAvailableRecitationSurah(track.recitation, track.surah, -1)} onClick={() => move(-1)}><SkipForward /></Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={() => { if (playing) ref.current?.pause(); else begin(); }}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!nextAvailableRecitationSurah(track.recitation, track.surah, 1)} onClick={() => move(1)}><SkipBack /></Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={() => { playAttempt.current += 1; activeUrl.current = null; ref.current?.pause(); ref.current?.removeAttribute("src"); ref.current?.load(); setTrack(null); }}><X /></Button>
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
        {error && <div role="alert" className="flex items-center gap-2 text-xs text-destructive"><span className="flex-1">تعذّر تحميل التلاوة؛ تحقق من الاتصال أو جرّب تسجيلًا آخر.</span><Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={begin}><RotateCcw /></Button></div>}
      </div>
    </section>}
  </PlayerContext.Provider>;
}
