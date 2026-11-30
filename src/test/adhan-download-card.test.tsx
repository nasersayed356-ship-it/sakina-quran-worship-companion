import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AdhanDownloadCard } from "@/components/AdhanDownloadCard";

afterEach(() => cleanup());

describe("AdhanDownloadCard", () => {
  it("links to the Egyptian muezzin catalog and official Egyptian Quran radio", () => {
    render(<AdhanDownloadCard />);

    const egyptianCatalog = screen.getByRole("link", {
      name: "فتح فهرس الأذان بأصوات القراء المصريين على موقع المنارة",
    });
    expect(egyptianCatalog).toHaveAttribute("href", "https://eslami-platform.vercel.app/adhan");
    expect(egyptianCatalog).toHaveAttribute("target", "_blank");
    expect(egyptianCatalog).toHaveAttribute("rel", "noopener noreferrer");

    const independentEgyptianArchive = screen.getByRole("link", {
      name: "فتح فهرس مستقل لتسجيلات أذان من مصر",
    });
    expect(independentEgyptianArchive).toHaveAttribute("href", "https://islamicaudio.net/ar/section/48");
    expect(independentEgyptianArchive).toHaveAttribute("rel", "noopener noreferrer");

    const cambridgeArchive = screen.getByRole("link", {
      name: "فتح أرشيف جامعة كامبريدج لتسجيلات مؤذني القاهرة",
    });
    expect(cambridgeArchive).toHaveAttribute("href", "https://www.repository.cam.ac.uk/items/2fbf4253-d3c7-47ae-a7a6-d904f6ec0159");
    expect(cambridgeArchive).toHaveAttribute("target", "_blank");
    expect(cambridgeArchive).toHaveAttribute("rel", "noopener noreferrer");

    const fullCambridgeCollection = screen.getByRole("link", {
      name: "فتح المجموعة الكاملة لأرشيف أصوات وأوجه الأذان في القاهرة بجامعة كامبريدج",
    });
    expect(fullCambridgeCollection).toHaveAttribute("href", "https://www.repository.cam.ac.uk/collections/7ec45509-5178-447e-96c5-a2baa7e47e9c");
    expect(fullCambridgeCollection).toHaveAttribute("target", "_blank");
    expect(fullCambridgeCollection).toHaveAttribute("rel", "noopener noreferrer");

    const radio = screen.getByRole("link", {
      name: "فتح الموقع الرسمي لإذاعة القرآن الكريم من القاهرة",
    });
    expect(radio).toHaveAttribute("href", "https://misrquran.gov.eg/");
    expect(radio).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/٣٥ مدخلًا/)).toBeInTheDocument();
    expect(screen.getByText(/١٩٤ تسجيلًا إجمالًا/)).toBeInTheDocument();
    expect(screen.getByText(/١٤٦ في تصنيف/)).toBeInTheDocument();
    expect(screen.getByText(/الأصوات التسعة/)).toBeInTheDocument();
    expect(screen.getByText(/نصر الدين طوبار/)).toBeInTheDocument();
    expect(screen.getByText(/لا تنسخ سكينة التسجيلات/)).toBeInTheDocument();
  });

  it("keeps the separate international muezzin collection available", () => {
    render(<AdhanDownloadCard />);
    expect(screen.getByRole("link", { name: /مكتبة أذان الحرم المكي بأصوات متعددة/ }))
      .toHaveAttribute("href", "https://islamhouse.com/ar/audios/808260/");
  });
});
