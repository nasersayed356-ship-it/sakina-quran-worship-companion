import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DailyAdhkarView } from "@/components/DailyAdhkarView";

vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: ReactNode }) => <a>{children}</a> }));
import { DAILY_ADHKAR_STORAGE_KEY } from "@/lib/adhkar";

describe("DailyAdhkarView cross-tab synchronization", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it("refreshes the visible morning progress when another tab changes daily adhkar", async () => {
    render(<DailyAdhkarView />);
    expect(await screen.findByText("العدد: ٠ / ٣")).toBeInTheDocument();

    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const updated = JSON.stringify({
      [day]: { morning: { "three-quls": 2 } },
    });
    window.localStorage.setItem(DAILY_ADHKAR_STORAGE_KEY, updated);
    fireEvent(window, new StorageEvent("storage", {
      key: DAILY_ADHKAR_STORAGE_KEY,
      newValue: updated,
      storageArea: window.localStorage,
    }));

    await waitFor(() => {
      expect(screen.getByText("العدد: ٢ / ٣")).toBeInTheDocument();
    });
  });

  it("refreshes after storage is cleared in another tab", async () => {
    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    window.localStorage.setItem(DAILY_ADHKAR_STORAGE_KEY, JSON.stringify({
      [day]: { morning: { "three-quls": 2 } },
    }));
    render(<DailyAdhkarView />);
    expect(await screen.findByText("العدد: ٢ / ٣")).toBeInTheDocument();

    window.localStorage.clear();
    fireEvent(window, new StorageEvent("storage", { key: null, newValue: null }));

    await waitFor(() => {
      expect(screen.getByText("العدد: ٠ / ٣")).toBeInTheDocument();
    });
  });
});
