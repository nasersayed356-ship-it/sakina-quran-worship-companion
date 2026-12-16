import type React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ArabicAudio } from "@/components/ArabicAudio";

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

describe("ArabicAudio source lifecycle", () => {
  beforeEach(() => {
    Object.defineProperty(HTMLMediaElement.prototype, "currentSrc", {
      configurable: true,
      get() { return this.getAttribute("src") ?? ""; },
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("replaces the audio element when its source changes and ignores old-element events", () => {
    const { rerender } = render(<ArabicAudio src="https://audio.example/first.mp3" label="التسجيل" />);
    const previousAudio = document.querySelector("audio")!;
    rerender(<ArabicAudio src="https://audio.example/second.mp3" label="التسجيل" />);
    const currentAudio = document.querySelector("audio")!;

    expect(currentAudio).not.toBe(previousAudio);
    fireEvent.play(currentAudio);
    fireEvent.error(previousAudio);
    fireEvent.pause(previousAudio);

    expect(screen.getByRole("button", { name: "إيقاف التسجيل مؤقتًا" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(currentAudio.getAttribute("src")).toBe("https://audio.example/second.mp3");
  });

  it("ignores a rejected play promise after the source changes", async () => {
    let rejectPending!: (reason?: unknown) => void;
    const pending = new Promise<void>((_resolve, reject) => { rejectPending = reject; });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockReturnValueOnce(pending);
    const { rerender } = render(<ArabicAudio src="https://audio.example/first.mp3" label="التسجيل" />);

    fireEvent.click(screen.getByRole("button", { name: "تشغيل التسجيل" }));
    rerender(<ArabicAudio src="https://audio.example/second.mp3" label="التسجيل" />);
    rejectPending(new DOMException("Old source rejected", "NotAllowedError"));
    await pending.catch(() => undefined);
    await Promise.resolve();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://audio.example/second.mp3");
  });

  it("ignores a pending play rejection after the user pauses", async () => {
    let rejectPending!: (reason?: unknown) => void;
    const pending = new Promise<void>((_resolve, reject) => { rejectPending = reject; });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockReturnValueOnce(pending);
    render(<ArabicAudio src="https://audio.example/recording.mp3" label="التسجيل" />);

    fireEvent.click(screen.getByRole("button", { name: "تشغيل التسجيل" }));
    const audio = document.querySelector("audio")!;
    fireEvent.play(audio);
    fireEvent.click(screen.getByRole("button", { name: "إيقاف التسجيل مؤقتًا" }));
    fireEvent.pause(audio);
    rejectPending(new DOMException("Paused play rejected", "AbortError"));
    await pending.catch(() => undefined);
    await Promise.resolve();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تشغيل التسجيل" })).toBeInTheDocument();
  });
});
