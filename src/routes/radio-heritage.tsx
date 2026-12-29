import { createFileRoute } from "@tanstack/react-router";
import { Archive, BookOpen, Headphones, Mic2, Radio, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

const ARCHIVE_URL = "https://misrquran.gov.eg/";
const OFFICIAL_ANDROID_APP_URL = "https://play.google.com/store/apps/details?id=com.mcit.holyquranradio";
const NATIONAL_MEDIA_AUTHORITY_URL = "https://www.maspero.eg/";
const MCIT_ANNOUNCEMENT_URL = "https://mcit.gov.eg/Ar/Media_Center/Press_Room/Press_Releases/99059";

const collections = [
  {
    title: "تراث فضيلة الإمام الأكبر الشيخ جاد الحق علي جاد الحق رحمه الله",
    description: "مواد محددة من أرشيف إذاعة القرآن الكريم مرتبطة بشيخ الأزهر الأسبق، تشمل حديثًا عن استقبال شهر رمضان وصفحة من كتابه «النبي صلى الله عليه وسلم في القرآن». أُدرجت روابط المصدر الرسمي دون ادعاء حصر كامل تراثه أو امتلاك حق إعادة استضافة التسجيلات.",
    icon: Archive,
    links: [
      { label: "الشيخ جاد الحق يحدثنا عن استقبال شهر رمضان", url: "https://misrquran.gov.eg/episodedetails/8a812fac-6cd0-412c-a4c7-8fe1407efed7" },
      { label: "صفحة من كتاب النبي صلى الله عليه وسلم في القرآن — الإسلام ومواجهة مشكلات الشباب", url: "https://misrquran.gov.eg/episodedetails/f7eef5f1-4e13-4ce6-b0bf-e9de5bc10224" },
      { label: "من تسجيلاتنا الخارجية — أرشيف لقاءات كبار العلماء", url: "https://misrquran.gov.eg/programmes/details/ad0f1bf2-2e26-4b98-925d-67cf0a6705da" },
      { label: "روائع البرامج — استكشاف المواد التراثية", url: "https://misrquran.gov.eg/programmes/details/6d7063c2-4670-42c1-8e88-860cbbebe3f5" },
    ],
  },
  {
    title: "تراث فضيلة الشيخ عطية صقر رحمه الله",
    description: "مواد موثقة من أرشيف إذاعة القرآن الكريم تتضمن أحاديثه الدينية وموضوعات الحج والصيام، ولقاءاته في القواعد الفقهية. أُدرجت الروابط إلى صفحات المصدر الرسمي؛ ولا يعني ذلك أن جميع تسجيلاته التاريخية قد حُصرت أو أن الملفات مرخصة لإعادة الاستضافة.",
    icon: Archive,
    links: [
      { label: "من تراث الشيخ عطية صقر — أحاديث دينية والحج", url: "https://misrquran.gov.eg/episodedetails/34f1245d-e23f-4c1c-a011-91ace71dc7ff" },
      { label: "الشيخ عطية صقر يحدثنا عن حكمة الصيام", url: "https://misrquran.gov.eg/episodedetails/a5f07fb2-9e84-4f13-aed2-dfe773fc232f" },
      { label: "قاعدة: استعمال الناس حجة يجب العمل بها", url: "https://misrquran.gov.eg/episodedetails/ee56254e-7a27-4050-966e-c0b865e12bb4" },
      { label: "قاعدة: يُتحمل الضرر الخاص لدفع الضرر العام", url: "https://misrquran.gov.eg/episodedetails/26178c4c-762e-4961-ba95-ace5d321b614" },
      { label: "برنامج من تسجيلاتنا الخارجية — لقاءات كبار العلماء", url: "https://misrquran.gov.eg/programmes/details/ad0f1bf2-2e26-4b98-925d-67cf0a6705da" },
      { label: "تلاوة للشحات محمد أنور مع تعليق الشيخ عطية صقر (مادة مرتبطة)", url: "https://misrquran.gov.eg/episodedetails/ca26f03c-3ba6-4545-b874-2f728c1a0999" },
    ],
  },
  {
    title: "التلاوات النادرة والتسجيلات الخارجية",
    description: "تعرّف على التسجيلات التراثية والقراءات المسجلة من المساجد والمحافظات. وجود صفحة البرنامج لا يثبت اكتمال كل تسجيل أو جودة ملفه.",
    icon: Headphones,
    links: [
      { label: "سهرة مع القرآن", url: "https://misrquran.gov.eg/programmes/details/3676750a-e93c-4a00-b966-46225b81aef4" },
      { label: "من تسجيلاتنا الخارجية", url: "https://misrquran.gov.eg/programmes/details/ad0f1bf2-2e26-4b98-925d-67cf0a6705da" },
    ],
  },
  {
    title: "المصاحف الكاملة والروايات",
    description: "أعلنت وزارة الاتصالات عن إتاحة مصاحف كاملة بمختلف الروايات ضمن مشروع رقمنة التراث. هذه أرقام معلنة عن المنصة، وليست تحققًا مستقلًا من اكتمال كل مصحف أو جودة ملفاته أو حقوق إعادة استخدامها.",
    icon: BookOpen,
    links: [
      { label: "موقع إذاعة القرآن الكريم", url: ARCHIVE_URL },
      { label: "بيان وزارة الاتصالات عن المنصة", url: "https://mcit.gov.eg/en/Media_Center/Press_Room/Press_Releases/99059" },
    ],
  },
  {
    title: "خواطر الشيخ محمد متولي الشعراوي",
    description: "صفحة البرنامج وحلقات تفسيرية منشورة في أرشيف الإذاعة. لا نفترض اكتمال سلسلة التفسير أو تغطيتها لجميع السور قبل فحص الحلقات.",
    icon: ScrollText,
    links: [
      { label: "برنامج خواطر الشيخ الشعراوي", url: "https://misrquran.gov.eg/programmes/details/b0bcd502-20c1-4b53-a342-3d3f2f99b3c8" },
      { label: "مثال: تفسير سورة الإخلاص", url: "https://misrquran.gov.eg/episodedetails/81f7042f-9e6c-4e37-b388-478e71f780f0" },
      { label: "مثال: تفسير سورة الماعون", url: "https://misrquran.gov.eg/episodedetails/959175ef-4158-4dc7-ae9a-ccac7467fb67" },
    ],
  },
  {
    title: "البرامج العلمية والفتاوى",
    description: "مواد إذاعية للبحث والاستماع. لا تُعرض الفتوى أو الرواية الحديثية باعتبارها حكمًا محققًا دون مراجعة المفتي والسياق والمصدر العلمي المستقل.",
    icon: Archive,
    links: [
      { label: "علوم القرآن", url: "https://misrquran.gov.eg/programmes/details/fd47f24a-f8d2-4d44-810a-01fa8e2f7f5c" },
      { label: "علوم السنة", url: "https://misrquran.gov.eg/programmes/details/c8ab5eeb-23bf-41e8-8c57-2d4b997c61ed" },
      { label: "فتاوى على الهواء — مثال حلقة", url: "https://misrquran.gov.eg/episodedetails/14b019d5-e286-4413-a751-f416a29c4814" },
    ],
  },
  {
    title: "الابتهالات والتواشيح",
    description: "استكشف المواد التراثية مع التحقق من اسم المؤدي وطبيعة المادة وتاريخها وجودة التسجيل وحقوق إتاحته.",
    icon: Mic2,
    links: [
      { label: "روائع الابتهالات", url: "https://misrquran.gov.eg/programmes/details/9381eec0-108d-4aff-8788-86319db40f53" },
      { label: "مثال: مادة للشيخ نصر الدين طوبار", url: "https://misrquran.gov.eg/episodedetails/4a947aed-8457-4560-a331-a1cc31ed34a5" },
    ],
  },
  {
    title: "التجويد والتعليم القرآني",
    description: "مواد تعليمية تساعد على دراسة التجويد وعلوم التلاوة. لا تُعامل الحلقة بوصفها بديلًا عن التلقي على شيخ متقن.",
    icon: BookOpen,
    links: [
      { label: "اقرؤوا القرآن — تعليم التجويد", url: "https://misrquran.gov.eg/programmes/details/f2551a8b-6f30-40b5-9e7d-efd1d68948e8" },
      { label: "تقدمة التلاوة — تفسير", url: "https://misrquran.gov.eg/programmes/details/007413c7-2b27-424b-baa0-a25e9a715b92" },
    ],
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
        description="بوابة إرشادية تربطك بصفحات البرامج والحلقات الرسمية، وتحفظ نسبة المواد إلى مصدرها."
      />

      <section className="rounded-3xl border border-gold/30 bg-card p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-primary p-3 text-gold">
            <Archive className="size-7" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl text-foreground">الأرشيف الرسمي لإذاعة القرآن الكريم من القاهرة</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              نوجّهك إلى المصدر الرسمي لاستكشاف التسجيلات والمواد المتاحة. وجود المادة على الموقع لا يعني تلقائيًا اكتمالها أو السماح بتنزيلها أو إعادة نشرها داخل سكينة.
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

      <section className="space-y-3" aria-labelledby="official-radio-sources-title">
        <div>
          <h2 id="official-radio-sources-title" className="font-display text-xl text-foreground">القنوات الرسمية للإذاعة</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            روابط منفصلة للموقع والتطبيق والجهات الرسمية المشاركة في المشروع؛ لا نستخدم تطبيقات تحمل اسم الإذاعة ما لم يطابق ناشرها ومعرّف حزمتها المصدر الرسمي.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold text-foreground"><Radio className="size-5 text-primary" aria-hidden />الموقع الرسمي للأرشيف</div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">استكشاف البث والبرامج والتسجيلات من منصة إذاعة القرآن الكريم من القاهرة.</p>
            <a href={ARCHIVE_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-4">فتح الموقع الرسمي ↗</a>
          </article>
          <article className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold text-foreground"><Headphones className="size-5 text-primary" aria-hidden />تطبيق Android الرسمي</div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">صفحة Google Play للناشر MCIT Egypt، ومعرّف الحزمة <span dir="ltr" className="font-mono text-xs">com.mcit.holyquranradio</span>.</p>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">يعلن وصف المتجر البث المباشر والتشغيل في الخلفية والتنبيهات الاختيارية ومكتبة صوتية. هذه خصائص معلنة من الناشر وليست نتائج اختبار مستقل داخل سكينة.</p>
            <a href={OFFICIAL_ANDROID_APP_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-4">فتح صفحة التطبيق الرسمية ↗</a>
          </article>
          <article className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold text-foreground"><Archive className="size-5 text-primary" aria-hidden />الهيئة الوطنية للإعلام</div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">الجهة الإعلامية الشريكة في تطوير منصة رقمنة تراث الإذاعة.</p>
            <a href={NATIONAL_MEDIA_AUTHORITY_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-4">فتح موقع ماسبيرو ↗</a>
          </article>
          <article className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold text-foreground"><BookOpen className="size-5 text-primary" aria-hidden />وزارة الاتصالات</div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">بيان 19 مارس 2026 عن تطوير المنصة والتطبيق وأرقام الأرشيف المعلنة.</p>
            <a href={MCIT_ANNOUNCEMENT_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-4">قراءة البيان الرسمي ↗</a>
          </article>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="heritage-collections-title">
        <div>
          <h2 id="heritage-collections-title" className="font-display text-xl text-foreground">أبواب التراث الموثقة</h2>
          <p className="mt-1 text-sm text-muted-foreground">روابط مباشرة إلى صفحات برامج وحلقات محددة. الروابط لا تعني أن كل سلسلة مكتملة أو أن الملفات قابلة للتنزيل.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {collections.map(({ title, description, icon: Icon, links }) => (
            <article key={title} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="font-semibold text-foreground">{title}</h3>
              </div>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
              <ul className="mt-3 space-y-2">
                {links.map((link) => (
                  <li key={link.url}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {link.label}
                      <span className="ms-1" aria-hidden>↗</span>
                    </a>
                  </li>
                ))}
              </ul>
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
          <li>نميّز بين صفحة برنامج، وحلقة منفردة، ومصحف كامل، وملف صوتي اختُبرت إتاحته وجودته.</li>
        </ul>
      </aside>
    </div>
  );
}
