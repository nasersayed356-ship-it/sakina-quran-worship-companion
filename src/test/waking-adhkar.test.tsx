import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WakingAdhkar } from "@/components/WakingAdhkar";

const STORAGE_KEY = "sakina.adhkar.waking.v1";

describe("WakingAdhkar", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.setSystemTime();
    vi.useRealTimers();
  });

  it("shows the three sourced waking adhkar and starts with zero progress", () => {
    render(<WakingAdhkar />);

    expect(screen.getByRole("heading", { name: "أذكار الاستيقاظ من النوم" })).toBeInTheDocument();
    expect(screen.getByText(/الحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا/)).toBeInTheDocument();
    expect(screen.getByText(/ابن ماجه \(3878\)/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("٠ / ٣");
  });

  it("shows the complete Quran passage from Aal Imran 190 through 200 separately from the adhkar checklist", () => {
    render(<WakingAdhkar />);
    expect(screen.getByRole("heading", { name: "آيات من سورة آل عمران" })).toBeInTheDocument();
    expect(screen.getByText(/إِنَّ فِى خَلْقِ ٱلسَّمَـٰوَٰتِ/)).toBeInTheDocument();
    expect(screen.getByText(/يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuemax", "3");
    expect(screen.getAllByText(/الآيات ١٩٠–٢٠٠/).length).toBeGreaterThan(0);
  });

  it("persists completion and restores it on the next visit", async () => {
    const first = render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
      expect(saved.done).toEqual(["wake-1"]);
    });
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("١ / ٣");
    first.unmount();

    render(<WakingAdhkar />);
    await waitFor(() => expect(screen.getByRole("button", { name: "تمّ الذكر ✓" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("١ / ٣");
  });

  it("resets a valid but stale daily record without treating it as corrupt", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: "2000-01-01", done: ["wake-1"] }));
    render(<WakingAdhkar />);
    await waitFor(() => expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("٠ / ٣"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("protects malformed or unknown saved identifiers from being overwritten", async () => {
    const original = JSON.stringify({ date: "2026-12-15", done: ["wake-1", "not-a-real-item"] });
    window.localStorage.setItem(STORAGE_KEY, original);
    render(<WakingAdhkar />);
    expect(await screen.findByRole("alert")).toHaveTextContent("أوقفنا التعديل حتى لا نستبدل بياناتك القديمة");
    expect(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]).toBeDisabled();
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(original);
  });

  it("protects duplicate saved identifiers instead of silently rewriting the record", async () => {
    const now = new Date();
    const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const original = JSON.stringify({ date, done: ["wake-1", "wake-1", "wake-2"] });
    window.localStorage.setItem(STORAGE_KEY, original);
    render(<WakingAdhkar />);
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذّر التحقق من سجل الأذكار");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(original);
  });

  it("allows a completed item to be unchecked", async () => {
    render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: "تمّ الذكر ✓" }));

    await waitFor(() => expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("٠ / ٣"));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null").done).toEqual([]);
  });

  it("resets the visible progress after the local day changes while the page is open", async () => {
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: "2026-12-15", done: ["wake-1"] }));
    render(<WakingAdhkar />);

    await waitFor(() => expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuenow", "1"));

    vi.setSystemTime(new Date(2026, 11, 16, 0, 1, 0));
    fireEvent.focus(window);

    await waitFor(() => expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuenow", "0"));
  });

  it("resets progress automatically at local midnight without requiring focus", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 23, 59, 30));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ date: "2026-12-15", done: ["wake-1"] }));

    render(<WakingAdhkar />);
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuenow", "1");

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuenow", "0");
  });

  it("synchronizes progress changed in another browser tab", async () => {
    render(<WakingAdhkar />);
    const saved = JSON.stringify({ date: new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2, "0") + "-" + String(new Date().getDate()).padStart(2, "0"), done: ["wake-2"] });
    window.localStorage.setItem(STORAGE_KEY, saved);
    fireEvent(window, new StorageEvent("storage", { key: STORAGE_KEY, newValue: saved }));
    await waitFor(() => expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveAttribute("aria-valuenow", "1"));
    expect(screen.getByRole("button", { name: "تمّ الذكر ✓" })).toHaveAttribute("aria-pressed", "true");
  });

  it("warns clearly when local storage cannot save progress", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage is unavailable", "QuotaExceededError");
    });
    render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);

    expect(await screen.findByRole("alert")).toHaveTextContent("تعذّر حفظ التقدم على هذا الجهاز");
    expect(screen.getByRole("progressbar", { name: "تقدم أذكار الاستيقاظ" })).toHaveTextContent("١ / ٣");
  });
});
