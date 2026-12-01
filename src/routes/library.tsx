import { createFileRoute } from "@tanstack/react-router";
import { BookMarked, BookOpen, ExternalLink, LibraryBig, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

type ScholarCollection = {
  name: string;
  description: string;
  catalogueUrl: string;
  catalogueLabel: string;
  sourceType: "official" | "bibliographic";
  books: string[];
  note?: string;
};

const collections: ScholarCollection[] = [
  {
    name: "الشيخ محمد حسان",
    description: "فهرس أولي لمؤلفات ودروس الشيخ، ويحتاج استكمال الحصر من بيانات الطبعات والناشر أو الجهة المعتمدة.",
    catalogueUrl: "https://app.turath.io/author/1027",
    catalogueLabel: "فهرس ببليوغرافي للمؤلفات",
    sourceType: "bibliographic",
    books: [
      "حقيقة التوحيد",
      "خواطر على طريق الدعوة",
      "قواعد المجتمع المسلم",
      "الإيمان بالقضاء والقدر",
      "الثبات حتى الممات",
      "أئمة الهدى ومصابيح الدجى",
      "جبريل يسأل والنبي يجيب",
      "مسائل مهمة بين المنهجية والحركية",
      "دروس من سورة النور",
      "صفات المنافقين",
      "دروس في التربية",
      "قبس من السنة",
      "حقوق يجب أن تعرف",
      "السيرة بين الحاضر والماضي",
      "أحداث النهاية ونهاية العالم",
      "الفتنة بين الصحابة",
    ],
    note: "العناوين فهرسة تعريفية أولية من مصادر ببليوغرافية؛ لا تعني توفر نسخ رقمية مرخصة.",
  },
  {
    name: "الشيخ محمد بن صالح العثيمين رحمه الله",
    description: "المنصة الرسمية تعرض مؤلفات الشيخ وتصنيفاتها، وتشمل العقيدة والتفسير والحديث والفقه وأصوله والفتاوى والآداب والدعوة.",
    catalogueUrl: "https://www.ibnuthaymeen.com/books",
    catalogueLabel: "كتب الشيخ والقراءة والتحميل من المصدر",
    sourceType: "official",
    books: [
      "الشرح الممتع على زاد المستقنع",
      "مجموع فتاوى ورسائل فضيلة الشيخ",
      "شرح رياض الصالحين",
      "شرح العقيدة الواسطية",
      "القواعد المثلى في صفات الله وأسمائه الحسنى",
      "أصول في التفسير",
      "أصول في علم الأصول",
      "كتاب العلم",
      "الضياء اللامع من الخطب الجوامع",
      "مناسك الحج والعمرة",
      "لقاءات الباب المفتوح",
      "فتاوى نور على الدرب",
    ],
    note: "الموقع الرسمي يذكر أكثر من 185 كتابًا. اعتمدت رابط المصدر الرسمي، مع مراعاة تنبيهه بشأن حقوق النصوص والمواد.",
  },
  {
    name: "الإمام عبد العزيز بن باز رحمه الله",
    description: "مكتبة تراث الشيخ بإشراف مؤسسة عبدالعزيز بن باز الخيرية، وتضم الكتب والرسائل والشروح والفتاوى.",
    catalogueUrl: "https://binbaz.org.sa/books",
    catalogueLabel: "مكتبة الكتب الرسمية",
    sourceType: "official",
    books: [
      "مجموع فتاوى ومقالات متنوعة",
      "الدروس المهمة لعامة الأمة",
      "التحقيق والإيضاح لكثير من مسائل الحج والعمرة والزيارة",
      "الدعوة إلى الله وأخلاق الدعاة",
      "كيفية صلاة النبي صلى الله عليه وسلم",
      "صفة الوضوء والصلاة",
      "تحفة الأخيار ببيان جملة نافعة مما ورد في الكتاب والسنة من الأدعية والأذكار",
      "من أعمال رمضان",
      "أحكام الجنائز",
      "أحكام الجمعة والجماعة",
      "أحكام السحر والسحرة",
      "فضائل القرآن الكريم وآداب تلاوته",
    ],
    note: "الموقع الرسمي يعرض فهرسًا متعدد الصفحات، كما توثق المؤسسة مشاريع طباعة ومراجعة علمية لعدد كبير من المؤلفات والشروح.",
  },
  {
    name: "الشيخ أبو إسحاق الحويني رحمه الله",
    description: "إضافة بوابة المؤسسة التي تجمع تراث الشيخ العلمي، مع إبقاء حصر العناوين التفصيلية قيد التحقق حتى صدور الفهرس المعتمد.",
    catalogueUrl: "https://www.alhuwayni.com/",
    catalogueLabel: "مؤسسة الشيخ أبي إسحاق الحويني",
    sourceType: "official",
    books: [],
    note: "الموقع الرسمي يعلن أن قسم الكتب والمؤلفات قيد الإعداد ويذكر أن التراث يتجاوز 100 مجلد؛ لم أضع عناوين غير موثقة على أنها قائمة كاملة.",
  },
  {
    name: "الشيخ وحيد عبد السلام بالي",
    description: "فهرس مؤلفات الشيخ ومكتبته الرسمية، مع روابط للاستكشاف والتحقق من الطبعات المتاحة.",
    catalogueUrl: "https://wahedbaly.com/books",
    catalogueLabel: "المكتبة الرسمية وتصفح الكتب",
    sourceType: "official",
    books: [
      "وقاية الإنسان من الجن والشيطان",
      "الصارم البتار في التصدي للسحرة الأشرار",
      "بداية المتفقه",
      "البداية في علم المواريث",
      "الخلاصة البهية في ترتيب أحداث السيرة النبوية",
      "الأمور الميسرة لقيام الليل",
      "الطريق إلى الولد الصالح",
      "وصف الجنة والنار من صحيح الأخبار",
      "حفظ اللسان",
      "تحصين البيت من الشيطان",
      "التوبة النصوح",
      "محاسبة النفس",
      "علماء وأمراء",
      "الركائز الأساسية لطالب العلم",
      "الكلمات النافعة في الأخطاء الشائعة",
      "الإكليل في شرح منار السبيل",
    ],
    note: "هذه عناوين تمهيدية جُمعت من فهارس متعددة؛ يُراجع الموقع الرسمي لتحديث القائمة وتحديد الطبعة ووسيلة الإتاحة.",
  },
  {
    name: "الشيخ محمد حسين يعقوب",
    description: "مكتبة مؤلفات الشيخ كما يعرضها موقع الربانية، مع ربط المستخدم بالمصدر الأصلي والتحقق المستقل من بيانات كل طبعة ووسيلة إتاحتها.",
    catalogueUrl: "https://yaqob.com/",
    catalogueLabel: "موقع الربانية – مكتبة الكتب",
    sourceType: "official",
    books: [
      "كيف أتوب",
      "الأخوة أيها الإخوة",
      "قلب جديد",
      "أبواب السماء",
      "منطلقات طالب العلم",
      "الأنس بذكر الله",
      "مشاريع العشر",
      "أبشر يا حبيب.. الله هو الطبيب",
      "الجدية في الالتزام",
      "أصول الوصول إلى الله تعالى",
      "أسرار المحبين في رمضان",
      "إلى الهدى ائتنا",
      "صفات الأخت الملتزمة",
      "القبر رؤية من الداخل",
      "الخطب (جزآن)",
      "أمراض الأمة",
      "قصة الالتزام والتخلص من رواسب الجاهلية",
      "حرب التدخين",
      "يا تارك الصلاة",
    ],
    note: "الموقع الرسمي يعرض عناوين مكتبة الشيخ، وبعضها يتغير بين صفحات الاستعراض. أضيفت عناوين أخرى من فهارس ببليوغرافية مستقلة للاستكمال لا بوصفها تأكيدًا رسميًا نهائيًا؛ يلزم مطابقة بيانات الناشر والطبعة قبل اعتماد كل عنوان. وجود الكتاب في الفهرس لا يثبت توفر تنزيل رقمي أو الإذن بإعادة رفعه.",
  },
  {
    name: "الشيخ مصطفى العدوي",
    description: "مكتبة مستقلة لمؤلفات الشيخ في التفسير والحديث والعقيدة والفقه والفتاوى والخطب، بالاعتماد على صفحة الكتب في موقعه الرسمي. أُدرجت العناوين التي ظهرت في فهارس الموقع وصفحاته المتخصصة، مع إبقاء تفاصيل الطبعات والإتاحة لكل كتاب مرتبطة بصفحته الأصلية.",
    catalogueUrl: "https://mostafaaladwy.com/%D8%A7%D9%84%D9%83%D8%AA%D8%A8/",
    catalogueLabel: "مكتبة الكتب – الموقع الرسمي",
    sourceType: "official",
    books: [
      "التسهيل لتأويل التنزيل – التفسير في سؤال وجواب",
      "تفسير الربانيين لعموم المسلمين",
      "النور الساري في شرح صحيح البخاري",
      "الصحيح المسند من أحاديث الفتن والملاحم وأشراط الساعة",
      "الصحيح المسند من أحكام النكاح",
      "الصحيح المسند من الأحاديث القدسية",
      "فصول في الصحيح من أبواب الإيمان والتوحيد والمعتقد",
      "ذلكم الله ربكم فاعبدوه",
      "الملائكة المقربون",
      "خطب العام – الأجزاء الأول والثاني والثالث",
      "فتاوى مهمة لنساء الأمة",
      "الناسخ والمنسوخ في القرآن الكريم",
    ],
    note: "هذه عناوين ظهرت في مكتبة الموقع الرسمي وصفحات التصنيفات المتخصصة. يُفتح رابط المصدر للتحقق من تفاصيل كل عنوان ونسخته وخيار القراءة أو التحميل؛ ظهور زر التحميل لا يُعمّم على بقية الكتب، ولا يعني السماح لسكينة بإعادة استضافة الملفات. لم أضمّن عناوين إضافية من متاجر أو فهارس غير رسمية ضمن القائمة المعتمدة.",
  },
  {
    name: "الشيخ محمود المصري (أبو عمار)",
    description: "فهرس أولي لمؤلفات الشيخ في السيرة والقصص والرقائق والآداب، مع رابط لصفحة المؤلف التي تعرض المواد المتاحة.",
    catalogueUrl: "https://islamhouse.com/ar/author/8446/",
    catalogueLabel: "كتب المؤلف والملفات المتاحة للتنزيل",
    sourceType: "bibliographic",
    books: [
      "سيرة الرسول",
      "الطريق إلى جنة الفردوس",
      "صور من حياة الأنبياء والصحابة والتابعين",
      "أصحاب الرسول",
      "صحابيات حول الرسول",
      "قصص القرآن",
      "رحلة إلى الدار الآخرة",
      "إرشاد السالكين إلى أخطاء المصلين",
      "صدقوا ما عاهدوا",
      "وأنذرهم يوم الحسرة",
      "إنها الجنة يا أختاه",
      "حجاب المرأة المسلمة",
      "أنا وكافل اليتيم في الجنة",
      "مخالفات يقع فيها الرجال",
      "اختبر معلوماتك الإسلامية في الفقه",
      "مختصر حادي الأرواح إلى بلاد الأفراح",
    ],
    note: "العناوين فهرسة أولية وليست إثباتًا لإتاحة جميع الكتب إلكترونيًا أو لحقوق إعادة نشرها.",
  },
];

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "المكتبة الإسلامية | سكينة" },
      { name: "description", content: "فهرس علمي منظم لمؤلفات العلماء ومصادرها الرسمية وطرق إتاحتها الموثوقة." },
    ],
  }),
  component: IslamicLibraryPage,
});

function IslamicLibraryPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="المكتبة الإسلامية"
        icon={LibraryBig}
        status="partial"
        description="فهرسة مؤلفات العلماء، وربط كل مجموعة بمصدرها، مع التحقق من بيانات الطبعات وحقوق القراءة والتنزيل."
      />

      <section className="rounded-3xl border border-gold/30 bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-primary p-3 text-gold">
            <ShieldCheck className="size-6" aria-hidden />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">منهج توثيق الكتب وإتاحتها</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              الأولوية في سكينة للكتب التي يتيح مصدرها الرسمي تنزيلها قانونيًا؛ نربط المستخدم بصفحة الكتاب الأصلية ليحمّله منها، ثم نعمل على دعم حفظ النسخ المصرح بها داخل سكينة للقراءة دون إنترنت. لا ننسخ ملفات PDF أو نعيد رفعها إلى خوادمنا إلا بإذن أو ترخيص واضح لكل عنوان. إذا لم يتوفر تنزيل، يبقى خيار القراءة عبر المصدر الرسمي أو فتح صفحته. نوثق المؤلف والناشر والطبعة والرابط وحالة الإتاحة، ونُبقي العناوين غير المكتملة أو المختلف في نسبتها قيد المراجعة.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {collections.map((collection) => (
          <article key={collection.name} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <BookMarked className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg text-foreground">{collection.name}</h2>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{collection.description}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <a
                href={collection.catalogueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {collection.catalogueLabel}
                <ExternalLink className="size-4" aria-hidden />
              </a>
              <span className="text-xs text-muted-foreground">{collection.sourceType === "official" ? "مصدر رسمي" : "فهرس ببليوغرافي"}</span>
            </div>
            {collection.books.length > 0 ? (
              <details className="mt-4 rounded-xl border border-border/70 p-3">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
                  <BookOpen className="size-4" aria-hidden />
                  عناوين مفهرسة مبدئيًا ({collection.books.length})
                </summary>
                <ol className="mt-3 list-decimal space-y-1.5 pe-5 text-sm leading-6 text-muted-foreground">
                  {collection.books.map((book) => <li key={book}>{book}</li>)}
                </ol>
              </details>
            ) : (
              <p className="mt-4 rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
                لم تُنشر بعد قائمة عناوين تفصيلية معتمدة في المصدر الرسمي؛ ننتظر الفهرس الموثق بدل اختلاق أسماء.
              </p>
            )}
            {collection.note && <p className="mt-3 text-xs leading-6 text-muted-foreground">{collection.note}</p>}
          </article>
        ))}
      </div>

      <aside className="rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-7 text-muted-foreground">
        <h2 className="font-semibold text-foreground">ما لم يكتمل بعد</h2>
        <ul className="mt-2 list-disc space-y-1 pe-5">
          <li>استكمال الحصر الشامل لكل عنوان ومجلد وطبعة، وإزالة التكرارات بين الطبعات دون إسقاط اختلافاتها.</li>
          <li>التحقق من صحة نسبة كل كتاب إلى مؤلفه، خصوصًا المختصرات والتفريغات والشروح التي قد تكون من إعداد غير المؤلف.</li>
          <li>تسجيل حالة الحقوق لكل عنوان على حدة قبل توفير تنزيل مباشر من داخل سكينة؛ لا يكفي وجود ملف PDF على موقع غير معروف لإثبات الإذن.</li>
          <li>إضافة زر تنزيل داخل التطبيق فقط للملفات التي يسمح مصدرها بذلك، مع حفظها محليًا وإتاحة حذفها وإدارة مساحة التخزين.</li>
          <li>اختبار فتح الكتب والبحث داخلها ودعم العربية وRTL على الكمبيوتر وAndroid قبل إعلان جاهزية القراءة داخل سكينة.</li>
        </ul>
      </aside>
    </div>
  );
}
