import { ExternalLink, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The Egyptian catalog is a third-party index of recordings attributed to
 * Egyptian radio reciters. SAKINA links to the source and does not mirror audio.
 */
export function AdhanDownloadCard() {
  return (
    <section className="rounded-2xl border border-gold/40 bg-card p-4 sm:p-5" aria-labelledby="adhan-library-title">
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden>
          <Headphones className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="adhan-library-title" className="font-semibold">مكتبة الأذان بأصوات كبار القراء والمؤذنين المصريين</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            فهرس خارجي يضم تسجيلات أذان منسوبة إلى قراء ومؤذنين مصريين. ووفق لقطة الفهرس التي روجعت عند إعداد هذه البيانات، كان يضم ٣٥ مدخلًا للمؤذنين و١٩٤ تسجيلًا إجمالًا، منها ١٤٦ في تصنيف «أذان من العالم الإسلامي». هذه أرقام منقولة عن الفهرس وليست عدّادًا حيًا، وقد تتغير بتحديثه. أما الأصوات التسعة التي أعلنت إذاعة القرآن الكريم إدراجها في خريطتها فهي: محمد رفعت، محمود خليل الحصري، محمد صديق المنشاوي، عبد الباسط عبد الصمد، علي محمود، طه الفشني، سيد النقشبندي، مصطفى إسماعيل، ونصر الدين طوبار.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button asChild className="w-full sm:flex-1">
          <a
            href="https://eslami-platform.vercel.app/adhan"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح فهرس الأذان بأصوات القراء المصريين على موقع المنارة"
          >
            <ExternalLink className="size-4 opacity-80" aria-hidden />
            استعراض الأذان المصري والتسجيلات
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://islamicaudio.net/ar/section/48"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح فهرس مستقل لتسجيلات أذان من مصر"
          >
            فهرس آخر لأذان من مصر
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://www.repository.cam.ac.uk/items/2fbf4253-d3c7-47ae-a7a6-d904f6ec0159"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح أرشيف جامعة كامبريدج لتسجيلات مؤذني القاهرة"
          >
            أرشيف مؤذني القاهرة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://www.repository.cam.ac.uk/collections/7ec45509-5178-447e-96c5-a2baa7e47e9c"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح المجموعة الكاملة لأرشيف أصوات وأوجه الأذان في القاهرة بجامعة كامبريدج"
          >
            المجموعة الكاملة لأرشيف القاهرة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://misrquran.gov.eg/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح الموقع الرسمي لإذاعة القرآن الكريم من القاهرة"
          >
            المصدر الإذاعي المصري
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        تفتح الأزرار المصادر الأصلية. لا تنسخ سكينة التسجيلات ولا تعيد توزيعها أو تتيح تنزيلها من خوادمها قبل التحقق من إذن صاحب التسجيل وشروطه. قد تختلف إمكانية الاستماع والتنزيل بحسب المصدر.
      </p>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">
        يضم أرشيف كامبريدج تسجيلات ميدانية لمؤذنين في مساجد القاهرة، ومنها عمر مكرم والسلطان حسن والسلطان أبي العلا، إضافة إلى مشاهد صوتية جماعية من أحياء القاهرة. تظل الملفات خاضعة لشروط أصحاب الحقوق والمستودع. تنبيه توثيقي: نموذج الإيداع الأصلي يسمي المؤدي الشيخ شعبان محمد شعبان شحاتة، ٤٥ عامًا، من بني مزار بمحافظة المنيا؛ بينما يذكر الوصف المختصر للعنصر «Sheikh Said». نعتمد الاسم الوارد في نموذج الإيداع مع إبقاء اختلاف الوصف ظاهرًا وعدم تعديل بيانات كامبريدج الأصلية.
      </p>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">تسجيلات الأذان في أرشيف إذاعة القرآن الكريم الرسمي</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">روابط مباشرة إلى صفحات تسجيلات معنونة بأسماء أصحابها في موقع الإذاعة. افتح صفحة التسجيل من المصدر الأصلي؛ لا تستضيف سكينة الملفات.</p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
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
          ].map(([name, href]) => (
            <li key={href}>
              <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener noreferrer">
                {name}
                <ExternalLink className="size-3.5 opacity-70" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>


      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">تسجيلات فردية إضافية — أرشيف إسلام ويب</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          عُثر على صفحات تسجيلات معنونة بأسماء أصحابها، وبعضها يذكر مصر أو موقع المسجد. الروابط تفتح صفحات المصدر للاستماع والمراجعة فقط؛ لا يعني وجود خاصية تنزيل في الموقع منح سكينة حق نسخ الملفات أو إعادة استضافتها. صفحة أحمد علي معنونة «مصر»، لكن الاسم وحده لا يحسم الهوية؛ وتوجد بالمصدر صفحة أخرى باسم أحمد علي، لذا لا ندمج الشخصيتين. لم تُفحص هذه التسجيلات سمعيًا ولم تُتحقق جودة النسخ أو أذونات إعادة الاستخدام.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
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
          ].map(([name, href]) => (
            <li key={href}>
              <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener noreferrer">
                {name}
                <ExternalLink className="size-3.5 opacity-70" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">أسماء مصرية إضافية ظهرت في فهرس الأذان الموسّع</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تعرض صفحة الأذان حاليًا ٣٥ مؤذنًا/مدخلًا و١٩٤ تسجيلًا إجمالًا. وتظهر فيها أسماء علي حزين وفتحي قنديل ومحمود إسماعيل الشريف، ولكل اسم مدخل واحد ظاهر في القائمة مع مدة التسجيل (٢:٤١ و٢:٥١ و٣:٥٤ على الترتيب). هذه بيانات فهرس خارجي وليست تحققًا مستقلًا من هوية المؤدي أو جودة الملف أو حق إعادة استخدامه. ولا نملك حتى الآن روابط عناصر صوتية مستقلة لهذه الأسماء؛ لذلك نربط بالفهرس فقط.
        </p>
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          <li>الشيخ علي حزين — ٢:٤١</li>
          <li>الشيخ فتحي قنديل — ٢:٥١</li>
          <li>الشيخ محمود إسماعيل الشريف — ٣:٥٤</li>
          <li>الشيخ عبد الوارث عبد العزيز الإمام — يظهر ضمن قائمة المؤذنين</li>
        </ul>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          هذه أسماء كما يعرضها الفهرس، وليست إثباتًا مستقلًا لهوية كل ملف أو ترخيص تنزيله. لا تُنشأ روابط مباشرة أو ملفات تنزيل قبل التحقق من صفحة التسجيل الأصلية وحقوقها.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://eslami-platform.vercel.app/adhan" target="_blank" rel="noopener noreferrer">
          فتح فهرس الأذان الموسّع ومراجعة التسجيلات
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">نماذج أذان تاريخية موثقة بمقال متخصص — أصوات مصرية</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          جمع المقال المتخصص «أذان الصلاة.. فن تألق ثم خبا (2)» نماذج معنونة لأذانات عدد من كبار المؤذنين والقراء، وذكر المقام أو سياق التسجيل لبعضها. الروابط التالية تفتح المقاطع المنشورة على YouTube كما أدرجها المقال؛ وهي روابط مشاهدة خارجية وليست تنزيلات مرخصة. يذكر المقال ثلاثة تسجيلات لطه الفشني: الراست والحجاز وأذان الفجر بالبياتي من مسجد الإمام الحسين. وفي المقابل تعرض صفحة المنارة الحالية مدخلين فقط لطه الفشني؛ لذلك أبقينا المقاطع الثلاثة المنسوبة في المقال، وسجلنا اختلاف عدد عناصر الفهرسين دون افتراض أن أحدهما حصر كامل.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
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
          ].map(([name, href]) => (
            <li key={href}>
              <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener noreferrer">
                {name}
                <ExternalLink className="size-3.5 opacity-70" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
        <a className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground underline-offset-4 hover:underline" href="https://aswatonline.com/2020/05/04/%D8%A3%D8%B0%D8%A7%D9%86-%D8%A7%D9%84%D8%B5%D9%84%D8%A7%D8%A9-%D9%81%D9%86-%D8%AA%D8%A3%D9%84%D9%82-%D8%AB%D9%85-%D8%AE%D8%A8%D8%A7-2/" target="_blank" rel="noopener noreferrer">
          قراءة المقال المرجعي وأوصاف التسجيلات
          <ExternalLink className="size-3 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">أذان الظهر — الشيخ أحمد سليمان السعدني</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          رابط مشاهدة خارجي لمقطع منشور على قناة «روائع إذاعة القرآن» بتاريخ ٢ يونيو ٢٠٢٣، ويذكر وصف الناشر أن الأذان أُذيع عبر إذاعة القرآن الكريم بالقاهرة يوم ١ يونيو ٢٠٢٣. النسبة والعنوان مثبتان في بيانات النشر، لكن القناة ليست موثقة هنا كحساب رسمي للإذاعة؛ لذلك لا نعتبره ملفًا أصليًا صادرًا من الإذاعة ولا نمنح إذنًا بالتنزيل أو إعادة الاستخدام.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.youtube.com/watch?v=qOcjGF66m90" target="_blank" rel="noopener noreferrer">
          مشاهدة أذان الظهر بصوت الشيخ أحمد سليمان السعدني
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">روابط القناة الرسمية للشيخ طه الفشني — نسخ نشر إضافية</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تنشر القناة الرسمية للشيخ طه الفشني مقطعين معنّونين «أذان بمقام رصد» و«أذان بمقام الحجاز». أُضيفا كمرجعين رسميين للمشاهدة فقط، ولا نعدّهما تسجيلين تاريخيين مستقلين إضافيين قبل المقارنة السمعية؛ فقد يكونان نسختين منشورتين من تسجيلات سبق إدراجها. لا يتيح هذا الربط تنزيل الصوت أو إعادة استخدامه.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.youtube.com/watch?v=jAvKChVqIE4" target="_blank" rel="noopener noreferrer">
              أذان بمقام رصد — القناة الرسمية للشيخ طه الفشني
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.youtube.com/watch?v=BfUopU2TjT0" target="_blank" rel="noopener noreferrer">
              أذان بمقام الحجاز — القناة الرسمية للشيخ طه الفشني
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">مواد إذاعية مركبة إضافية — ابتهال وأذان الفجر</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تسجل صفحات الأرشيف الرسمي هذه المواد بصيغة تجمع الابتهال وأذان الفجر؛ لذلك أُفردت عن قائمة الأذان المنفرد، ولا تُعرض على أنها ملفات أذان خالصة.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://misrquran.gov.eg/episodedetails/d29da2e8-1018-485f-940c-194a9e87e582" target="_blank" rel="noopener noreferrer">
              ابتهال وأذان الفجر — الشيخ إبراهيم الإسكندراني
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://misrquran.gov.eg/episodedetails/30a9837e-cce0-44a6-836f-5861deb3ae90" target="_blank" rel="noopener noreferrer">
              ابتهال وأذان الفجر — الشيخ محمد الطوخي
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">مادة أرشيفية من مسجد الإمام الحسين</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">تسجيل مركب يجمع ابتهالًا وأذان الفجر؛ وليس ملف أذان منفردًا.</p>
        <a
          className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
          href="https://misrquran.gov.eg/episodedetails/15819150-90c7-4761-a020-bf3f44a986a3"
          target="_blank"
          rel="noopener noreferrer"
        >
          ابتهال وأذان الفجر للشيخ محمد عمران — تسجيل من رمضان ١٤٠٤هـ / ١٩٨٤م
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">مشهد أذان صباحي من القاهرة — غير منسوب لمؤذن بعينه</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تسجيل ميداني لصوت أذان الصباح في القاهرة بتاريخ ٢٢ مايو ٢٠١٣، منشور في أرشيف Masmaa بترخيص CC0. لا يحدد مؤذنًا فرديًا، لذلك يُعرض كمشهد صوتي مستقل وليس ضمن قائمة أصوات الشيوخ.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.masmaa.org/en/audio/morning-call-to-prayer-in-cairo" target="_blank" rel="noopener noreferrer">
          الاستماع إلى تسجيل أذان الصباح في القاهرة — Masmaa
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">المشهد المسائي مع أذان العشاء — خان الخليلي، القاهرة</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تسجيل ميداني بتاريخ ٢٧ مارس ٢٠٢٠ من مقهى على سطح مبنى في خان الخليلي. يوثّق بث أذان العشاء من إذاعة القرآن الكريم بالقاهرة عند ٧:١٤ مساءً مع أصوات المقهى والحي. الترخيص المعروض CC0. هذا مشهد صوتي محيط وليس تسجيل مؤذن منفرد.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.masmaa.org/en/archive/6" target="_blank" rel="noopener noreferrer">
          فتح أرشيف Masmaa — تسجيل خان الخليلي
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">الأجواء القرآنية في الجيزة — تلاوة ضمن مشهد الشارع</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تسجيل ميداني من سطح مبنى مطل على طريق المنصورية مساء ٢٤ يناير ٢٠١٩؛ يجمع تلاوة قرآنية وصوتًا دينيًا مع حركة المرور وأصوات الشارع. ترخيص الصفحة CC0. ليس أذانًا ولا تسجيلًا لمؤذن، لذلك يُعرض هنا كمرجع لقسم مستقل للأجواء القرآنية والبيئات الصوتية، لا ضمن مكتبة الأذان.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.masmaa.org/ar/audio/%D8%A7%D9%84%D8%AA%D9%84%D8%A7%D9%88%D8%A9-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%A6%D9%8A%D8%A9-%D9%88%D8%B6%D8%AC%D9%8A%D8%AC-%D8%A7%D9%84%D8%B4%D8%A7%D8%B1%D8%B9-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9" target="_blank" rel="noopener noreferrer">
          الاستماع إلى التلاوة المسائية وضجيج الشارع — الجيزة، Masmaa
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">صفحات تعريفية لمؤذنين مصريين رُصدت في الفهرس</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          بطاقة الشيخ عبد المنعم عبد المبدئ تصفه صراحةً بأنه قارئ ومؤذن مصري. أما بطاقة أحمد الحداد فتصفه بأنه قارئ مصري فقط ولا تذكر صفة المؤذن؛ لذلك نعرضها مرجعًا لقارئ مصري لا إثباتًا لكونه مؤذنًا. الصفحتان ليستا رابطَي تسجيل أذان بعينه، ولا نضيف لهما زر تنزيل.
        </p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://ar.assabile.com/abdel-moneim-abdel-mobdi" target="_blank" rel="noopener noreferrer">
              الشيخ عبد المنعم عبد المبدئ — صفحة التعريف
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
          <li>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://ar.assabile.com/ahmed-al-haddad" target="_blank" rel="noopener noreferrer">
              الشيخ أحمد الحداد — صفحة التعريف
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">فهرس استكشافي إضافي — ٢٨ تسجيل أذان مصنّفًا تحت مصر</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تعرض الصفحة ٢٨ تسجيلًا لا ٢٨ مؤذنًا مختلفًا؛ إذ تتكرر بعض الأسماء. ومن الأسماء التي تحتاج مراجعة فردية: عبد المنعم عبد المبدئ، أحمد الحداد، عمران منصور، عبد الله الذهبي، إبراهيم جبر أبو رحيق، إسماعيل الشيخ، محمد حمود، محمود الطوخي (وموضع التسجيل المذكور مسجد الرفاعي بالقاهرة)، وأحمد علي، إضافة إلى تسجيل لمؤذن غير معروف. الفهرس أداة اكتشاف فقط؛ لا يثبت وحده جنسية المؤدي أو صحة النسبة أو حقوق التنزيل وإعادة الاستخدام.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.assabile.com/adhan-call-prayer/egypt" target="_blank" rel="noopener noreferrer">
          استعراض فهرس الأذان المصنّف تحت مصر — Assabile
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">مرجع وطني لدراسة الأرشيف الإذاعي المصري</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          منصة «مصر قرآن كريم» الرسمية أُطلقت بالتعاون بين وزارة الاتصالات والهيئة الوطنية للإعلام، وتذكر الوزارة أن المنصة تحفظ أرشيفًا إذاعيًا يتجاوز ٦٠ عامًا ويضم آلاف المواد الصوتية. هذا مرجع بحث للأرشيف الإذاعي، وليس إثباتًا أن كل مادة فيه أذان أو أنها متاحة لإعادة الاستخدام.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://misrquran.gov.eg/" target="_blank" rel="noopener noreferrer">
          فتح منصة مصر قرآن كريم الرسمية
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">تسجيل أذان المغرب — الشيخ كامل يوسف البهتيمي</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          مقطع منشور على قناة «روائع إذاعة القرآن» بعنوان «الشيخ كامل يوسف البهتيمي يرفع أذان المغرب»، وتذكر القناة أنه أُذيع عبر إذاعة القرآن الكريم بالقاهرة بتاريخ ٦ مايو ٢٠٢٣. أُدرج كرابط مشاهدة خارجي مع بقاء مصدر الرفع وحقوق إعادة الاستخدام غير محسومين؛ لا تنزيل أو استضافة أو إعادة توزيع.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.youtube.com/watch?v=z84PMugZPRs" target="_blank" rel="noopener noreferrer">
          مشاهدة أذان المغرب بصوت الشيخ كامل يوسف البهتيمي
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">تسجيل مركّب — تلاوة الكهف ثم أذان الجمعة بصوت كامل يوسف البهتيمي</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          تسجيل خارجي لشعائر الجمعة من مسجد عمر مكرم بالقاهرة سنة ١٩٦٢، يبدأ بتلاوة سورة الكهف (الآيات ١–٢٦) ثم يتبعها أذان الجمعة. هذا عنصر مركّب وليس ملف أذان منفردًا؛ ويذكر الناشر وجود بتر في الآية ١٨ من التلاوة. أُدرج للمشاهدة المرجعية فقط، مع عدم التحقق المستقل من سلسلة المصدر أو حقوق إعادة الاستخدام.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.youtube.com/watch?v=ulh09gObQxU" target="_blank" rel="noopener noreferrer">
          مشاهدة التلاوة والأذان من مسجد عمر مكرم — ١٩٦٢
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-4 rounded-xl border border-border p-3">
        <p className="font-medium">مرجع أرشيفي تاريخي لاستخراج تسجيلات أذان مصرية</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          يجمع أرشيف منتدى سماعي مشاركات قديمة عن أذانات منسوبة إلى عدد من القراء المصريين، ومنها علي حزين وكامل يوسف البهتيمي وأحمد سليمان السعدني وعبد الفتاح الطاروطي وحمدي الزامل ومحمد بدر حسين ومحمود البجيرمي وشعبان عبد العزيز الصياد. بعض المشاركات تعرض أسماء ملفات مرفقة لكن عناوين المرفقات حُذفت أو لم تعد متاحة؛ لذلك هذا فهرس بحث تاريخي وليس قائمة تشغيل أو تنزيل.
        </p>
        <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.sama3y.net/forum/archive/index.php/t-64659.html" target="_blank" rel="noopener noreferrer">
          مراجعة أرشيف الأذان بصوت القراء والمنشدين — منتدى سماعي
          <ExternalLink className="size-3.5 opacity-70" aria-hidden />
        </a>
      </div>

      <div className="mt-6 rounded-2xl border border-gold/40 bg-card p-4 sm:p-5" aria-labelledby="quran-audio-library-title">
        <div className="flex items-start gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden>
            <Headphones className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="quran-audio-library-title" className="font-semibold">مكتبة التلاوات القرآنية ومصادر المصحف الكامل</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              قسم مستقل للاستماع إلى التلاوات المصرية والتراثية والمصاحف المرتلة والمجوّدة، مع إمكان البحث باسم القارئ أو السورة أو الرواية. تُعرض المصادر الأصلية ولا تُنسخ الملفات إلى خوادم سكينة قبل التحقق من حقوق كل تسجيل وشروط مزود الخدمة.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-border p-3">
          <p className="font-medium">أرشيف إذاعة القرآن الكريم المصرية — التلاوات المسجلة</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            فهرس المنارة المتصل بمكتبة الإذاعة يعرض ٦٥ قارئًا و٣٦٤٠ تلاوة في آخر مراجعة. تظهر فيه أسماء مصرية كثيرة، منها الحصري، عبد الباسط، المنشاوي، الطبلاوي، محمود علي البنا، مصطفى إسماعيل، أحمد نعينع، الشحات محمد أنور، علي حجاج السويسي، حلمي الجمل، محمد بدر حسين، وعبد الفتاح الطاروطي. الأعداد متغيرة، وهي مواد تلاوة لا تُحتسب ضمن الأذان.
          </p>
          <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://eslami-platform.vercel.app/recordings" target="_blank" rel="noopener noreferrer">
            استعراض فهرس التلاوات المسجلة والبحث باسم القارئ أو السورة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">الأرشيف الرسمي — مصر قرآن كريم</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            مرجع أساسي للتسجيلات الإذاعية النادرة والمصاحف الكاملة بمختلف القراءات، إضافة إلى البرامج الدينية والأدعية. أعلنت وزارة الاتصالات أن الأرشيف يتجاوز ٦٠ عامًا ويضم أكثر من ٣٠٠٠ تلاوة نادرة وأكثر من ٢٠ مصحفًا كاملًا بمختلف القراءات. نفتح المصدر الرسمي ولا نفترض أن كل ملف متاح للتنزيل أو إعادة الاستخدام.
          </p>
          <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://misrquran.gov.eg/" target="_blank" rel="noopener noreferrer">
            فتح منصة مصر قرآن كريم الرسمية
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">مكتبة المصاحف المرتلة والمجوّدة — MP3Quran</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            فهرس تقني يتيح استعراض القراء والمصاحف والسور والروايات المتاحة، مع واجهة API موثقة للمطورين. يفيد في بناء بحث منظم داخل سكينة بدل تثبيت قائمة أسماء جامدة؛ يجب مراجعة شروط الخدمة وحقوق كل تسجيل قبل البث أو التنزيل أو التخزين.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.mp3quran.net/ar" target="_blank" rel="noopener noreferrer">
              تصفح مكتبة MP3Quran
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://www.mp3quran.net/ar/api" target="_blank" rel="noopener noreferrer">
              توثيق واجهة المطورين والروايات
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">التلاوة آيةً آية — EveryAyah</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            مصدر استكشافي للتسجيلات المجزأة بحسب الآية، ويمكن أن يخدم لاحقًا مزامنة التلاوة مع تظليل الآية والتكرار للحفظ. لا نعتبر توفر الملفات ترخيصًا عامًا؛ يجب تثبيت مصدر كل رواية وقارئ وشروط استخدامها قبل ربطها تشغيليًا.
          </p>
          <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://everyayah.com/" target="_blank" rel="noopener noreferrer">
            استعراض أرشيف EveryAyah
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">Quran Foundation — QuranicAudio ومزامنة التلاوة</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            مصدر إضافي للتلاوات الصوتية وبيانات مزامنة الآيات. توضح وثائق Quran Foundation أن QuranicAudio تابع لها، وأن البث من مضيفيها مسموح وفق شروط المطورين مع ذكر نسبة Quran Foundation والقارئ، وعدم إعادة استضافة الملفات. وتسمح الشروط بالتنزيل الاختياري إلى التخزين الخاص داخل جهاز المستخدم للاستماع دون اتصال، بشرط عدم تصدير الملف أو إتاحته للتطبيقات الأخرى، ومراعاة المزامنة والحذف عند سحب التسجيل أو تغيّر رابطه. لا تحفظ سكينة نسخًا صوتية على خوادمها.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://quranicaudio.com/" target="_blank" rel="noopener noreferrer">
              استعراض QuranicAudio
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
            <a className="inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://api-docs.quran.com/docs/tutorials/faq/" target="_blank" rel="noopener noreferrer">
              شروط الصوت والتنزيل دون اتصال — Quran Foundation
              <ExternalLink className="size-3.5 opacity-70" aria-hidden />
            </a>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">مزامنة التلاوة مع الآيات — Content Sync</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            توثّق Quran Foundation مجموعتي recitations وchapter_recitations ضمن المزامنة، وتشمل بيانات ملفات الصوت وتوقيتات الآيات والكلمات حيث تتوفر. يمكن أن تمهّد هذه البيانات لتظليل الآية أثناء الاستماع، والانتقال إلى موضعها، والتكرار والحفظ. يجب تحديث الموارد المتزامنة كل ٧ أيام على الأقل عند توفر الاتصال، وتطبيق التعديلات والحذف وتغييرات روابط الصوت. هذا رابط توثيق هندسي وليس ميزة مزامنة منفّذة بعد.
          </p>
          <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://api-docs.quran.com/docs/tutorials/content-sync/getting-started/" target="_blank" rel="noopener noreferrer">
            دليل Content Sync الرسمي
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
          <a className="mt-2 ml-4 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://api-docs.quran.com/docs/sdk/javascript/audio/" target="_blank" rel="noopener noreferrer">
            مرجع Audio API وتوقيتات التلاوة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">فصل فهارس القارئين: المصحف الكامل والآية بآية</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            تنبيه تنفيذي مهم: معرّف القارئ في فهرس chapter_recitations ليس هو بالضرورة معرّفه في فهرس recitations؛ فالأول مخصص للمصحف سورةً بسورة، والثاني للتلاوة آيةً آيةً. يجب جلب القائمتين بصورة مستقلة، وعدم تمرير معرّف من إحداهما إلى نقطة تشغيل الأخرى. كما تُعرض توقيتات المقاطع بالمللي ثانية وتُحوّل إلى موضع تشغيل بدقة، مع التعامل مع التسجيلات التي لا تتوفر لها توقيتات.
          </p>
          <a className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://api-docs.quran.com/docs/sdk/javascript/audio/" target="_blank" rel="noopener noreferrer">
            تفاصيل الفصل بين معرّفات المصحف والآية
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
          <a className="mt-2 ml-4 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline" href="https://api-docs.quran.com/docs/content_apis_versioned/4.0.0/chapter-reciter-audio-file/" target="_blank" rel="noopener noreferrer">
            مخطط ملف السورة والتوقيتات
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </div>

        <div className="mt-3 rounded-xl border border-border p-3">
          <p className="font-medium">ضوابط اختيار التسجيل داخل سكينة</p>
          <ul className="mt-2 grid gap-1 text-xs leading-5 text-muted-foreground">
            <li>تمييز المرتّل عن المجوّد وعن المصحف المعلّم، وعدم وضع وصف تعليمي على تسجيل غير مخصص للتعليم.</li>
            <li>إظهار اسم القارئ والرواية والسورة ومصدر التسجيل، والتنبيه عند نقص أي معلومة أو وجود اختلاف في النسبة.</li>
            <li>فحص اكتمال السور وجودة الصوت وخلو التسجيل من القطع والتشويش قبل اعتماده ضمن قوائم سكينة.</li>
            <li>إتاحة التنزيل دون اتصال فقط بعد ثبوت الإذن المناسب لكل ملف؛ وإلا يكون الاستماع من المصدر وفق شروطه.</li>
            <li>عدم استبدال نص القرآن أو توقيت الآيات اعتمادًا على ملفات صوتية؛ يبقى نص المصحف من مصدره النصي المعتمد.</li>
          </ul>
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <p className="text-sm font-medium">أصوات أخرى من خارج مصر</p>
        <a
          className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
          href="https://islamhouse.com/ar/audios/808260/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Headphones className="size-4" aria-hidden />
          مكتبة أذان الحرم المكي بأصوات متعددة
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </section>
  );
}
