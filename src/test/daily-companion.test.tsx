import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DailyCompanion } from "@/components/DailyCompanion";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: undefined }),
}));
vi.mock("@/hooks/use-settings", () => ({
  useSettings: () => ({ settings: { location: null } }),
}));

describe("DailyCompanion cross-tab refresh", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: { surah: 1, ayah: 1 },
      bookmarks: [],
    }));
  });

  afterEach(() => cleanup());

  it("refreshes the displayed reading position when another tab changes local storage", async () => {
    render(<DailyCompanion />);
    expect(await screen.findByText("الفاتحة — الآية ١")).toBeInTheDocument();

    const updated = JSON.stringify({
      last: { surah: 1, ayah: 2 },
      bookmarks: [],
    });
    window.localStorage.setItem(READING_STORAGE_KEY, updated);
    fireEvent(window, new StorageEvent("storage", {
      key: READING_STORAGE_KEY,
      newValue: updated,
      storageArea: window.localStorage,
    }));

    await waitFor(() => {
      expect(screen.getByText("الفاتحة — الآية ٢")).toBeInTheDocument();
    });
  });

  it("refreshes all device-local cards when another tab clears storage", async () => {
    render(<DailyCompanion />);
    expect(await screen.findByText("الفاتحة — الآية ١")).toBeInTheDocument();

    window.localStorage.clear();
    fireEvent(window, new StorageEvent("storage", { key: null, newValue: null }));

    await waitFor(() => {
      expect(screen.getByText(/لم تبدأ القراءة بعد/)).toBeInTheDocument();
    });
  });
});
