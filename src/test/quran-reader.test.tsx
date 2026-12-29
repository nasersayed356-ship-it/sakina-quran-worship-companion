import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuranReader } from "@/components/QuranReader";
import { SettingsProvider } from "@/hooks/use-settings";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";
import type { QuranData } from "@/lib/quran";

vi.mock("@/components/SurahRecitation", () => ({
  SurahRecitation: () => null,
}));

vi.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange, ...props }: { value?: number[]; onValueChange?: (value: number[]) => void; "aria-label"?: string; disabled?: boolean; min?: number; max?: number; step?: number; className?: string }) => (
    <input type="range" aria-label={props["aria-label"]} disabled={props.disabled} min={props.min} max={props.max} step={props.step} className={props.className} value={value?.[0] ?? 0} onChange={(event) => onValueChange?.([Number(event.currentTarget.value)])} />
  ),
}));

const data: QuranData = {
  surahs: [
    {
      id: 1,
      name: "الفاتحة",
      transliteration: "Al-Fatihah",
      revelation: "Meccan",
      count: 2,
      verses: [
        { id: 1, text: "نص اختباري أول" },
        { id: 2, text: "نص اختباري ثان" },
      ],
    },
    {
      id: 2,
      name: "البقرة",
      transliteration: "Al-Baqarah",
      revelation: "Medinan",
      count: 2,
      verses: [
        { id: 1, text: "نص اختباري ثالث" },
        { id: 2, text: "نص اختباري رابع" },
      ],
    },
  ],
};

afterEach(() => { window.localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("QuranReader deep-link persistence", () => {
  it("saves initial and changed URL focus while preserving bookmarks", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const bookmark = { surah: 1, ayah: 1 };
    window.localStorage.setItem(
      READING_STORAGE_KEY,
      JSON.stringify({ last: bookmark, bookmarks: [bookmark] }),
    );
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: () => {},
    });

    const { rerender } = render(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 1, ayah: 2 }} />
      </SettingsProvider>,
    );

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "{}");
      expect(saved.last).toEqual({ surah: 1, ayah: 2 });
      expect(saved.bookmarks).toEqual([bookmark]);
    });

    rerender(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 2, ayah: 1 }} />
      </SettingsProvider>,
    );

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "{}");
      expect(saved.last).toEqual({ surah: 2, ayah: 1 });
      expect(saved.bookmarks).toEqual([bookmark]);
    });
  });
  it("does not write a deep link when browser storage access is blocked", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 1, ayah: 2 }} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "التخزين غير متاح",
    );
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

  it("updates the displayed deep link when storage is blocked without attempting a write", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    const write = vi.spyOn(Storage.prototype, "setItem");

    const { rerender } = render(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 1, ayah: 2 }} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("heading", { name: "سورة الفاتحة" })).toBeInTheDocument();
    rerender(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 2, ayah: 1 }} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("heading", { name: "سورة البقرة" })).toBeInTheDocument();
    expect(document.getElementById("verse-2:1")).toHaveClass("bg-secondary/40");
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

  it("does not overwrite an empty but present reading payload", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    window.localStorage.setItem(READING_STORAGE_KEY, "");
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 1, ayah: 1 }} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("التخزين غير متاح");
    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBe("");
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

  it("does not replace malformed reading data when opening a deep link", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    window.localStorage.setItem(READING_STORAGE_KEY, "{broken-json");
    const write = vi.spyOn(Storage.prototype, "setItem");
    render(
      <SettingsProvider>
        <QuranReader data={data} focus={{ surah: 1, ayah: 2 }} />
      </SettingsProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("التخزين غير متاح");
    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBe("{broken-json");
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

  it("does not overwrite a verse position that is outside its surah", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const invalidPayload = JSON.stringify({ last: { surah: 1, ayah: 3 }, bookmarks: [] });
    window.localStorage.setItem(READING_STORAGE_KEY, invalidPayload);
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <QuranReader data={data} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("التخزين غير متاح");
    fireEvent.click(screen.getByRole("button", { name: "فتح سورة الفاتحة" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "تحديد الآية ١" }));
    fireEvent.click(screen.getByRole("button", { name: "حفظ موضع القراءة عند الآية ١" }));

    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBe(invalidPayload);
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

  it("preserves malformed reading data after a manual verse-position action", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    window.localStorage.setItem(READING_STORAGE_KEY, "{broken-json");
    const write = vi.spyOn(Storage.prototype, "setItem");

    render(
      <SettingsProvider>
        <QuranReader data={data} />
      </SettingsProvider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent("التخزين غير متاح");
    fireEvent.click(screen.getByRole("button", { name: "فتح سورة الفاتحة" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "تحديد الآية ١" }));
    fireEvent.click(screen.getByRole("button", { name: "حفظ موضع القراءة عند الآية ١" }));

    expect(window.localStorage.getItem(READING_STORAGE_KEY)).toBe("{broken-json");
    expect(write).not.toHaveBeenCalledWith(READING_STORAGE_KEY, expect.any(String));
  });

});