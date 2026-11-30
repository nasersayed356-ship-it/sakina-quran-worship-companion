import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Headphones, Play, Search, BookOpen, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { useRecitations } from "@/components/RecitationPlayer";
import { recitationsQuery, searchReciters, type Reciter } from "@/lib/recitations";
import { searchSurahs, type QuranData } from "@/lib/quran";


const RARE_RECITATION_SOURCES = [
  { title: "أرشيف مصر قرآن كريم", type: "أرشيف رسمي مصري", description: "مرجع أساسي للبحث عن التسجيلات الإذاعية النادرة والمصاحف الكاملة والمواد التراثية.", href: "https://misrquran.gov.eg/", note: "تُراجع بيانات كل مادة وحقوقها قبل إدراجها داخل سكينة." },
  { title: "التلاوات النادرة — TVQuran", type: "فهرس تلاوات مختارة", description: "مجموعة استكشافية تضم مقاطع نادرة لقراء مصريين وغيرهم، ومنها كامل يوسف البهتيمي ومحمود أبو الوفا الصعيدي ومصطفى إسماعيل.", href: "https://www.tvquran.com/en/selections/category/22/seltene-rezitationen", note: "روابط استماع خارجية؛ لا تعني السماح بنسخ الملفات أو إعادة توزيعها." },
  { title: "التراث الصوتي للشيخ محمد صديق المنشاوي", type: "موقع متخصص في تراث القارئ", description: "مرجع لتوثيق المصاحف والتسجيلات الإذاعية والتسجيلات الجماعية، مع بيان الأعمال الكاملة والناقصة وما لم يُنشر.", href: "https://www.alminshawi.com/en/biography", note: "يُستفاد من بياناته في التوثيق والبحث، ولا تُفترض إتاحة كل تسجيل للتنزيل." },
  { title: "فهرس القراء المصريين — Assabile", type: "فهرس استكشافي", description: "يساعد في اكتشاف قراء مصريين وروايات وأنماط أداء قد لا تظهر في الفهرس الأساسي.", href: "https://www.assabile.com/quran/egypt", note: "فهرس طرف ثالث؛ يلزم تدقيق نسبة كل تسجيل وروايته وتغطيته وحقوقه." },
  { title: "متحف قرّاء القرآن الكريم", type: "مرجع توثيقي ثقافي", description: "مرجع للتعرف إلى أعلام مدرسة التلاوة المصرية وتاريخ التسجيلات النادرة ومسارات الاستماع التراثية.", href: "https://www.presidency.eg/en/المشاريع-القومية/project15122025-1/", note: "صفحة تعريفية بالمتحف وليست مكتبة ملفات صوتية للتنزيل." },
  { title: "الختمة المجوّدة النادرة — ١٣ قارئًا من تسجيلات الستينيات", type: "خريطة بث إذاعي موثقة صحفيًا", description: "تقرير عن ٣٩١ ملفًا لختمة مجوّدة تضم محمد الصيفي، أبا العينين شعيشع، عبد الرحمن الدروي، كامل يوسف البهتيمي، عبد الفتاح الشعشاعي، أحمد سليمان السعدني، منصور الشامي الدمنهوري، عبد الباسط عبد الصمد، مصطفى إسماعيل، محمود علي البنا، محمد صديق المنشاوي، عبد العظيم زاهر، ومحمود خليل الحصري.", href: "https://www.masrawy.com/news/news_egypt/details/2025/2/16/2728492/", note: "التقرير يوثق خطة بث إذاعية؛ لا يعني أن الملفات الـ391 متاحة للتنزيل من هذه الصفحة." },
  { title: "هدايا أسر القراء وتسجيلات تاريخية", type: "توثيق صحفي لتسجيلات إذاعية", description: "تقرير عن تسجيلات لمحمد رفعت تعود إلى ١٩٣٤، و٢٥ حفلة نادرة أهدتها أسرة المنشاوي، وتلاوات نادرة أهدتها أسرتا الطبلاوي وطه الفشني.", href: "https://www.youm7.com/story/2025/3/13/6914703", note: "نستخدمه لتحديد مواد تستحق البحث في الأرشيف الرسمي، لا كرابط مباشر إلى الملفات الصوتية." },
  { title: "كامل يوسف البهتيمي — سورة الكهف (الآيات ٣٠–٤٩)", type: "تسجيل محدد في أرشيف إذاعة القرآن الكريم", description: "تلاوة موصوفة رسميًا بأنها نادرة، سُجلت في مسجد عمر مكرم بالقاهرة في أوائل الستينيات. هذه إحالة مباشرة إلى صفحة الحلقة، مع تحديد السورة ونطاق الآيات ومكان وزمن التسجيل.", href: "https://misrquran.gov.eg/episodedetails/7871ec17-7555-4012-8951-35a37f57b8fa", note: "صفحة أرشيف رسمي؛ لم يُفحص الملف صوتيًا ولم يُتحقق من شروط تنزيله أو إعادة استخدامه." },
  { title: "محمد رفعت — تسجيلات ١٩٣٤ المُهداة إلى ماسبيرو", type: "سجل تاريخي موثق صحفيًا", description: "تسجيلات نادرة انتقلت من أسرة زكريا باشا مهران إلى الهيئة الوطنية للإعلام، وذُكر أن العمل جارٍ على تحسينها فنيًا تمهيدًا للبث. يُستخدم المرجع للبحث عن البث الأصلي وتوثيق مصدر التسجيل.", href: "https://gate.ahram.org.eg/News/5091547.aspx", note: "ليس رابطًا مباشرًا للتسجيلات؛ لا نعرضها كمواد متاحة للاستماع داخل سكينة قبل العثور على الحلقة الرسمية." },
  { title: "مكتبة التلاوات الإذاعية — فهرس المنارة", type: "فهرس استكشافي واسع", description: "يعرض أسماء قراء وأعداد مواد مفهرسة، ومنهم محمد رفعت وكامل يوسف البهتيمي ومحمود أبو الوفا الصعيدي ومصطفى إسماعيل. يُستخدم لاكتشاف عناوين التلاوات ثم مطابقتها مع الأرشيف الأصلي.", href: "https://eslami-platform.vercel.app/recordings", note: "الفهرس ليس جهة الإذاعة الرسمية؛ الأعداد تتغير ولا تثبت وحدها النسبة أو الحقوق أو اكتمال التسجيل." },
  { title: "محمود أبو الوفا الصعيدي — سيرة إذاعية موثقة", type: "مرجع وزارة الأوقاف", description: "توثيق لمسيرته واعتماده قارئًا بالإذاعة وتسجيله تلاوات إذاعية؛ يصلح مرجعًا للتحقق من السيرة لا لإثبات نسبة ملف صوتي بعينه.", href: "https://awkafonline.gov.eg/content-sections/131/12448/الشيخ-محمود-أبو-الوفا-الصعيدي-سيرته-ورحلته-مع-القرآن-الكريم-وأسرار-تلاوته", note: "سيرة رسمية وليست صفحة تسجيل صوتي؛ لا تُنسب إليها ملفات غير محددة." },

  { title: "محمد صديق المنشاوي — سورة الشعراء (الآيات ٥٢–١٠٩)", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "صفحة رسمية لتلاوة نادرة محددة باسم القارئ والسورة ونطاق الآيات؛ تُضاف بوصفها مادة أرشيفية قابلة للتتبع لا ملفًا مستوردًا إلى سكينة.", href: "https://misrquran.gov.eg/episodedetails/c54d54ac-6b7b-4a3a-8cc2-ba43751940c4", note: "لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل في هذا التحديث." },
  { title: "أبو العينين شعيشع — سهرة من سورتي النساء والنصر", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "سهرة قرآنية موصوفة باسم القارئ والسورتين، وسُجلت من رحاب مسجد عمر مكرم؛ مرجع مباشر أدق من رابط فهرس عام.", href: "https://misrquran.gov.eg/episodedetails/5d1ff6e9-e37a-4bc1-a8b8-686facdbc862", note: "لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل في هذا التحديث." },
  { title: "محمود خليل الحصري — تلاوة الجمعة عام ١٩٧٩", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "تسجيل لصلاة الجمعة التي قرأ فيها الشيخ محمود خليل الحصري، وألقيت الخطبة للدكتور عبد الحليم محمود عن مكانة مصر في مسجد الإمام الحسين.", href: "https://misrquran.gov.eg/episodedetails/e424d56c-e172-4ec7-938f-b1cd97242255", note: "صفحة أرشيف رسمية؛ لا يعني وجودها السماح بإعادة نشر الملف أو تنزيله." },
  { title: "متحف قرّاء القرآن الكريم — توثيق أعلام المدرسة المصرية", type: "مرجع رئاسي رسمي", description: "يوثق المتحف مقتنيات ومسارات استماع تخص أحد عشر قارئًا مصريًا، منهم رفعت والشعشاعي والفشني ومصطفى إسماعيل والحصري والمنشاوي وشعيشع والبنا وعبد الباسط والطبلاوي والرزيقي.", href: "https://www.presidency.eg/ar/المشاريع-القومية/project15122025-1/", note: "مرجع تاريخي وثقافي لتحديد نطاق الفهرسة، وليس مصدرًا مباشرًا لملفات قابلة للتنزيل." },

  { title: "محمد الصيفي — أبو القراء", type: "سيرة رسمية من وزارة الأوقاف", description: "مرجع رسمي يوثق نشأته الأزهرية ومكانته في مدرسة التلاوة المصرية وصلته بتلاميذ بارزين. أُدرج لتقوية توثيق هوية القارئ، لا كرابط تسجيل.", href: "https://awkafonline.gov.eg/content-sections/131/11140/الشيخ-محمد-الصيفي-الملقب-بأبي-القراء", note: "سيرة تاريخية؛ لا تثبت نسبة ملف صوتي بعينه ولا حقوقه." },
  { title: "منصور الشامي الدمنهوري — سيرة إذاعية", type: "سيرة رسمية من وزارة الأوقاف", description: "توثق سيرته واعتماده قارئًا بالإذاعة المصرية عام ١٩٤٥ ومدرسته في الأداء، وتدعم البحث عن تسجيلاته الإذاعية.", href: "https://awkafonline.gov.eg/content-sections/131/11236/الشيخ-منصور-الشامي-الدمنهوري-محطات-في-سيرته-الذاتية", note: "مرجع للسيرة والاعتماد الإذاعي وليس تسجيلًا صوتيًا محددًا." },
  { title: "عبد الرحمن الدروي — سيرة وفهرس سورة المائدة", type: "مرجع استكشافي غير حكومي", description: "صفحة تعريفية تذكر سورة المائدة وتورد معلومات عن مسيرته الإذاعية وتسجيلاته خارج مصر؛ تُستخدم لتحديد مسارات بحث لاحقة فقط.", href: "https://mail.noonins.com/ar/view/3109/عبدالرحمن-الدروي", note: "مصدر طرف ثالث؛ يلزم مطابقة كل تسجيل مع الأرشيف الأصلي والتحقق من النسبة والحقوق." },
  { title: "مكتبة الإذاعة — فهرس أسماء القراء الأقل انتشارًا", type: "فهرس استكشافي غير رسمي", description: "يعرض أعدادًا مفهرسة لمحمد الصيفي وعبد الرحمن الدروي وأحمد سليمان السعدني ومنصور الشامي الدمنهوري، ويمكن استخدامه لاستخراج عناوين ثم مطابقتها مع السجل الرسمي.", href: "https://eslami-platform.vercel.app/recordings", note: "الأعداد المعروضة قابلة للتغير وليست دليلًا على اكتمال المصحف أو جودة الصوت أو حقوق التنزيل." },
  { title: "إبراهيم الشعشاعي — الكهف والضحى والشرح", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "تلاوة نادرة موصوفة رسميًا من سور الكهف والضحى والشرح، مسجلة من مسجد السيدة زينب رضي الله عنها؛ إضافة موثقة لقارئ من امتداد مدرسة الشعشاعي.", href: "https://misrquran.gov.eg/episodedetails/25f07bb8-1074-4333-b4d2-bcf3ce1dc1cd", note: "صفحة الحلقة لا تثبت بذاتها حق تنزيل الملف أو إعادة استضافته." },
];

export function RareRecitationSources() {
  return <section aria-labelledby="rare-recitation-sources" className="space-y-4">
    <div>
      <h2 id="rare-recitation-sources" className="font-display text-2xl">كنوز التلاوات النادرة والتراث الإذاعي</h2>
      <p className="mt-1 text-sm text-muted-foreground">مسارات بحث موثقة لاكتشاف التسجيلات القديمة والنادرة، مع التمييز بين الأرشيف الرسمي والفهارس الخارجية.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {RARE_RECITATION_SOURCES.map((source) => <article key={source.href} className="space-y-2 rounded-lg border border-border bg-card p-4">
        <p className="text-xs text-primary">{source.type}</p>
        <h3 className="font-medium">{source.title}</h3>
        <p className="text-sm leading-6 text-muted-foreground">{source.description}</p>
        <p className="text-xs leading-5 text-muted-foreground">{source.note}</p>
        <a className="inline-flex underline underline-offset-4" href={source.href} target="_blank" rel="noopener noreferrer">فتح المصدر الخارجي</a>
      </article>)}
    </div>
  </section>;
}

export function AudioSourceNote() {
  return <footer className="space-y-2 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
    <p>مصدر فهرس القراء والمصاحف وروابط الملفات: <a className="underline" href="https://www.mp3quran.net/ar" target="_blank" rel="noopener noreferrer">MP3Quran</a> · تُعرض الرواية/نوع المصحف كما يرد في بيانات المصدر.</p>
    <p>يتم جلب الفهرس من واجهة MP3Quran الرسمية عند توفر الاتصال، وتُبنى قائمة السور من <code>surah_list</code> لكل مصحف على حدة. عدد السور المعروض هو عدد العناصر الواردة في القائمة، وليس افتراضًا بأن كل قارئ يملك ١١٤ سورة.</p>
    <p>التشغيل من خادم المصدر مباشرة. لا تُنزّل الملفات ولا تُحفظ للاستماع دون اتصال في هذه المكتبة. استمرار الصوت عند قفل الهاتف يعتمد على المتصفح والنظام.</p>
    <p>الاستماع للسورة كاملة دون مزامنة مع الآيات. توقيتات الآيات/الكلمات والمشغل المتزامن غير متاحة في هذا المسار الحالي.</p>
    <p>مرجع الفهرس: <a className="underline" href="https://www.mp3quran.net/api/v3/reciters?language=ar" target="_blank" rel="noopener noreferrer">واجهة القراء والمصاحف</a> · <a className="underline" href="https://www.mp3quran.net/ar/api" target="_blank" rel="noopener noreferrer">توثيق API</a>.</p>
  </footer>;
}

export function ReciterLibrary() {
  const [query, setQuery] = useState("");
  const { data, isLoading, isError, refetch } = useQuery(recitationsQuery);
  const list = searchReciters(data ?? [], query);
  return <div className="space-y-6">
    <PageHeader title="القرّاء والتلاوات" icon={Headphones} status={data ? "ready" : "partial"} />
    <div className="relative"><Search className="absolute start-3 top-3 size-4 text-muted-foreground" /><Input aria-label="بحث عن قارئ أو رواية" placeholder="بحث عن قارئ أو رواية" className="ps-9" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
    {isLoading && <p role="status" className="py-8 text-center text-muted-foreground">جارٍ جلب القراء والمصاحف من المصدر…</p>}
    {isError && <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 p-4 text-sm"><p>تعذّر جلب فهرس القراء. تحقق من الاتصال ثم أعد المحاولة؛ لم نستبدل البيانات ببيانات تخمينية.</p><Button variant="outline" onClick={() => { void refetch(); }}><RefreshCw />إعادة المحاولة</Button></div>}
    {!isLoading && !isError && !list.length && <p role="status" className="py-8 text-center text-muted-foreground">{query ? "لا يوجد قارئ أو مصحف مطابق للبحث." : "لا توجد مصاحف متاحة في الفهرس حاليًا."}</p>}
    {!!list.length && <div className="grid gap-3 sm:grid-cols-2">{list.map((r) => <Link key={r.id} to="/audio/reciter/$reciterId" params={{ reciterId: r.id }} className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 hover:border-gold"><Headphones className="size-7 shrink-0 text-primary" /><div className="min-w-0"><h2 className="font-display text-2xl">{r.name}</h2><p className="mt-1 text-xs text-muted-foreground">{r.moshafName}</p><p className="mt-1 text-xs text-muted-foreground">{r.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة في هذا المصحف</p></div></Link>)}</div>}
    <RareRecitationSources />
    <AudioSourceNote />
  </div>;
}

export function ReciterDetail({ reciter, data }: { reciter: Reciter; data: QuranData }) {
  const [query, setQuery] = useState("");
  const player = useRecitations();
  const surahs = searchSurahs(data.surahs, query).filter((s) => reciter.surahs.includes(s.id));
  return <div className="space-y-6">
    <Button asChild variant="outline"><Link to="/audio"><Headphones />جميع القراء والمصاحف</Link></Button>
    <PageHeader title={reciter.name} icon={Headphones} status="ready" />
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="font-medium">{reciter.moshafName}</p>
      <p className="mt-1 text-xs text-muted-foreground">{reciter.surahs.length.toLocaleString("ar-EG-u-nu-arab")} سورة متاحة من أصل ١١٤ سورة</p>
      {reciter.surahs.length === 114 && <p className="mt-1 text-xs text-primary">الفهرس يعلن توفر السور الـ114 لهذا المصحف؛ لم نتحقق بعد من تشغيل كل ملف على حدة.</p>}
    </div>
    <Input aria-label="بحث عن سورة للقارئ" placeholder="بحث عن سورة" value={query} onChange={(e) => setQuery(e.target.value)} />
    {!surahs.length ? <p role="status">لا توجد سور مطابقة.</p> : <div className="divide-y divide-border">{surahs.map((s) => <div key={s.id} className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-primary">{s.id.toLocaleString("ar-EG-u-nu-arab")}</span>
      <div className="min-w-0 flex-1"><h2 className="font-display text-2xl">{s.name}</h2><p className="text-xs text-muted-foreground">{s.count.toLocaleString("ar-EG-u-nu-arab")} آية</p></div>
      <Button asChild variant="ghost" size="icon" title="فتح في المصحف"><Link aria-label={`قراءة سورة ${s.name}`} to="/quran" search={{ surah: s.id, ayah: 1 }}><BookOpen /></Link></Button>
      <Button variant={player.track?.reciter.id === reciter.id && player.track.surah === s.id ? "default" : "outline"} size="icon" title={`تشغيل سورة ${s.name}`} aria-label={`تشغيل سورة ${s.name}`} onClick={() => player.play({ reciter, surah: s.id, name: s.name })}><Play /></Button>
    </div>)}</div>}
    <AudioSourceNote />
  </div>;
}
