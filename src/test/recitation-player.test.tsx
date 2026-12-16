import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RecitationProvider, useRecitations } from "@/components/RecitationPlayer";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, className, to }: { children: React.ReactNode; className?: string; to?: string }) => <a className={className} href={to}>{children}</a>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }: React.PropsWithChildren<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }>) => {
    const { variant, size, ...buttonProps } = props;
    void variant;
    void size;
    return <button {...buttonProps}>{children}</button>;
  },
}));
vi.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange, ...props }: { value?: number[]; onValueChange?: (value: number[]) => void; "aria-label"?: string; disabled?: boolean; min?: number; max?: number; step?: number; className?: string }) => (
    <input type="range" aria-label={props["aria-label"]} disabled={props.disabled} min={props.min} max={props.max} step={props.step} className={props.className} value={value?.[0] ?? 0} onChange={(event) => onValueChange?.([Number(event.currentTarget.value)])} />
  ),
}));
vi.mock("@/lib/recitations", () => ({
  audioTime: (value: number) => String(value),
  audioUrl: (_reciter: { id: string }, surah: number) => surah >= 1 && surah <= 3 ? `https://audio.example/${surah}.mp3` : null,
  nextAvailableSurah: (_reciter: { id: string }, surah: number, step: -1 | 1) => {
    const next = surah + step;
    return next >= 1 && next <= 3 ? next : null;
  },
}));
vi.mock("@/lib/audio-playback", () => ({ pauseOtherAudio: vi.fn() }));

const reciter = { id: "test", name: "قارئ تجريبي", path: "test", moshafName: "حفص", surahs: [1, 2, 3] } as const;
function Controls() {
  const { play } = useRecitations();
  return <>
    <button onClick={() => play({ reciter: reciter as never, surah: 1, name: "الفاتحة" })}>ابدأ</button>
    <button onClick={() => play({ reciter: reciter as never, surah: 2, name: "البقرة" })}>السورة الثانية</button>
    <button onClick={() => play({ reciter: reciter as never, surah: 4, name: "سورة غير متاحة" })}>سورة غير متاحة</button>
  </>;
}

describe("RecitationProvider source lifecycle", () => {
  beforeEach(() => {
    Object.defineProperty(HTMLMediaElement.prototype, "currentSrc", {
      configurable: true,
      get() { return this.getAttribute("src") ?? ""; },
    });
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("clears the previous audio source when the selected surah is unavailable and retry cannot replay it", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<RecitationProvider><Controls /></RecitationProvider>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ" }));
    const audio = document.querySelector("audio")!;
    expect(audio.getAttribute("src")).toBe("https://audio.example/1.mp3");
    const playsBeforeUnavailable = play.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "سورة غير متاحة" }));
    expect(audio.hasAttribute("src")).toBe(false);
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "إعادة تحميل التلاوة" }));
    expect(audio.hasAttribute("src")).toBe(false);
    expect(play).toHaveBeenCalledTimes(playsBeforeUnavailable);
  });

  it("ignores a rejected play promise belonging to a track that is no longer selected", async () => {
    let rejectFirst!: (reason?: unknown) => void;
    const firstAttempt = new Promise<void>((_resolve, reject) => { rejectFirst = reject; });
    const play = vi.spyOn(HTMLMediaElement.prototype, "play")
      .mockReturnValueOnce(firstAttempt)
      .mockResolvedValueOnce(undefined);
    render(<RecitationProvider><Controls /></RecitationProvider>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ" }));
    fireEvent.click(screen.getByRole("button", { name: "السورة الثانية" }));

    rejectFirst(new DOMException("Old track rejected", "NotAllowedError"));
    await firstAttempt.catch(() => undefined);
    await waitFor(() => expect(play).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ignores a pending play rejection after the player is closed", async () => {
    let rejectPending!: (reason?: unknown) => void;
    const pending = new Promise<void>((_resolve, reject) => { rejectPending = reject; });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockReturnValueOnce(pending);
    render(<RecitationProvider><Controls /></RecitationProvider>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ" }));
    fireEvent.click(await screen.findByRole("button", { name: "إغلاق المشغل" }));

    rejectPending(new DOMException("Closed track rejected", "NotAllowedError"));
    await pending.catch(() => undefined);
    await Promise.resolve();
    expect(screen.queryByRole("region", { name: "مشغل التلاوات" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("pauses the active audio before switching to a newly selected surah", async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause");
    render(<RecitationProvider><Controls /></RecitationProvider>);
    fireEvent.click(screen.getByRole("button", { name: "ابدأ" }));
    await waitFor(() => expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://audio.example/1.mp3"));
    const pausesBeforeSwitch = pause.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "السورة الثانية" }));
    await waitFor(() => expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://audio.example/2.mp3"));
    expect(pause.mock.calls.length).toBeGreaterThan(pausesBeforeSwitch);
  });
});
