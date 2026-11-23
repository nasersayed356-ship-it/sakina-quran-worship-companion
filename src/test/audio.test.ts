import { afterEach, describe, expect, it, vi } from "vitest";
import { pauseOtherAudio } from "@/components/ArabicAudio";

describe("audio player coordination", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("pauses every other audio element but keeps the selected player running", () => {
    const selected = document.createElement("audio");
    const recitation = document.createElement("audio");
    const personalRecording = document.createElement("audio");
    document.body.append(selected, recitation, personalRecording);

    const selectedPause = vi.spyOn(selected, "pause").mockImplementation(() => {});
    const recitationPause = vi.spyOn(recitation, "pause").mockImplementation(() => {});
    const personalPause = vi.spyOn(personalRecording, "pause").mockImplementation(() => {});

    pauseOtherAudio(selected);

    expect(selectedPause).not.toHaveBeenCalled();
    expect(recitationPause).toHaveBeenCalledOnce();
    expect(personalPause).toHaveBeenCalledOnce();
  });
});
