import { describe, expect, it } from "vitest";
import { buildCalendarDays, getNextLocalMidnight } from "@/lib/calendar";

describe("buildCalendarDays", () => {
  it("builds consecutive local dates across month and year boundaries", () => {
    const days = buildCalendarDays(new Date(2026, 11, 30, 9, 30), 4);
    expect(days.map((day) => [day.getFullYear(), day.getMonth(), day.getDate()])).toEqual([
      [2026, 11, 30],
      [2026, 11, 31],
      [2027, 0, 1],
      [2027, 0, 2],
    ]);
    expect(days.every((day) => day.getHours() === 9 && day.getMinutes() === 30)).toBe(true);
  });

  it("handles leap day and does not mutate the input date", () => {
    const start = new Date(2028, 1, 28, 12);
    const days = buildCalendarDays(start, 3);
    expect(days.map((day) => day.getDate())).toEqual([28, 29, 1]);
    expect(start.getDate()).toBe(28);
  });

  it("calculates the next local midnight without assuming a fixed 24-hour offset", () => {
    const now = new Date(2026, 11, 15, 23, 59, 30, 250);
    const next = getNextLocalMidnight(now);
    expect([next.getFullYear(), next.getMonth(), next.getDate(), next.getHours(), next.getMinutes(), next.getSeconds(), next.getMilliseconds()]).toEqual([
      2026, 11, 16, 0, 0, 0, 0,
    ]);
    expect(now.getDate()).toBe(15);
  });

  it("supports an empty range and rejects invalid counts", () => {
    expect(buildCalendarDays(new Date(2026, 0, 1), 0)).toEqual([]);
    expect(() => buildCalendarDays(new Date(), -1)).toThrow(RangeError);
    expect(() => buildCalendarDays(new Date(), 1.5)).toThrow(RangeError);
    expect(() => buildCalendarDays(new Date(), 367)).toThrow(RangeError);
  });
});
