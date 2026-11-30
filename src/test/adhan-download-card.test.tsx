import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AdhanDownloadCard } from "@/components/AdhanDownloadCard";

afterEach(() => cleanup());

describe("AdhanDownloadCard", () => {
  it("offers the source's multi-muezzin collection through a clearly labeled download link", () => {
    render(<AdhanDownloadCard />);

    const link = screen.getByRole("link", {
      name: "فتح مكتبة تنزيل الأذان بأصوات متعددة على موقع IslamHouse",
    });
    expect(link).toHaveAttribute("href", "https://islamhouse.com/ar/audios/808260/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/٤١ تسجيلًا/)).toBeInTheDocument();
    expect(screen.getByText(/للاستخدام الشخصي/)).toBeInTheDocument();
  });
});
