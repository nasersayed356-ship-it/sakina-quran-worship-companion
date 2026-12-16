// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("settings backup restore labels", () => {
  it("gives every newer backed-up progress store a human-readable Arabic label", () => {
    const settingsRoute = readFileSync("src/routes/settings.lazy.tsx", "utf8");
    expect(settingsRoute).toContain('import { QURAN_NOTES_STORAGE_KEY } from "@/lib/quran-study"');
    expect(settingsRoute).toContain('import { DAILY_ADHKAR_STORAGE_KEY } from "@/lib/adhkar"');
    expect(settingsRoute).toContain('[QURAN_NOTES_STORAGE_KEY]: "ملاحظات التدبر المرتبطة بالآيات"');
    expect(settingsRoute).toContain('[DAILY_ADHKAR_STORAGE_KEY]: "تقدم أذكار الصباح والمساء"');
  });
});
