import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  });

  it("shows the three sourced waking adhkar and starts with zero progress", () => {
    render(<WakingAdhkar />);

    expect(screen.getByRole("heading", { name: "أذكار الاستيقاظ من النوم" })).toBeInTheDocument();
    expect(screen.getByText(/الحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا/)).toBeInTheDocument();
    expect(screen.getByText(/ابن ماجه \(3878\)/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("٠ / ٣");
  });

  it("persists completion and restores it on the next visit", async () => {
    const first = render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);

    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
      expect(saved.done).toEqual(["wake-1"]);
    });
    expect(screen.getByRole("status")).toHaveTextContent("١ / ٣");
    first.unmount();

    render(<WakingAdhkar />);
    await waitFor(() => expect(screen.getByRole("button", { name: "تمّ الذكر ✓" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("status")).toHaveTextContent("١ / ٣");
  });

  it("ignores stale dates and unknown stored item identifiers", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      date: "2000-01-01",
      done: ["wake-1", "not-a-real-item"],
    }));
    render(<WakingAdhkar />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("٠ / ٣"));
  });

  it("allows a completed item to be unchecked", async () => {
    render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: "تمّ الذكر ✓" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("٠ / ٣"));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null").done).toEqual([]);
  });

  it("warns clearly when local storage cannot save progress", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage is unavailable", "QuotaExceededError");
    });
    render(<WakingAdhkar />);
    fireEvent.click(screen.getAllByRole("button", { name: "تحديد كمكتمل" })[0]!);

    expect(await screen.findByRole("alert")).toHaveTextContent("تعذّر حفظ التقدم على هذا الجهاز");
    expect(screen.getByRole("status")).toHaveTextContent("١ / ٣");
  });
});
