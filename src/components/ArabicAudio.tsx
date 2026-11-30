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
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const playRequest = useRef(0);
  useEffect(() => {
    const audio = ref.current;
    setError(false);
    setTime(0);
    setDuration(0);
    setPlaying(false);
    return () => { ++playRequest.current; audio?.pause(); };
  }, [src]);
  return <div className="space-y-2" aria-label={label}>
    <audio key={src} ref={ref} src={src} preload="metadata" onPlay={(e) => { if (ref.current !== e.currentTarget) return; pauseOtherAudio(e.currentTarget); setPlaying(true); }} onPause={(e) => { if (ref.current === e.currentTarget) setPlaying(false); }} onEnded={(e) => { if (ref.current === e.currentTarget) setPlaying(false); }} onTimeUpdate={(e) => { if (ref.current === e.currentTarget) setTime(e.currentTarget.currentTime); }} onLoadedMetadata={(e) => { if (ref.current === e.currentTarget) setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0); }} onError={(e) => { if (ref.current === e.currentTarget) setError(true); }} />
    <div className="flex items-center gap-3">
      <Button variant="outline" size="icon" title={playing ? "إيقاف مؤقت" : "تشغيل"} aria-label={playing ? "إيقاف التسجيل مؤقتًا" : "تشغيل التسجيل"} onClick={() => {
        const audio = ref.current;
        if (!audio) return;
        if (playing) { ++playRequest.current; audio.pause(); } else {
          const request = ++playRequest.current;
          setError(false);
          void audio.play().catch(() => {
            if (playRequest.current === request && ref.current === audio) setError(true);
          });
        }
      }}>{playing ? <Pause /> : <Play />}</Button>
      <Slider dir="ltr" className="flex-1" aria-label="موضع التسجيل" min={0} max={duration || 1} step={0.1} value={[Math.min(time, duration || 1)]} disabled={!duration} onValueChange={([v]) => { if (ref.current && v !== undefined) ref.current.currentTime = v; }} />
      <span className="text-xs tabular-nums">{audioTime(time)} / {audioTime(duration)}</span>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">تعذّر تشغيل التسجيل؛ أعد المحاولة أو تحقق من دعم صيغة الصوت.</p>}
  </div>;
}