import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("mobile and senior-friendly Quran controls", () => {
  it("provides a 44px minimum interaction area for slider controls", () => {
    const slider = readFileSync("src/components/ui/slider.tsx", "utf8");
    expect(slider).toContain('h-11 w-full');
    expect(slider).toContain('h-6 w-6');
    expect(slider).toContain('h-2 w-full');
  });

  it("provides 44px square icon buttons", () => {
    const button = readFileSync("src/components/ui/button.tsx", "utf8");
    expect(button).toContain('icon: "h-11 w-11 shrink-0"');
  });

  it("keeps the Quran reader controls flexible on narrow screens", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain('className="flex flex-wrap items-end gap-4 border-b border-border pb-4"');
    expect(reader).toContain('className="flex flex-wrap items-end gap-2"');
    expect(reader).toContain('className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"');
  });

  it("retains a labeled font-size control and explicit numeric input labels", () => {
    const reader = readFileSync("src/components/QuranReader.tsx", "utf8");
    expect(reader).toContain('aria-label="حجم خط القرآن"');
    expect(reader).toContain('aria-label="رقم الآية"');
    expect(reader).toContain('aria-label="من آية"');
    expect(reader).toContain('aria-label="إلى آية"');
  });
});
