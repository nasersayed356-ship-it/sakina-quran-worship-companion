import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ExternalLink, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ISLAMIC_BOOKS, BOOK_CATEGORIES } from "@/data/islamic-books";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "المكتبة الإسلامية | سكينة" },
      { name: "description", content: "فهرس الكتب الإسلامية في مكتبة سكينة ومصادر قراءتها." },
    ],
  }),
  component: IslamicLibraryPage,
});

function IslamicLibraryPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("الكل");
  const books = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ar");
    return ISLAMIC_BOOKS.filter((book) => {
      const matchesCategory = category === "الكل" || book.category === category;
      const haystack = `${book.title} ${book.author} ${book.category}`.toLocaleLowerCase("ar");
      return matchesCategory && (!normalized || haystack.includes(normalized));
    });
  }, [query, category]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="المكتبة الإسلامية"
        icon={BookOpen}
        status="partial"
        description="مرجع سكينة للكتب الإسلامية: فهرس مصنف، بحث وتصنيف، وروابط القراءة من المصادر التي أمكن التحقق منها. لا تُعرض نسخة للتحميل داخل التطبيق قبل التحقق من حقوق إتاحتها."
      />
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label="البحث والتصنيف">
        <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">ابحث في الكتب</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث باسم الكتاب أو المؤلف أو العلم…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {["الكل", ...BOOK_CATEGORIES].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${category === item ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {books.length.toLocaleString("ar")} كتابًا في الفهرس من أصل {ISLAMIC_BOOKS.length.toLocaleString("ar")}.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {books.map((book) => (
          <article key={book.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-primary/10 p-2 text-primary"><BookOpen className="size-5" aria-hidden /></div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-semibold">{book.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{book.author}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="rounded-full bg-muted px-2.5 py-1">{book.category}</span>
              <span className="rounded-full bg-muted px-2.5 py-1">{book.volumes.toLocaleString("ar")} {book.volumes === 1 ? "مجلد" : "مجلدات (حسب القائمة الأصلية)"}</span>
            </div>
            {book.sourceUrl ? (
              <div className="space-y-2">
                <a href={book.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-4">
                  القراءة في {book.sourceName ?? "المصدر"} <ExternalLink className="size-4" aria-hidden />
                </a>
                {book.sourceNote && <p className="text-xs leading-6 text-muted-foreground">{book.sourceNote}</p>}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">قيد استكمال التحقق من النسخة الرقمية وحقوق إتاحتها.</p>
            )}
          </article>
        ))}
      </div>
      {books.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">لا توجد كتب مطابقة للبحث.</p>}
      <p className="text-xs leading-6 text-muted-foreground">
        تنبيه: وجود رابط لمصدر خارجي لا يعني أن سكينة تملك حقوق إعادة نشر الملف أو تخزينه. ستظل القراءة والتنزيل دون إنترنت معطلين لأي نسخة حتى تتضح شروط الترخيص.
      </p>
    </div>
  );
}
