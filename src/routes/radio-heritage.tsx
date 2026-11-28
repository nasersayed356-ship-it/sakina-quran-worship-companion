import { createFileRoute } from "@tanstack/react-router";
import { Archive, BookOpen, Headphones, Mic2, Radio, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

const ARCHIVE_URL = "https://misrquran.gov.eg/home";

const collections = [
  {
    title: "التلاوات النادرة",
    description: "استكشف تراث التلاوة وأصوات القراء من أرشيف الإذاعة الرسمي.",
    icon: Headphones,
  },
  {
    title: "المصاحف الكاملة والروايات",
    description: "تعرّف على المصاحف المتاحة في الأرشيف، مع ضرورة مراجعة الرواية ونسبة التسجيل قبل اعتماده.",
    icon: BookOpen,
  },
  {
    title: "خواطر الشيخ الشعراوي",
    description: "مدخل إلى الحلقات والمواد التفسيرية المحفوظة في الأرشيف.",
    icon: ScrollText,
  },
  {
    title: "البرامج الدينية والفتاوى",
    description: "مواد إذاعية للاستماع والبحث؛ ولا تُعامل الفتوى المنقولة باعتبارها حكمًا محققًا دون مراجعة مصدرها وسياقها.",
    icon: Archive,
  },
  {
    title: "الابتهالات",
    description: "استكشف التسجيلات التراثية، مع التحقق من اسم المؤدي ونقاء التسجيل وحقوق إتاحته.",
    icon: Mic2,
  },
];

export const Route = createFileRoute("/radio-heritage")({
  head: () => ({
    meta: [
      { title: "تراث إذاعة القرآن الكريم | سكينة" },
      { name: "description", content: "بوابة سكينة للاستكشاف المنظم لأرشيف إذاعة القرآن الكريم من القاهرة عبر المصدر الرسمي." },
      { property: "og:title", content: "تراث إذاعة القرآن الكريم | سكينة" },
      { property: "og:description", content: "استكشف التلاوات والبرامج والمواد التراثية من المصدر الرسمي." },
    ],
  }),
  component: RadioHeritagePage,
});

function RadioHeritagePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="تراث إذاعة القرآن الكريم"
        icon={Radio}
        status="partial"
        description="بوابة إرشادية تربطك بالأرشيف الرسمي وتحفظ نسبة المواد إلى مصدرها."
      />

      <section className="rounded-3xl border border-gold/30 bg-card p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-primary p-3 text-gold">
            <Archive className="size-7" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl text-foreground">الأرشيف الرسمي لإذاعة القرآن الكريم من القاهرة</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              نوجّهك إلى المصدر الرسمي لاستكشاف التسجيلات والمواد المتاحة. وجود المادة على الموقع لا يعني تلقائيًا السماح بتنزيلها أو إعادة نشرها داخل سكينة.
            </p>
            <a
              href={ARCHIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              زيارة الأرشيف الرسمي
              <span aria-hidden>↗</span>
            </a>
            <p className="mt-2 break-all text-xs text-muted-foreground" dir="ltr">{ARCHIVE_URL}</p>
          </div>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="heritage-collections-title">
        <div>
          <h2 id="heritage-collections-title" className="font-display text-xl text-foreground">أبواب التراث</h2>
          <p className="mt-1 text-sm text-muted-foreground">هذه تصنيفات إرشادية داخل سكينة، وليست ادعاءً بوجود رابط مباشر مستقل لكل مجموعة.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {collections.map(({ title, description, icon: Icon }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="font-semibold text-foreground">{title}</h3>
              </div>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
              <a
                href={ARCHIVE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                ابحث في الأرشيف الرسمي
                <span className="ms-1" aria-hidden>↗</span>
              </a>
            </article>
          ))}
        </div>
      </section>

      <aside className="rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-7 text-muted-foreground">
        <h2 className="font-semibold text-foreground">ضوابط سكينة للمحتوى التراثي</h2>
        <ul className="mt-2 list-disc space-y-1 pe-5">
          <li>لا نعيد كتابة آية أو تشكيلها؛ نص القرآن في سكينة يبقى من مصدره القرآني المعتمد.</li>
          <li>لا ننسب تسجيلًا لقارئ أو عالم إلا بعد التحقق من بياناته.</li>
          <li>لا ننسخ أو نستضيف صوتًا أو مادةً من الأرشيف قبل التحقق من شروط الاستخدام والحقوق.</li>
          <li>تُراجع الفتاوى والأحاديث والنقول العلمية من مصادرها الأصلية قبل عرضها كمحتوى شرعي معتمد.</li>
        </ul>
      </aside>
    </div>
  );
}
