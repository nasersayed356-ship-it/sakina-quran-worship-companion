import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("whole-surah repeat control", () => {
  it("binds the repeat preference to the audio element loop behavior", () => {
    const player = readFileSync("src/components/RecitationPlayer.tsx", "utf8");
    expect(player).toContain("const [repeatSurah, setRepeatSurah] = useState(false);");
    expect(player).toContain('data-recitation-audio loop={repeatSurah}');
    expect(player).toContain("onToggleRepeat={() => setRepeatSurah((value) => !value)}");
    expect(player).toContain("setRepeatSurah(false)");
  });

  it("exposes an accessible toggle state in the persistent recitation dock", () => {
    const dock = readFileSync("src/components/RecitationDock.tsx", "utf8");
    expect(dock).toContain('aria-label={repeatSurah ? "إيقاف تكرار السورة" : "تكرار السورة"}');
    expect(dock).toContain("aria-pressed={repeatSurah}");
    expect(dock).toContain("onClick={onToggleRepeat}");
  });
});
