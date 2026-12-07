import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { audioTime } from "@/lib/recitations";

// All audio, including personal recordings, pauses sibling players before playing.
export function pauseOtherAudio(current: HTMLAudioElement) {
  document.querySelectorAll("audio").forEach((audio) => { if (audio !== current) audio.pause(); });
}
export function ArabicAudio({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const playAttemptRef = useRef(0);
  const mountedRef = useRef(true);
  const sourceRef = useRef(src);
  sourceRef.current = src;
  const isCurrentSource = (audio: HTMLAudioElement) => {
    const expectedSrc = new URL(sourceRef.current, document.baseURI).href;
    return audio.currentSrc === expectedSrc;
  };
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => {
      const isOffline = !navigator.onLine;
      setOffline(isOffline);
      const audio = ref.current;
      // Reconnection only enables the user's retry; it never starts audio.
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
  useEffect(() => {
    ++playAttemptRef.current;
    setError(false); setLoading(false); setTime(0); setDuration(0); setPlaying(false);
  }, [src]);
  useEffect(() => {
    mountedRef.current = true;
    const audio = ref.current;
    return () => {
      mountedRef.current = false;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);
  return <div className="space-y-2" role="group" aria-label={label}>
    <audio ref={ref} src={src} aria-hidden="true" tabIndex={-1} preload="none" onPlay={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio)) return; pauseOtherAudio(audio); setLoading(false); setPlaying(true); }} onWaiting={(e) => { if (isCurrentSource(e.currentTarget)) setLoading(true); }} onStalled={(e) => { if (isCurrentSource(e.currentTarget)) setLoading(true); }} onPause={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.paused) return; ++playAttemptRef.current; setLoading(false); setPlaying(false); }} onEnded={(e) => { const audio = e.currentTarget; if (isCurrentSource(audio) && audio.ended) { setLoading(false); setPlaying(false); } }} onTimeUpdate={(e) => { if (isCurrentSource(e.currentTarget)) setTime(e.currentTarget.currentTime); }} onLoadedMetadata={(e) => { if (isCurrentSource(e.currentTarget)) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} onError={(e) => { if (isCurrentSource(e.currentTarget)) { setLoading(false); setError(true); } }} />
    <div className="flex items-center gap-3">
      <Button variant="outline" size="icon" title={playing ? "إيقاف مؤقت" : "تشغيل"} aria-label={playing ? "إيقاف التسجيل مؤقتًا" : "تشغيل التسجيل"} onClick={() => {
        const audio = ref.current;
        if (!audio) return;
        if (playing) {
          ++playAttemptRef.current;
          audio.pause();
        } else {
          const attempt = ++playAttemptRef.current;
          setError(false);
          setLoading(true);
          void audio.play().catch(() => {
            if (mountedRef.current && playAttemptRef.current === attempt) { setLoading(false); setError(true); }
          });
        }
      }}>{playing ? <Pause /> : <Play />}</Button>
      <Slider dir="ltr" className="flex-1" aria-label="موضع التسجيل" min={0} max={duration || 1} step={0.1} value={[Math.min(time, duration || 1)]} disabled={!duration} onValueChange={([v]) => { if (ref.current && v !== undefined) ref.current.currentTime = v; }} />
      <span className="text-xs tabular-nums">{audioTime(time)} / {audioTime(duration)}</span>
    </div>
    {loading && !error && <p role="status" className="text-sm text-muted-foreground">جارٍ تحميل التسجيل…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{offline ? "الجهاز غير متصل بالشبكة. أعد الاتصال ثم اضغط تشغيل للمحاولة مجددًا." : "تعذّر تشغيل التسجيل؛ اضغط تشغيل لإعادة المحاولة أو تحقق من دعم صيغة الصوت."}</p>}
  </div>;
}