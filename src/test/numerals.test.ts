import { describe, expect, it } from "vitest";
import { arabicDigits, latinDigits } from "@/lib/numerals";

describe("numeric values survive Arabic presentation", () => {
  it("preserves all ten numeric digits through display and parsing", () => {
    expect(arabicDigits("0123456789")).toBe("٠١٢٣٤٥٦٧٨٩");
    expect(latinDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
  });
  it("preserves actual signed decimal coordinates", () => {
    expect(Number(latinDigits(arabicDigits(-30.0444)))).toBe(-30.0444);
  });
  it("accepts mixed digit input without changing the numerical value", () => {
    expect(Number(latinDigits("٢5٥"))).toBe(255);
  });
});