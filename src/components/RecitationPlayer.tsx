import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { audioUrl, nextAvailableSurah, type Reciter } from "@/lib/recitations";
import { pauseOtherAudio } from "@/lib/audio-playback";

type Track = { reciter: Reciter; surah: number; name: string };
type State = { track: Track | null; play: (track: Track) => void };
const RecitationDock = lazy(() => import("./RecitationDock").then((module) => ({ default: module.RecitationDock })));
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
  const [repeatSurah, setRepeatSurah] = useState(false);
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
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (track && !names.current.length) {
      void import("@/data/quran/quran.json").then((data) => {
        names.current = data.default.surahs.map((surah) => surah.name);
      });
    }
  }, [track]);

  const begin = useCallback(() => {
    const audio = ref.current;
    if (!audio || sourceRef.current === null) return;
    const attempt = ++playAttemptRef.current;
    setError(false);
    setLoading(true);
    void audio.play().catch(() => {
      if (!mountedRef.current || playAttemptRef.current !== attempt) return;
      setLoading(false);
      setPlaying(false);
      setError(true);
    });
  }, []);

  useEffect(() => {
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

  // Keep play() synchronous with the user's gesture; this matters on Android.
  const startTrack = useCallback((next: Track) => {
    const audio = ref.current;
    if (!audio) return;
    const url = audioUrl(next.reciter, next.surah);
    ++playAttemptRef.current;
    sourceRef.current = null;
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
    sourceRef.current = url;
    audio.src = url;
    begin();
  }, [begin]);

  const play = (next: Track) => {
    if (track?.reciter.id === next.reciter.id && track.surah === next.surah) begin();
    else startTrack(next);
  };

  const move = useCallback((step: -1 | 1) => {
    if (!track) return;
    const surah = nextAvailableSurah(track.reciter, track.surah, step);
    if (surah) startTrack({ ...track, surah, name: names.current[surah - 1] ?? `السورة ${surah.toLocaleString("ar-EG-u-nu-arab")}` });
  }, [track, startTrack]);

  const close = () => {
    ++playAttemptRef.current;
    sourceRef.current = null;
    ref.current?.pause();
    ref.current?.removeAttribute("src");
    ref.current?.load();
    setPlaying(false); setLoading(false); setTime(0); setDuration(0); setError(false); setRepeatSurah(false); setTrack(null);
  };

  const retry = () => {
    ref.current?.load();
    begin();
  };

  // Expose the active recitation to Android lock-screen and headset controls
  // where the browser implements the Media Session API.
  useEffect(() => {
    if (!track || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    try {
      session.metadata = new MediaMetadata({
        title: `سورة ${track.name}`,
        artist: track.reciter.name,
        album: track.reciter.moshafName,
      });
    } catch {
      // Metadata is optional; playback itself must remain unaffected.
    }

    const bind = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try { session.setActionHandler(action, handler); } catch { /* Unsupported action on this browser. */ }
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
      for (const action of ["play", "pause", "previoustrack", "nexttrack", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]) {
        bind(action, null);
      }
      session.metadata = null;
      try { session.setPositionState(); } catch { /* Position state is optional. */ }
    };
  }, [track, begin, move]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = !track ? "none" : playing ? "playing" : "paused";
  }, [track, playing]);

  useEffect(() => () => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = "none";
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

  return (
    <PlayerContext.Provider value={{ track, play }}>
      <div className={track ? "has-recitation" : undefined}>{children}</div>
      <audio ref={ref} aria-hidden="true" tabIndex={-1} preload="none" data-recitation-audio loop={repeatSurah}
        onPlay={(event) => {
          const audio = event.currentTarget;
          if (!isCurrentSource(audio)) return;
          pauseOtherAudio(audio);
          setPlaying(true);
        }}
        onPlaying={(event) => {
          if (isCurrentSource(event.currentTarget)) setLoading(false);
        }}
        onWaiting={(event) => {
          if (isCurrentSource(event.currentTarget)) setLoading(true);
        }}
        onStalled={(event) => {
          if (isCurrentSource(event.currentTarget)) setLoading(true);
        }}
        onPause={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.paused) return; ++playAttemptRef.current; setPlaying(false); setLoading(false); }}
        onEnded={(e) => { const audio = e.currentTarget; if (!isCurrentSource(audio) || !audio.ended) return; setPlaying(false); setLoading(false); }}
        onError={(e) => {
          if (!isCurrentSource(e.currentTarget)) return;
          setError(true);
          setLoading(false);
          setPlaying(false);
        }}
        onTimeUpdate={(event) => {
          if (isCurrentSource(event.currentTarget)) setTime(event.currentTarget.currentTime);
        }}
        onLoadedMetadata={(event) => {
          if (isCurrentSource(event.currentTarget)) {
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0);
          }
        }}
      />
      {track && (
        <Suspense fallback={null}>
          <RecitationDock
            track={track}
            playing={playing}
            loading={loading}
            error={error}
            offline={offline}
            time={time}
            duration={duration}
            volume={volume}
            volumeSupported={volumeSupported}
            repeatSurah={repeatSurah}
            onToggleRepeat={() => setRepeatSurah((value) => !value)}
            canPrevious={Boolean(nextAvailableSurah(track.reciter, track.surah, -1))}
            canNext={Boolean(nextAvailableSurah(track.reciter, track.surah, 1))}
            onPrevious={() => move(-1)}
            onNext={() => move(1)}
            onToggle={() => {
              if (playing) ref.current?.pause();
              else begin();
            }}
            onClose={close}
            onRetry={retry}
            onSeek={(nextTime) => {
              if (ref.current) ref.current.currentTime = nextTime;
            }}
            onVolumeChange={(nextVolume) => {
              if (!ref.current) return;
              ref.current.volume = nextVolume;
              if (Math.abs(ref.current.volume - nextVolume) > 0.01) setVolumeSupported(false);
              else setVolume(nextVolume);
            }}
          />
        </Suspense>
      )}
    </PlayerContext.Provider>
  );
}
