import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuranReader } from "@/components/QuranReader";
import { SettingsProvider } from "@/hooks/use-settings";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";
import type { QuranData } from "@/lib/quran";

vi.mock("@/components/SurahRecitation", () => ({ SurahRecitation: () => null }));

const data: QuranData = {
  surahs: [
    { id: 1, name: "الفاتحة", transliteration: "Al-Fatihah", revelation: "Meccan", count: 2, verses: [{ id: 1, text: "نص اختباري أول" }, { id: 2, text: "نص اختباري ثان" }] },
    { id: 2, name: "البقرة", transliteration: "Al-Baqarah", revelation: "Medinan", count: 2, verses: [{ id: 1, text: "نص اختباري ثالث" }, { id: 2, text: "نص اختباري رابع" }] },
  ],
};

function prepareDom() {
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: () => {} });
}

afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("QuranReader deep-link persistence", () => {
  it("saves initial and changed URL focus while preserving existing bookmarks", async () => {
    prepareDom();
    const bookmark = { surah: 1, ayah: 1 };
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({ last: bookmark, bookmarks: [bookmark] }));
    const { rerender } = render(<SettingsProvider><QuranReader data={data} focus={{ surah: 1, ayah: 2 }} /></SettingsProvider>);

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "{}");
      expect(saved.last).toEqual({ surah: 1, ayah: 2 });
      expect(saved.bookmarks).toEqual([bookmark]);
    });

    rerender(<SettingsProvider><QuranReader data={data} focus={{ surah: 2, ayah: 1 }} /></SettingsProvider>);
    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "{}");
      expect(saved.last).toEqual({ surah: 2, ayah: 1 });
      expect(saved.bookmarks).toEqual([bookmark]);
    });
  });

  it("keeps a deep link usable when browser storage is blocked and never attempts to write it", async () => {
    prepareDom();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("storage blocked"); });
    const write = vi.spyOn(Storage.prototype, "setItem");
    const { rerender } = render(<SettingsProvider><QuranReader data={data} focus={{ surah: 1, ayah: 2 }} /></SettingsProvider>);

    expect(await screen.findByRole("heading", { name: "سورة الفاتحة" })).toBeInTheDocument();
    rerender(<SettingsProvider><QuranReader data={data} focus={{ surah: 2, ayah: 1 }} /></SettingsProvider>);
    expect(await screen.findByRole("heading", { name: "سورة البقرة" })).toBeInTheDocument();
    expect(write.mock.calls.some(([key]) => key === READING_STORAGE_KEY)).toBe(false);
  });

  it("does not overwrite malformed reading data when opening a deep link", async () => {
    prepareDom();
    const malformed = "{broken-json";
    window.localStorage.setItem(READING_STORAGE_KEY, malformed);
    const write = vi.spyOn(Storage.prototype, "setItem");
    render(<SettingsProvider><QuranReader data={data} focus={{ surah: 1, ayah: 2 }} /></SettingsProvider>);

    expect(await screen.findByRole("alert")).toHaveTextContent("حافظنا على البيانات القديمة");
    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBe(malformed);
    expect(write.mock.calls.some(([key]) => key === READING_STORAGE_KEY)).toBe(false);
  });
});
