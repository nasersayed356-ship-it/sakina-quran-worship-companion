import { describe, expect, it } from "vitest";
import { VERIFIED_ADHKAR } from "@/lib/adhkar";

describe("verified adhkar catalogue", () => {
  it("contains only complete entries with source, grading and references", () => {
    expect(VERIFIED_ADHKAR.length).toBeGreaterThanOrEqual(4);
    for (const item of VERIFIED_ADHKAR) {
      expect(item.id).toBeTruthy();
      expect(item.morningText.trim().length).toBeGreaterThan(0);
      expect(item.eveningText.trim().length).toBeGreaterThan(0);
      expect(Number.isInteger(item.repeat)).toBe(true);
      expect(item.repeat).toBeGreaterThan(0);
      expect(item.source).toBeTruthy();
      expect(item.grading).toBeTruthy();
      expect(item.referenceUrl.startsWith("https://")).toBe(true);
    }
  });

  it("uses separate morning and evening wording when the narration specifies it", () => {
    const item = VERIFIED_ADHKAR.find((entry) => entry.id === "allahumma-bika");
    expect(item?.morningText).toContain("أَصْبَحْنَا");
    expect(item?.eveningText).toContain("أَمْسَيْنَا");
    expect(item?.morningText).not.toBe(item?.eveningText);
  });
});
