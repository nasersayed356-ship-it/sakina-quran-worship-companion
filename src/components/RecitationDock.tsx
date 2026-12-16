import { Link } from "@tanstack/react-router";
import { Pause, Play, SkipBack, SkipForward, X, RotateCcw, Volume2, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { audioTime, type Reciter } from "@/lib/recitations";

type Track = { reciter: Reciter; surah: number; name: string };

type RecitationDockProps = {
  track: Track;
  playing: boolean;
  loading: boolean;
  error: boolean;
  offline: boolean;
  time: number;
  duration: number;
  volume: number;
  volumeSupported: boolean;
  repeatSurah: boolean;
  onToggleRepeat: () => void;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToggle: () => void;
  onClose: () => void;
  onRetry: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
};

export function RecitationDock({
  track,
  playing,
  loading,
  error,
  offline,
  time,
  duration,
  volume,
  volumeSupported,
  repeatSurah,
  onToggleRepeat,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
  onToggle,
  onClose,
  onRetry,
  onSeek,
  onVolumeChange,
}: RecitationDockProps) {
  return (
    <section className="recitation-dock border-t border-border bg-card text-card-foreground" aria-label="مشغل التلاوات">
      <div className="mx-auto grid max-w-5xl gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Link className="block truncate font-medium text-primary" to="/quran" search={{ surah: track.surah, ayah: 1 }}>
              سورة {track.name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">{track.reciter.name} · {track.reciter.moshafName}</p>
          </div>
          <Button variant="ghost" size="icon" aria-label="السورة السابقة" title="السورة السابقة" disabled={!canPrevious} onClick={onPrevious}>
            <SkipBack />
          </Button>
          <Button variant={repeatSurah ? "secondary" : "ghost"} size="icon" aria-label={repeatSurah ? "إيقاف تكرار السورة" : "تكرار السورة"} aria-pressed={repeatSurah} title={repeatSurah ? "تكرار السورة مفعّل" : "تكرار السورة"} onClick={onToggleRepeat}>
            <Repeat />
          </Button>
          <Button size="icon" aria-label={playing ? "إيقاف التلاوة مؤقتًا" : "تشغيل التلاوة"} title={playing ? "إيقاف مؤقت" : "تشغيل"} onClick={onToggle}>
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="السورة التالية" title="السورة التالية" disabled={!canNext} onClick={onNext}>
            <SkipForward />
          </Button>
          <Button variant="ghost" size="icon" aria-label="إغلاق المشغل" title="إيقاف وإغلاق" onClick={onClose}>
            <X />
          </Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs tabular-nums">{audioTime(time)}</span>
          <Slider
            dir="ltr"
            className="flex-1"
            aria-label="موضع التلاوة"
            min={0}
            max={duration || 1}
            step={1}
            value={[Math.min(time, duration || 1)]}
            disabled={!duration}
            onValueChange={([value]) => value !== undefined && onSeek(value)}
          />
          <span className="text-xs tabular-nums">{duration ? audioTime(duration) : "—"}</span>
          {volumeSupported && (
            <div className="flex w-16 items-center gap-2 sm:w-28">
              <Volume2 className="hidden size-4 sm:block" />
              <Slider
                dir="ltr"
                aria-label="مستوى الصوت"
                min={0}
                max={1}
                step={0.05}
                value={[volume]}
                onValueChange={([value]) => value !== undefined && onVolumeChange(value)}
              />
            </div>
          )}
        </div>
        {loading && !error && <p role="status" className="text-xs text-muted-foreground">جارٍ تحميل التلاوة…</p>}
        {error && (
          <div role="alert" className="flex items-center gap-2 text-xs text-destructive">
            <span className="flex-1">{offline ? "الجهاز غير متصل بالشبكة. أعد الاتصال ثم اختر إعادة المحاولة." : "تعذّر تحميل التلاوة؛ يمكنك إعادة المحاولة أو اختيار قارئ آخر."}</span>
            <Button variant="ghost" size="icon" aria-label="إعادة تحميل التلاوة" title="إعادة المحاولة" onClick={onRetry}>
              <RotateCcw />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
