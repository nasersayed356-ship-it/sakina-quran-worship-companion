import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FavoriteVerses } from "@/components/FavoriteVerses";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, asChild, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }) =>
    asChild ? <>{children}</> : <button onClick={onClick} {...props}>{children}</button>,
}));

const data = {
  surahs: [{
    id: 1, name: "الفاتحة", transliteration: "Al-Fatihah", revelation: "Meccan" as const,
    count: 1, verses: [{ id: 1, text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ" }],
  }],
};

describe("FavoriteVerses", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it("refreshes the displayed favorites when another tab changes Quran reading storage", async () => {
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: null, bookmarks: [{ surah: 1, ayah: 1 }],
    }));
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByText(/بِسْمِ اللَّهِ/)).toBeInTheDocument();

    const updated = JSON.stringify({ last: null, bookmarks: [] });
    window.localStorage.setItem(READING_STORAGE_KEY, updated);
    fireEvent(window, new StorageEvent("storage", {
      key: READING_STORAGE_KEY, newValue: updated, storageArea: window.localStorage,
    }));

    await waitFor(() => expect(screen.getByText("لا توجد آيات محفوظة في المفضلة.")).toBeInTheDocument());
  });

  it("removes a saved verse and persists the updated favorites list", async () => {
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: null, bookmarks: [{ surah: 1, ayah: 1 }],
    }));
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByText(/بِسْمِ اللَّهِ/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "إزالة 1:1 من المفضلة" }));
    await waitFor(() => expect(screen.getByText("لا توجد آيات محفوظة في المفضلة.")).toBeInTheDocument());
    expect(JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "null").bookmarks).toEqual([]);
  });

  it("warns instead of silently presenting corrupted favorites as an ordinary empty list", async () => {
    window.localStorage.setItem(READING_STORAGE_KEY, "{not valid json");
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذّرت قراءة سجل المفضلة");
    expect(screen.getByText("لا توجد آيات محفوظة في المفضلة.")).toBeInTheDocument();
  });

  it("normalizes recoverable malformed entries only after the user explicitly removes a verse", async () => {
    const original = JSON.stringify({
      last: null,
      bookmarks: [{ surah: 1, ayah: 1 }, { surah: 999, ayah: 1 }],
    });
    window.localStorage.setItem(READING_STORAGE_KEY, original);
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByText(/بِسْمِ اللَّهِ/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("بعض بيانات المفضلة غير صالحة");

    fireEvent.click(screen.getByRole("button", { name: "إزالة 1:1 من المفضلة" }));
    await waitFor(() => expect(screen.getByText("لا توجد آيات محفوظة في المفضلة.")).toBeInTheDocument());
    expect(JSON.parse(window.localStorage.getItem(READING_STORAGE_KEY) ?? "null")).toEqual({
      last: null, bookmarks: [],
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows valid saved verses and warns when malformed favorite entries were recovered", async () => {
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: null,
      bookmarks: [{ surah: 1, ayah: 1 }, { surah: 999, ayah: 1 }],
    }));
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByText(/بِسْمِ اللَّهِ/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("بعض بيانات المفضلة غير صالحة");
  });

  it("refreshes when another tab clears local storage", async () => {
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify({
      last: null, bookmarks: [{ surah: 1, ayah: 1 }],
    }));
    render(<FavoriteVerses data={data} />);
    expect(await screen.findByText(/بِسْمِ اللَّهِ/)).toBeInTheDocument();

    window.localStorage.clear();
    fireEvent(window, new StorageEvent("storage", { key: null, newValue: null }));
    await waitFor(() => expect(screen.getByText("لا توجد آيات محفوظة في المفضلة.")).toBeInTheDocument());
  });
});
