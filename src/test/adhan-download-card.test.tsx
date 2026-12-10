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
    expect(screen.getByText(/هذه أرقام منقولة عن الفهرس وليست عدّادًا حيًا/)).toBeInTheDocument();
    expect(screen.getAllByText(/١٩٤ تسجيلًا إجمالًا/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/١٤٦ في تصنيف/).length).toBeGreaterThan(0);
    expect(screen.getByText(/الأصوات التسعة/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ علي حزين — ٢:٤١/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ فتحي قنديل — ٢:٥١/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ محمود إسماعيل الشريف — ٣:٥٤/)).toBeInTheDocument();
    expect(screen.getAllByText(/نصر الدين طوبار/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/لا تنسخ سكينة التسجيلات/)).toBeInTheDocument();
    expect(screen.getByText(/نموذج الإيداع الأصلي يسمي المؤدي الشيخ شعبان محمد شعبان شحاتة/)).toBeInTheDocument();
    expect(screen.getByText(/بينما يذكر الوصف المختصر للعنصر «Sheikh Said»/)).toBeInTheDocument();
  });


  it("lists individual adhan recordings from the official Egyptian Quran radio archive", () => {
    const { container } = render(<AdhanDownloadCard />);
    const links = [
      ["الشيخ عبد العظيم زاهر", "https://misrquran.gov.eg/audio-details/52c03c0d-4904-46c0-a6ae-ba2e569de555"],
      ["الشيخ محمد أحمد شبيب", "https://misrquran.gov.eg/audio-details/35cd0f8e-a29b-4d41-93a1-f9123a097206"],
      ["الشيخ محمود حسين منصور", "https://misrquran.gov.eg/audio-details/f9e7e6bb-87b6-40e7-99a8-2c1e3b0059d6"],
      ["الشيخ كامل يوسف البهتيمي", "https://misrquran.gov.eg/audio-details/fe0798b5-1719-4573-8b79-7a88a21693bc"],
      ["الشيخ محمد عبد العزيز الحصان", "https://misrquran.gov.eg/audio-details/1b039167-703b-42a0-b58f-8d6a1971a39b"],
      ["أذان الفجر — الشيخ محمد عبد العزيز حصان", "https://misrquran.gov.eg/audio-details/5c96e0f7-fd1e-432a-ae54-e929f0abe592"],
      ["الشيخ محمد صديق المنشاوي", "https://misrquran.gov.eg/audio-details/5cdeb169-d24b-4e22-aae2-0d84891c036c"],
      ["الشيخ أحمد محمد عامر", "https://misrquran.gov.eg/audio-details/76574b21-371c-4b61-a7f6-52ccd2cb0d0e"],
      ["الشيخ محمود عبد الحكم", "https://misrquran.gov.eg/audio-details/18de562c-e843-496b-a066-4ae958ff019a"],
      ["الشيخ عبد الواحد زكي راضي", "https://misrquran.gov.eg/audio-details/ac738234-876f-4d51-97f1-afbabedd7b9e"],
      ["الشيخ محمود خليل الحصري", "https://misrquran.gov.eg/audio-details/ee711ded-915f-41a8-a414-69a0b210810d"],
      ["الشيخ محمد رفعت", "https://misrquran.gov.eg/audio-details/04ddfe19-a6ea-4611-9b29-5227bc6c8077"],
      ["الشيخ محمد عطية حسب", "https://misrquran.gov.eg/audio-details/d27191f8-fce6-4790-b33d-6d39be44dd3b"],
      ["الشيخ عبد الوارث عبد العزيز الإمام", "https://misrquran.gov.eg/audio-details/788591d2-297a-470f-ac95-3621d1f94e04"],
      ["الشيخ أحمد أحمد نعينع", "https://misrquran.gov.eg/audio-details/8683c93e-a0d7-4cbc-9f73-7a5f8dd270c2"],
      ["الشيخ محمود علي البنا", "https://misrquran.gov.eg/audio-details/9d33098e-8d45-47de-86fc-d424d33ba55c"],
      ["الشيخ مصطفى إسماعيل", "https://misrquran.gov.eg/audio-details/5d15b162-5dfe-4b55-9217-4f20d26ccc12"],
      ["الشيخ محمد أحمد بسيوني", "https://misrquran.gov.eg/audio-details/2956716a-0489-4009-95f7-e31f7aad9e10"],
      ["الشيخ عبد الرحيم دويدار", "https://misrquran.gov.eg/audio-details/a1bc4f40-f0b4-472e-8c80-eb9615c44350"],
      ["الشيخ سيد النقشبندي", "https://misrquran.gov.eg/audio-details/ae587b62-9cdb-4ced-9808-3d44ebea3b71"],
      ["الشيخ شعبان عبد العزيز الصياد", "https://misrquran.gov.eg/audio-details/5d323ea4-d6d9-4eb6-9e50-8dbdc28cbf87"],
      ["الشيخ محمود محمد الخشت", "https://misrquran.gov.eg/audio-details/49f6f650-ad42-47d0-bea7-848218c31025"],
      ["الشيخ محمود محمد رمضان", "https://misrquran.gov.eg/audio-details/3d47acbf-b658-4ebd-b497-22b098784944"],
    ];
    const linksByHref = new Map(
      [...container.querySelectorAll<HTMLAnchorElement>("a[href]")].map((link) => [link.getAttribute("href"), link]),
    );
    for (const [name, href] of links) {
      const link = linksByHref.get(href);
      expect(link).toBeDefined();
      expect(link?.textContent).toContain(name);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });


  it("lists additional combined ibtihal and fajr adhan archive entries separately", () => {
    render(<AdhanDownloadCard />);

    const ibrahim = screen.getByRole("link", { name: "ابتهال وأذان الفجر — الشيخ إبراهيم الإسكندراني" });
    expect(ibrahim).toHaveAttribute("href", "https://misrquran.gov.eg/episodedetails/d29da2e8-1018-485f-940c-194a9e87e582");
    expect(ibrahim).toHaveAttribute("target", "_blank");
    expect(ibrahim).toHaveAttribute("rel", "noopener noreferrer");

    const toukhy = screen.getByRole("link", { name: "ابتهال وأذان الفجر — الشيخ محمد الطوخي" });
    expect(toukhy).toHaveAttribute("href", "https://misrquran.gov.eg/episodedetails/30a9837e-cce0-44a6-836f-5861deb3ae90");
    expect(toukhy).toHaveAttribute("target", "_blank");
    expect(toukhy).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("documents newly surfaced Egyptian muezzin names without inventing individual download links", () => {
    render(<AdhanDownloadCard />);

    expect(screen.getByText(/الشيخ علي حزين — ٢:٤١/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ فتحي قنديل — ٢:٥١/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ محمود إسماعيل الشريف — ٣:٥٤/)).toBeInTheDocument();
    expect(screen.getByText(/الشيخ عبد الوارث عبد العزيز الإمام — يظهر ضمن قائمة المؤذنين/)).toBeInTheDocument();

    const catalog = screen.getByRole("link", { name: "فتح فهرس الأذان الموسّع ومراجعة التسجيلات" });
    expect(catalog).toHaveAttribute("href", "https://eslami-platform.vercel.app/adhan");
    expect(catalog).toHaveAttribute("target", "_blank");
    expect(catalog).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("labels the Hussein Mosque archival item as a combined ibtihal and adhan recording", () => {
    render(<AdhanDownloadCard />);
    const link = screen.getByRole("link", { name: /ابتهال وأذان الفجر للشيخ محمد عمران/ });
    expect(link).toHaveAttribute("href", "https://misrquran.gov.eg/episodedetails/15819150-90c7-4761-a020-bf3f44a986a3");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });


  it("lists the CC0 Cairo morning adhan soundscape separately from named muezzins", () => {
    render(<AdhanDownloadCard />);
    const link = screen.getByRole("link", { name: /الاستماع إلى تسجيل أذان الصباح في القاهرة — Masmaa/ });
    expect(link).toHaveAttribute("href", "https://www.masmaa.org/en/audio/morning-call-to-prayer-in-cairo");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/لا يحدد مؤذنًا فرديًا/)).toBeInTheDocument();
  });

  it("links to the CC0 Khan El Khalili Isha adhan soundscape separately", () => {
    render(<AdhanDownloadCard />);
    const link = screen.getByRole("link", { name: /فتح أرشيف Masmaa — تسجيل خان الخليلي/ });
    expect(link).toHaveAttribute("href", "https://www.masmaa.org/en/archive/6");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/ليس تسجيل مؤذن منفرد/)).toBeInTheDocument();
  });

  it("lists the Giza Quranic street soundscape separately from adhan recordings", () => {
    render(<AdhanDownloadCard />);
    const link = screen.getByRole("link", { name: /الاستماع إلى التلاوة المسائية وضجيج الشارع — الجيزة، Masmaa/ });
    expect(link).toHaveAttribute("href", "https://www.masmaa.org/ar/audio/%D8%A7%D9%84%D8%AA%D9%84%D8%A7%D9%88%D8%A9-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%A6%D9%8A%D8%A9-%D9%88%D8%B6%D8%AC%D9%8A%D8%AC-%D8%A7%D9%84%D8%B4%D8%A7%D8%B1%D8%B9-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/ليس أذانًا ولا تسجيلًا لمؤذن/)).toBeInTheDocument();
    expect(screen.getByText(/ترخيص الصفحة CC0/)).toBeInTheDocument();
  });

  it("links to verified Egyptian muezzin profile pages without presenting them as adhan files", () => {
    render(<AdhanDownloadCard />);
    const abdelMoneim = screen.getByRole("link", { name: "الشيخ عبد المنعم عبد المبدئ — صفحة التعريف" });
    expect(abdelMoneim).toHaveAttribute("href", "https://ar.assabile.com/abdel-moneim-abdel-mobdi");
    expect(abdelMoneim).toHaveAttribute("target", "_blank");
    expect(abdelMoneim).toHaveAttribute("rel", "noopener noreferrer");
    const ahmed = screen.getByRole("link", { name: "الشيخ أحمد الحداد — صفحة التعريف" });
    expect(ahmed).toHaveAttribute("href", "https://ar.assabile.com/ahmed-al-haddad");
    expect(ahmed).toHaveAttribute("target", "_blank");
    expect(ahmed).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/الصفحتان ليستا رابطَي تسجيل أذان بعينه/)).toBeInTheDocument();
  });

  it("links to the official Misr Quran archive as a research reference", () => {
    render(<AdhanDownloadCard />);
    const links = screen.getAllByRole("link", { name: /فتح منصة مصر قرآن كريم الرسمية/ });
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const link of links) {
      expect(link).toHaveAttribute("href", "https://misrquran.gov.eg/");
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByText(/ليس إثباتًا أن كل مادة فيه أذان/)).toBeInTheDocument();
  });

  it("links to individually titled Egyptian adhan recordings on Islamweb without claiming reuse rights", () => {
    render(<AdhanDownloadCard />);
    const links = [
      ["أذان مصر — الشيخ عمران منصور", "https://dl.islamweb.org/audio/info/455084"],
      ["أذان مصر — الشيخ عبد الله الذهبي", "https://dl.islamweb.org/audio/info/452695"],
      ["أذان الفجر — الشيخ إبراهيم جبر أبو رحيق", "https://dl.islamweb.org/audio/info/400474"],
      ["أذان الفجر 2 — الشيخ إبراهيم جبر أبو رحيق (مصر)", "https://dl.islamweb.org/audio/info/452804"],
      ["أذان الجمعة من مسجد الرفاعي — الشيخ محمود الطوخي", "https://audio.islamweb.net/audio/info/285050"],
      ["أذان بصوت أحمد علي — مصر (كما ورد في المصدر)", "https://audio.islamweb.net/audio/info/405192"],
      ["الأذان بصوت الشيخ أحمد الحداد", "https://audio.islamweb.net/audio/info/402521"],
      ["أذان الشيخ مصطفى إسماعيل", "https://dl.islamweb.org/audio/info/176760"],
      ["أذان القاهرة — الشيخ محمود خليل الحصري", "https://dl.islamweb.org/audio/info/122667"],
      ["أذان الشيخ محمد صديق المنشاوي", "https://dl.islamweb.org/audio/info/88639"],
      ["أذان الشيخ محمد صديق المنشاوي في رمضان", "https://dl.islamweb.org/audio/info/450508"],
      ["أذان القاهرة — الشيخ أبو العينين شعيشع", "https://dl.islamweb.org/audio/info/122662"],
      ["أذان الشيخ أحمد نعينع", "https://dl.islamweb.org/audio/info/88640"],
      ["أذان القاهرة — الشيخ أحمد نعينع", "https://dl.islamweb.org/audio/info/122663"],
      ["أذان القاهرة — الشيخ محمد رفعت", "https://dl.islamweb.org/audio/info/122665"],
      ["أذان القاهرة — الشيخ عبد الباسط عبد الصمد", "https://audio.islamweb.net/audio/info/122664"],
      ["أذان الفجر — الشيخ عبد المنعم عبد المبدئ", "https://audio.islamweb.net/audio/info/321007"],
      ["أذان الشيخ عبد الباسط 1", "https://audio.islamweb.net/audio/info/88633"],
      ["أذان الشيخ عبد الباسط 2", "https://audio.islamweb.net/audio/info/88634"],
      ["أذان 4 — الشيخ عبد الباسط عبد الصمد", "https://audio.islamweb.net/audio/info/197594"],
      ["أذان 3 — الشيخ عبد الباسط عبد الصمد", "https://audio.islamweb.net/audio/info/197595"],
      ["أذان الفجر 1 — الشيخ عبد الباسط عبد الصمد", "https://audio.islamweb.net/audio/info/404627"],
      ["أذان الفجر 2 — الشيخ عبد الباسط عبد الصمد", "https://audio.islamweb.net/audio/info/404628"],
    ];
    const linksByHref = new Map(
      [...screen.getAllByRole("link")].map((link) => [link.getAttribute("href"), link]),
    );
    for (const [name, href] of links) {
      const link = linksByHref.get(href);
      expect(link).toBeDefined();
      expect(link).toHaveAccessibleName(name);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByText(/لا يعني وجود خاصية تنزيل في الموقع منح سكينة حق نسخ الملفات/)).toBeInTheDocument();
    expect(screen.getByText(/الاسم وحده لا يحسم الهوية/)).toBeInTheDocument();
  });

  it("links to the secondary Egypt adhan discovery index with rights caveat", () => {
    render(<AdhanDownloadCard />);
    const link = screen.getByRole("link", { name: /استعراض فهرس الأذان المصنّف تحت مصر — Assabile/ });
    expect(link).toHaveAttribute("href", "https://www.assabile.com/adhan-call-prayer/egypt");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/لا يثبت وحده جنسية المؤدي/)).toBeInTheDocument();
  });

  it("keeps the separate international muezzin collection available", () => {
    render(<AdhanDownloadCard />);
    expect(screen.getByRole("link", { name: /مكتبة أذان الحرم المكي بأصوات متعددة/ }))
      .toHaveAttribute("href", "https://islamhouse.com/ar/audios/808260/");
  });

  it("links to historical Egyptian adhan examples documented by the specialist article", () => {
    const { container } = render(<AdhanDownloadCard />);
    const links = [
      ["أذان الشيخ علي محمود — مقام البياتي", "https://www.youtube.com/watch?v=TKe81Nhc82s"],
      ["أذان الشيخ محمد رفعت — مقام السيكاه", "https://www.youtube.com/watch?v=yvSJay9_-PI"],
      ["أذان الشيخ محمد رفعت — مقام الراست", "https://www.youtube.com/watch?v=aRDFhcjF91M"],
      ["أذان الشيخ مصطفى إسماعيل — مقام الحجاز", "https://www.youtube.com/watch?v=1Va62YPxn2Y"],
      ["أذان التليفزيون المصري بصوت الشيخ مصطفى إسماعيل — مقام الراست", "https://www.youtube.com/watch?v=lp3UtZPYXXY"],
      ["أذان الشيخ مصطفى إسماعيل في المسجد الأموي بدمشق — 1959", "https://www.youtube.com/watch?v=abRBwxwAgt0"],
      ["أذان الشيخ مصطفى إسماعيل في إسطنبول — 1969", "https://www.youtube.com/watch?v=XCrO-CBvT4o"],
      ["فيديو للشيخ عبد الباسط عبد الصمد يرفع الأذان", "https://www.youtube.com/watch?v=PQ6Y7UKhzjw"],
      ["أذان الشيخ طه الفشني — مقام الراست", "https://www.youtube.com/watch?v=YH7Lbgjee-Y"],
      ["أذان الشيخ طه الفشني — مقام الحجاز", "https://www.youtube.com/watch?v=Hh7jlJmPYnU"],
      ["أذان الفجر للشيخ طه الفشني — مقام البياتي، مسجد الإمام الحسين", "https://www.youtube.com/watch?v=1_ASGCy6qvw"],
      ["أذان الشيخ سيد النقشبندي", "https://www.youtube.com/watch?v=t1AeV35KGKA"],
      ["أذان الشيخ نصر الدين طوبار — مقام البياتي", "https://www.youtube.com/watch?v=J1DoDstWGb8"],
      ["أذان الفجر بصوت الشيخ نصر الدين طوبار — مقام البياتي", "https://www.youtube.com/watch?v=zzu2MUktkbs"],
      ["أذان الشيخ أبو العينين شعيشع", "https://www.youtube.com/watch?v=uDI5_jJy9hI"],
      ["أذان الشيخ عبد الباسط عبد الصمد — مقام الراست", "https://www.youtube.com/watch?v=jaD4VMWIhBg"],
      ["أذان الشيخ يوسف البهتيمي — مقام الراست", "https://www.youtube.com/watch?v=XzG5-Nx4vaw"],
      ["أذان الشيخ يوسف البهتيمي — مقام الحجاز", "https://www.youtube.com/watch?v=PxCkqSshT3Y"],
      ["أذان الشيخ عبد الفتاح الشعشاعي — مقام الراست", "https://www.youtube.com/watch?v=aFvxUzvrU4E"],
      ["أذان الشيخ إبراهيم الشعشاعي — مقام الحجاز", "https://www.youtube.com/watch?v=iO1HSEA1anY"],
      ["أذان الشيخ محمود محمد رمضان — مقام الكرد", "https://www.youtube.com/watch?v=IUi7AEWYm1c"],
      ["أذان الفجر للشيخ محمد عمران — مقام الهزام", "https://www.youtube.com/watch?v=zAp8JdO_BRY"],
    ];
    const linksByHref = new Map(
      [...container.querySelectorAll<HTMLAnchorElement>("a[href]")].map((link) => [link.getAttribute("href"), link]),
    );
    for (const [name, href] of links) {
      const link = linksByHref.get(href);
      expect(link).toBeDefined();
      expect(link?.textContent).toContain(name);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByRole("link", { name: /قراءة المقال المرجعي وأوصاف التسجيلات/ }))
      .toHaveAttribute("href", "https://aswatonline.com/2020/05/04/%D8%A3%D8%B0%D8%A7%D9%86-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D9%81%D9%86-%D8%AA%D8%A3%D9%84%D9%82-%D8%AB%D9%85-%D8%AE%D8%A8%D8%A7-2/");
    expect(screen.getByText(/تعرض صفحة المنارة الحالية مدخلين فقط لطه الفشني/)).toBeInTheDocument();
    const officialChannelLinks = [
      ["أذان بمقام رصد — القناة الرسمية للشيخ طه الفشني", "https://www.youtube.com/watch?v=jAvKChVqIE4"],
      ["أذان بمقام الحجاز — القناة الرسمية للشيخ طه الفشني", "https://www.youtube.com/watch?v=BfUopU2TjT0"],
    ];
    for (const [name, href] of officialChannelLinks) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByText(/لا نعدّهما تسجيلين تاريخيين مستقلين إضافيين/)).toBeInTheDocument();
    const saadaniAdhan = screen.getByRole("link", {
      name: "مشاهدة أذان الظهر بصوت الشيخ أحمد سليمان السعدني",
    });
    expect(saadaniAdhan).toHaveAttribute("href", "https://www.youtube.com/watch?v=qOcjGF66m90");
    expect(saadaniAdhan).toHaveAttribute("target", "_blank");
    expect(saadaniAdhan).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/القناة ليست موثقة هنا كحساب رسمي للإذاعة/)).toBeInTheDocument();
    const kamelAdhan = screen.getByRole("link", {
      name: "مشاهدة أذان المغرب بصوت الشيخ كامل يوسف البهتيمي",
    });
    expect(kamelAdhan).toHaveAttribute("href", "https://www.youtube.com/watch?v=z84PMugZPRs");
    expect(kamelAdhan).toHaveAttribute("target", "_blank");
    expect(kamelAdhan).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/مصدر الرفع وحقوق إعادة الاستخدام غير محسومين/)).toBeInTheDocument();
    const compositeKamel = screen.getByRole("link", {
      name: "مشاهدة التلاوة والأذان من مسجد عمر مكرم — ١٩٦٢",
    });
    expect(compositeKamel).toHaveAttribute("href", "https://www.youtube.com/watch?v=ulh09gObQxU");
    expect(compositeKamel).toHaveAttribute("target", "_blank");
    expect(compositeKamel).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/هذا عنصر مركّب وليس ملف أذان منفردًا/)).toBeInTheDocument();
    const sama3yArchive = screen.getByRole("link", {
      name: "مراجعة أرشيف الأذان بصوت القراء والمنشدين — منتدى سماعي",
    });
    expect(sama3yArchive).toHaveAttribute("href", "https://www.sama3y.net/forum/archive/index.php/t-64659.html");
    expect(sama3yArchive).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/فهرس بحث تاريخي وليس قائمة تشغيل أو تنزيل/)).toBeInTheDocument();
  });


  it("exposes distinct Quran recitation archives and their source/rights safeguards", () => {
    render(<AdhanDownloadCard />);

    const links = [
      ["استعراض فهرس التلاوات المسجلة والبحث باسم القارئ أو السورة", "https://eslami-platform.vercel.app/recordings"],
      ["فتح منصة مصر قرآن كريم الرسمية", "https://misrquran.gov.eg/"],
      ["تصفح مكتبة MP3Quran", "https://www.mp3quran.net/ar"],
      ["توثيق واجهة المطورين والروايات", "https://www.mp3quran.net/ar/api"],
      ["استعراض أرشيف EveryAyah", "https://everyayah.com/"],
    ];
    for (const [name, href] of links) {
      const matches = screen.getAllByRole("link", { name });
      const link = matches.find((candidate) => candidate.getAttribute("href") === href);
      expect(link).toBeDefined();
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }

    expect(screen.getByText(/٦٥ قارئًا و٣٦٤٠ تلاوة/)).toBeInTheDocument();
    expect(screen.getByText(/أكثر من ٣٠٠٠ تلاوة نادرة وأكثر من ٢٠ مصحفًا كاملًا/)).toBeInTheDocument();
    expect(screen.getByText(/تمييز المرتّل عن المجوّد وعن المصحف المعلّم/)).toBeInTheDocument();
    expect(screen.getByText(/إتاحة التنزيل دون اتصال فقط بعد ثبوت الإذن المناسب لكل ملف/)).toBeInTheDocument();
  });


  it("links Quran Foundation audio terms and documents private offline-listening limits", () => {
    render(<AdhanDownloadCard />);
    const quranAudio = screen.getByRole("link", { name: "استعراض QuranicAudio" });
    expect(quranAudio).toHaveAttribute("href", "https://quranicaudio.com/");
    expect(quranAudio).toHaveAttribute("target", "_blank");
    expect(quranAudio).toHaveAttribute("rel", "noopener noreferrer");

    const terms = screen.getByRole("link", { name: "شروط الصوت والتنزيل دون اتصال — Quran Foundation" });
    expect(terms).toHaveAttribute("href", "https://api-docs.quran.com/docs/tutorials/faq/");
    expect(terms).toHaveAttribute("target", "_blank");
    expect(terms).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/عدم إعادة استضافة الملفات/)).toBeInTheDocument();
    expect(screen.getByText(/التخزين الخاص داخل جهاز المستخدم/)).toBeInTheDocument();
  });


  it("links Content Sync and audio API documentation for verse-timed recitations", () => {
    render(<AdhanDownloadCard />);
    const sync = screen.getByRole("link", { name: "دليل Content Sync الرسمي" });
    expect(sync).toHaveAttribute("href", "https://api-docs.quran.com/docs/tutorials/content-sync/getting-started/");
    expect(sync).toHaveAttribute("target", "_blank");
    expect(sync).toHaveAttribute("rel", "noopener noreferrer");

    const audioApi = screen.getByRole("link", { name: "مرجع Audio API وتوقيتات التلاوة" });
    expect(audioApi).toHaveAttribute("href", "https://api-docs.quran.com/docs/sdk/javascript/audio/");
    expect(audioApi).toHaveAttribute("target", "_blank");
    expect(audioApi).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/توقيتات الآيات والكلمات حيث تتوفر/)).toBeInTheDocument();
    expect(screen.getByText(/هذا رابط توثيق هندسي وليس ميزة مزامنة منفّذة بعد/)).toBeInTheDocument();
  });


  it("documents separate chapter-recitation and ayah-recitation catalogs", () => {
    render(<AdhanDownloadCard />);
    const audioDocs = screen.getByRole("link", { name: "تفاصيل الفصل بين معرّفات المصحف والآية" });
    expect(audioDocs).toHaveAttribute("href", "https://api-docs.quran.com/docs/sdk/javascript/audio/");
    expect(audioDocs).toHaveAttribute("target", "_blank");
    expect(audioDocs).toHaveAttribute("rel", "noopener noreferrer");

    const chapterDocs = screen.getByRole("link", { name: "مخطط ملف السورة والتوقيتات" });
    expect(chapterDocs).toHaveAttribute("href", "https://api-docs.quran.com/docs/content_apis_versioned/4.0.0/chapter-reciter-audio-file/");
    expect(chapterDocs).toHaveAttribute("target", "_blank");
    expect(chapterDocs).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/معرّف القارئ في فهرس chapter_recitations ليس هو بالضرورة معرّفه في فهرس recitations/)).toBeInTheDocument();
    expect(screen.getByText(/تُعرض توقيتات المقاطع بالمللي ثانية/)).toBeInTheDocument();
  });

  it("keeps every archive link HTTPS, isolated from the opener, and external-only", () => {
    const { container } = render(<AdhanDownloadCard />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>("a")];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const url = new URL(link.href);
      expect(url.protocol).toBe("https:");
      expect(link.target).toBe("_blank");
      expect(link.rel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
      expect(url.pathname).not.toMatch(/\.(?:mp3|m4a|ogg|wav|aac)$/i);
    }
  });

});
