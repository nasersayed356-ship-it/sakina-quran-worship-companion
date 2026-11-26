import { describe, expect, it } from "vitest";
import {
  defaultSettings,
  isContentDisplayAllowed,
  isWithinClockWindow,
  parseSettings,
} from "@/lib/settings";
import type { DailyContentWidgetSettings } from "@/lib/settings";

const base: DailyContentWidgetSettings = {
  ...defaultSettings.dailyContentWidget,
  enabled: true,
  selectedCategories: ["quran"],
};

describe("daily content widget settings", () => {
  it("allows one selected category and restores defaults for omitted widget fields", () => {
    const parsed = parseSettings({
      dailyContentWidget: {
        enabled: true,
        selectedCategories: ["quran"],
      },
    });

    expect(parsed.dailyContentWidget.enabled).toBe(true);
    expect(parsed.dailyContentWidget.selectedCategories).toEqual(["quran"]);
    expect(parsed.dailyContentWidget.intervalMinutes).toBe(60);
    expect(parsed.dailyContentWidget.pauseDuringAdhan).toBe(true);
  });

  it("supports selecting any combination or all categories", () => {
    const parsed = parseSettings({
      dailyContentWidget: {
        selectedCategories: ["quran", "hadith", "adhkar", "benefit"],
      },
    });

    expect(parsed.dailyContentWidget.selectedCategories).toHaveLength(4);
  });

  it("falls back safely when persisted category data is invalid", () => {
    const parsed = parseSettings({
      dailyContentWidget: {
        enabled: true,
        selectedCategories: ["quran", "unknown"],
      },
    });

    expect(parsed.dailyContentWidget).toEqual(defaultSettings.dailyContentWidget);
  });

  it("supports ordinary and overnight clock windows", () => {
    expect(isWithinClockWindow("10:00", "08:00", "22:00")).toBe(true);
    expect(isWithinClockWindow("23:30", "22:00", "07:00")).toBe(true);
    expect(isWithinClockWindow("06:59", "22:00", "07:00")).toBe(true);
    expect(isWithinClockWindow("07:00", "22:00", "07:00")).toBe(false);
  });

  it("allows display during the configured window when quiet hours are inactive", () => {
    const widget = {
      ...base,
      displayStart: "08:00",
      displayEnd: "22:00",
      quietHoursEnabled: false,
    };

    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 10, 0), widget)).toBe(true);
  });

  it("suppresses display during overnight quiet hours", () => {
    const widget = {
      ...base,
      displayStart: "00:00",
      displayEnd: "23:59",
      quietHoursEnabled: true,
      quietStart: "22:00",
      quietEnd: "07:00",
    };

    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 23, 0), widget)).toBe(false);
    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 12, 0), widget)).toBe(true);
  });

  it("suppresses display while adhan is playing when the option is enabled", () => {
    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 12, 0), base, true)).toBe(false);
    expect(isContentDisplayAllowed(
      new Date(2026, 0, 1, 12, 0),
      { ...base, pauseDuringAdhan: false },
      true,
    )).toBe(true);
  });

  it("never allows display when disabled or when no category is selected", () => {
    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 12, 0), { ...base, enabled: false })).toBe(false);
    expect(isContentDisplayAllowed(new Date(2026, 0, 1, 12, 0), { ...base, selectedCategories: [] })).toBe(false);
  });
});
