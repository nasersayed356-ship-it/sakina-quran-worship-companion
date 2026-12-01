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
  { title: "القناة الرسمية للشيخ محمود أبو الوفا الصعيدي", type: "قناة رسمية لصاحب التسجيلات", description: "مصدر استكشافي للتعرف إلى تسجيلات الشيخ محمود أبو الوفا الصعيدي، ويشمل تلاوات منشورة على القناة الرسمية.", href: "https://www.youtube.com/@Al-SaidiOfficial", note: "تذكر القناة أن حقوق المحتوى تعود إلى Injaz Digital؛ رابط للاستماع والاستكشاف فقط، ولا يجيز التنزيل أو إعادة الاستضافة أو إعادة التوزيع داخل سكينة." },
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
  {title:"محمود عبد الحكم — سورة لقمان (الآيات ٨–٣٠)",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة نادرة موصوفة رسميًا من سورة لقمان، من الآية ٨ إلى الآية ٣٠؛ صفحة أرشيفية محددة باسم القارئ ونطاق الآيات.",href:"https://misrquran.gov.eg/episodedetails/b332b390-375f-4a55-85e4-ef05581bf25a",note:"لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"محمود عبد الحكم — الممتحنة والصف",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورتي الممتحنة والصف مع تعليق علمي مذكور في صفحة الحلقة الرسمية.",href:"https://misrquran.gov.eg/episodedetails/0b47a3b3-ded0-4f91-b256-74c9a5ad46a0",note:"صفحة الحلقة مرجع للنسبة والعنوان فقط؛ لا تثبت حق إعادة النشر."},
  {title:"محمود عبد الحكم — النحل والطارق",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورتي النحل والطارق، مع تعليق من إمام مسجد السيدة زينب وفق وصف الأرشيف.",href:"https://misrquran.gov.eg/episodedetails/20363202-10d7-4229-8e97-63184c560ecb",note:"لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل."},
  {title:"علي حجاج السويسي — سورة إبراهيم",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة مسجلة من مسجد السلطان أبو العلا بحي بولاق في القاهرة، مع بيانات تعليق موثقة في صفحة الحلقة.",href:"https://misrquran.gov.eg/episodedetails/dcdab95b-b32d-47a8-95f7-85c69d411560",note:"لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"علي حجاج السويسي — الفرقان والعلق والقدر",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية موصوفة باسم القارئ وتحدد سور الفرقان والعلق والقدر.",href:"https://misrquran.gov.eg/episodedetails/82aa5033-a8ef-4b1b-bb56-103a9fac1318",note:"صفحة أرشيفية للتوثيق؛ لا تعني إتاحة إعادة استضافة التسجيل."},
  {title:"علي حجاج السويسي — النور وقصار السور",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورة النور وقصار سور القرآن الكريم، مسجلة في مسجد حسن الأنور بحسب وصف الإذاعة.",href:"https://misrquran.gov.eg/episodedetails/4d1b8168-e991-4dda-8621-a85c60da7adb",note:"لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل."},
  {title:"راغب مصطفى غلوش — الإسراء والحاقة والبلد",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سور الإسراء والحاقة والبلد، ويذكر الأرشيف أنها سُجلت في جمهورية إيران.",href:"https://misrquran.gov.eg/episodedetails/c81241d4-f297-4589-b50a-f4dbe7989524",note:"لم يُفحص الملف صوتيًا ولم يُتحقق من حق إعادة استخدامه."},
  {title:"راغب مصطفى غلوش — القمر والرحمن",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة إذاعية محددة من سورتي القمر والرحمن.",href:"https://misrquran.gov.eg/episodedetails/b0a93e04-ddfb-4b71-be74-0bd5a8b71951",note:"صفحة الحلقة مرجع توثيقي وليست ترخيصًا لإعادة النشر."},
  {title:"راغب مصطفى غلوش — الأحزاب وقصار السور (سوريا ١٩٦٩)",type:"سهرة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية من سورة الأحزاب وقصار السور، ويذكر وصف الإذاعة أنها سُجلت في سوريا عام ١٩٦٩.",href:"https://misrquran.gov.eg/episodedetails/4c55aa50-debb-4ae6-a225-627327324012",note:"لم يُفحص الملف صوتيًا أو تُراجع حقوق تنزيله وإعادة استخدامه."},
  {title:"محمد عبد العزيز حصان — سورة يونس",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورة يونس مسجلة من مسجد سيدي أحمد البدوي، وفق وصف صفحة الإذاعة.",href:"https://misrquran.gov.eg/episodedetails/d5279e1b-1a6f-4bd6-aebe-ec450a08802d",note:"لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل."},
  {title:"محمد عبد العزيز حصان — سهرة من سورة يوسف",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية مسماة للقارئ من سورة يوسف في أرشيف الإذاعة.",href:"https://misrquran.gov.eg/episodedetails/d059ed16-a302-4df3-86f1-316bc047be55",note:"صفحة الحلقة لا تثبت حق إعادة استضافة الملف."},
  {title:"محمد عبد العزيز حصان — سهرة من سورة آل عمران",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية من سورة آل عمران موثقة بعنوان مستقل في أرشيف الإذاعة.",href:"https://misrquran.gov.eg/episodedetails/ed82e26e-7635-4707-a06a-c2881a783ea0",note:"لم يُفحص الصوت أو الترخيص أو إمكانية التنزيل."},
  {title:"محمود علي البنا — الإسراء (من أول السورة إلى الآية ٢٤)",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة نادرة محددة للقارئ محمود علي البنا من أول سورة الإسراء حتى الآية ٢٤.",href:"https://misrquran.gov.eg/episodedetails/9e9e9767-b2f8-4b03-8686-ffc6d21218f2",note:"لم يُفحص الملف صوتيًا ولم تُراجع حقوق تنزيله أو إعادة استخدامه."},
  {title:"محمد صديق المنشاوي — السجدة والعلق",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة نادرة من أول سورة السجدة حتى الآية ١٩، ومن أول سورة العلق حتى الآية ٨.",href:"https://misrquran.gov.eg/episodedetails/aa3063a2-8e00-4e87-a689-ea3235715e2e",note:"لم يُفحص الملف صوتيًا ولم تُراجع حقوق تنزيله أو إعادة استخدامه."},
  {title:"كامل يوسف البهتيمي — سورة الإسراء (حتى الآية ٢٤)",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة نادرة من أول سورة الإسراء حتى الآية ٢٤، بعنوان مستقل في الأرشيف الرسمي.",href:"https://misrquran.gov.eg/episodedetails/d3eedf4c-face-495c-8d77-d103e249cf5b",note:"لم يُفحص الملف صوتيًا ولم تُراجع حقوق تنزيله أو إعادة استخدامه."},
  {title:"محمد عبد الوهاب الطنطاوي — النمل والانشقاق",type:"سهرة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية مع القارئ الشيخ محمد عبد الوهاب الطنطاوي، وماتيسر من سورتي النمل والانشقاق، وفق عنوان صفحة الأرشيف.",href:"https://misrquran.gov.eg/episodedetails/f9260c27-dc57-4488-a29d-c9f2655bcb7e",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"محمد عبد الوهاب الطنطاوي — سورة إبراهيم",type:"تلاوة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة قرآنية من سورة إبراهيم بصوت الشيخ محمد عبد الوهاب الطنطاوي، وفق عنوان صفحة الأرشيف الرسمي.",href:"https://misrquran.gov.eg/episodedetails/a2e39dc3-3472-4db5-ad17-03e14cd1c8b7",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — آل عمران والبلد والشمس",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"من سورة آل عمران من الآية ٩٥ حتى الآية ١١٠، ثم سورتي البلد والشمس.",href:"https://misrquran.gov.eg/episodedetails/511480f7-53be-4390-a00e-b497fcb27e5d",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — آل عمران وقصار السور",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورة آل عمران وقصار سور القرآن الكريم، مع تعليق الشيخ محمد الغزالي بحسب وصف الأرشيف.",href:"https://misrquran.gov.eg/episodedetails/8661c5ea-a3a8-4059-9f55-ed5d2dc65022",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — سورة إبراهيم",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورة إبراهيم مسجلة في مسجد السيدة زينب رضي الله عنها وفق وصف صفحة الأرشيف.",href:"https://misrquran.gov.eg/episodedetails/dce4c5b9-d923-4594-902f-b68017890a10",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — الحجرات وق",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من سورتي الحجرات وق، مع تعليق الشيخ إسماعيل صادق العدوي وفق وصف الأرشيف.",href:"https://misrquran.gov.eg/episodedetails/4923968c-66fb-4162-a217-2c9038d85755",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — البقرة وقصار السور (المسجد الأقصى)",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية من سورة البقرة وقصار السور، يذكر الأرشيف أنها سُجلت من المسجد الأقصى.",href:"https://misrquran.gov.eg/episodedetails/6c0d7fea-d594-4166-adf1-cf6c240672e6",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"مصطفى إسماعيل — القمر والرحمن والبلد والشمس",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"سهرة قرآنية من سور القمر والرحمن والبلد والشمس.",href:"https://misrquran.gov.eg/episodedetails/f8ead001-050c-4d2c-aefb-16df20b85120",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."},
  {title:"راغب مصطفى غلوش — ختام البقرة وأول آل عمران",type:"حلقة محددة في أرشيف إذاعة القرآن الكريم",description:"تلاوة من ختام سورة البقرة وأول سورة آل عمران، مع تعليق الشيخ أحمد عبد الجواد الدومي من علماء الأزهر الشريف.",href:"https://misrquran.gov.eg/episodedetails/7007c33c-0f41-4cea-a699-525c170093fa",note:"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه."}
  {"title":"إبراهيم عبد الفتاح الشعشاعي — سورة إبراهيم","type":"حلقة محددة في أرشيف إذاعة القرآن الكريم","description":"تلاوة إذاعية من سورة إبراهيم باسم القارئ إبراهيم عبد الفتاح الشعشاعي، مع تعليق مذكور في وصف صفحة الأرشيف.","href":"https://misrquran.gov.eg/episodedetails/2cba9da8-e5bc-453e-a859-259e77155bc3","note":"صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من شروط تنزيله أو إعادة استخدامه."},
  {"title":"إبراهيم عبد الفتاح الشعشاعي — الفتح وقصار السور","type":"حلقة محددة في أرشيف إذاعة القرآن الكريم","description":"تلاوة من سورة الفتح وقصار السور للقارئ إبراهيم عبد الفتاح الشعشاعي، موثقة بعنوان مستقل في أرشيف الإذاعة.","href":"https://misrquran.gov.eg/episodedetails/774ef8f7-3725-4a80-ba54-0f0c721a3774","note":"صفحة أرشيف رسمية؛ لا تثبت بذاتها حق تنزيل الملف أو إعادة استضافته."},
  {"title":"كامل يوسف البهتيمي — سورة يوسف","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"من أول سورة يوسف حتى الآية ٢٩.","href":"https://misrquran.gov.eg/episodedetails/94507759-cb0e-4a48-8e87-4ffff43083b9","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  {"title":"كامل يوسف البهتيمي — الفرقان والقيامة","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"من الآية ٥٨ من سورة الفرقان حتى ختامها، ثم أول سورة القيامة حتى الآية ٣٥.","href":"https://misrquran.gov.eg/episodedetails/d72f343a-e069-44ae-bd3a-18ece9b1ae04","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  {"title":"كامل يوسف البهتيمي — سورة آل عمران","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"من الآية ١٥ حتى الآية ٣٤.","href":"https://misrquran.gov.eg/episodedetails/b6f43d32-b614-404d-a20e-0845a3e61c5a","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  {"title":"كامل يوسف البهتيمي — سورة الرعد","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"من أول سورة الرعد حتى منتصف الآية ١٨.","href":"https://misrquran.gov.eg/episodedetails/82d93c23-400c-4c2d-9e30-fe8dc6f0c6ea","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  {"title":"كامل يوسف البهتيمي — سورة فصلت","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"من الآية ٣٠ حتى الآية ٤٦.","href":"https://misrquran.gov.eg/episodedetails/0af0283e-2657-4b52-b145-c068213cb553","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  {"title":"كامل يوسف البهتيمي — سورة البقرة","type":"تلاوة نادرة محددة — أرشيف إذاعة القرآن الكريم","description":"تسجيل من مسجد الحسين رضي الله عنه.","href":"https://misrquran.gov.eg/episodedetails/ae0d5187-b5f6-4238-9ccf-eace3416e6f4","note":"صفحة الأرشيف توثق العنوان والوصف فقط؛ لم يُفحص الملف صوتيًا ولم تُتحقق حقوق تنزيله أو إعادة استخدامه."},
  { title: "إبراهيم عبد الفتاح الشعشاعي — سورة التوبة", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "تلاوة من سورة التوبة سُجلت من مسجد الإمام الحسين رضي الله عنه، مع تعليق إذاعي وفق وصف الأرشيف.", href: "https://misrquran.gov.eg/episodedetails/336ee864-1052-47d6-81ef-336968037433", note: "صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه." },
  { title: "إبراهيم عبد الفتاح الشعشاعي — الفتح وقصار السور (تسجيل آخر)", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "تلاوة من سورة الفتح وقصار السور، يذكر وصف الأرشيف أنها سُجلت من مسجد الحسين رضي الله عنه.", href: "https://misrquran.gov.eg/episodedetails/25cccc8d-4217-49cf-9d5e-edc7caa0ea1e", note: "صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه." },
  { title: "إبراهيم عبد الفتاح الشعشاعي — ختام سورة الفتح وقصار السور", type: "حلقة محددة في أرشيف إذاعة القرآن الكريم", description: "تلاوة ختامًا لسورة الفتح وقصار سور القرآن الكريم، مع تعليق إذاعي بحسب عنوان صفحة الأرشيف.", href: "https://misrquran.gov.eg/episodedetails/1e2c38c0-dcda-4707-b3e1-3be767a01096", note: "صفحة أرشيف رسمية؛ لم يُفحص الملف صوتيًا ولم يُتحقق من حق تنزيله أو إعادة استخدامه." },

  { title: "سهرة مع القرآن — أرشيف إذاعة القرآن الكريم", type: "مجموعة برامج رسمية للتلاوات التراثية", description: "مجموعة تلاوات سُجلت في الخمسينيات والستينيات وما بعدها، ومن محافظات ومساجد مختلفة، وفق وصف البرنامج الرسمي.", href: "https://misrquran.gov.eg/programmes/details/3676750a-e93c-4a00-b966-46225b81aef4", note: "بوابة مجموعة رسمية للاستكشاف والفهرسة؛ تُضاف كل حلقة منفردة بعد التحقق من عنوانها ومحتواها، ولا يُفترض السماح بتنزيلها أو إعادة استضافتها." },
  { title: "روائع التلاوات — أرشيف إذاعة القرآن الكريم", type: "مجموعة رسمية للتلاوات النادرة", description: "بوابة برنامج رسمي يجمع تسجيلات نادرة لكبار القراء من مصر والعالم الإسلامي.", href: "https://misrquran.gov.eg/programmes/details/76e6d5a6-559a-4182-828e-4ec0c02019de", note: "بوابة مجموعة رسمية للاستكشاف والفهرسة؛ تُضاف كل حلقة منفردة بعد التحقق من عنوانها ومحتواها، ولا يُفترض السماح بتنزيلها أو إعادة استضافتها." },
  { title: "روائع الابتهالات — أرشيف إذاعة القرآن الكريم", type: "مجموعة رسمية للابتهالات والتواشيح", description: "مواد تراثية وحديثة من الابتهالات والتواشيح التي أذيعت عبر الإذاعات الخارجية لصلاة الفجر والتسجيلات الإذاعية.", href: "https://misrquran.gov.eg/programmes/details/9381eec0-108d-4aff-8788-86319db40f53", note: "بوابة مجموعة رسمية للاستكشاف والفهرسة؛ تُضاف كل حلقة منفردة بعد التحقق من عنوانها ومحتواها، ولا يُفترض السماح بتنزيلها أو إعادة استضافتها." },
  { title: "روائع البرامج — أرشيف إذاعة القرآن الكريم", type: "مجموعة رسمية للبرامج الإذاعية", description: "مجموعة من البرامج التراثية والحديثة التي أذيعت عبر إذاعة القرآن الكريم.", href: "https://misrquran.gov.eg/programmes/details/6d7063c2-4670-42c1-8e88-860cbbebe3f5", note: "بوابة مجموعة رسمية للاستكشاف والفهرسة؛ تُضاف كل حلقة منفردة بعد التحقق من عنوانها ومحتواها، ولا يُفترض السماح بتنزيلها أو إعادة استضافتها." },
  { title: "من تسجيلاتنا الخارجية — أرشيف إذاعة القرآن الكريم", type: "مجموعة رسمية للتسجيلات الخارجية واللقاءات", description: "برنامج تراثي يضم تسجيلات لكبار القراء ولقاءات مع علماء ومتحدثين، وفق وصف الإذاعة.", href: "https://misrquran.gov.eg/programmes/details/ad0f1bf2-2e26-4b98-925d-67cf0a6705da", note: "بوابة مجموعة رسمية للاستكشاف والفهرسة؛ تُضاف كل حلقة منفردة بعد التحقق من عنوانها ومحتواها، ولا يُفترض السماح بتنزيلها أو إعادة استضافتها." },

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


export function LegacyAdhanSources() {
  return <section aria-labelledby="legacy-adhan-sources" className="space-y-3">
    <div>
      <h2 id="legacy-adhan-sources" className="font-display text-2xl">أصوات الأذان التراثية</h2>
      <p className="mt-1 text-sm text-muted-foreground">تسجيلات أذان موثقة بروابط أرشيفية مستقلة عن مكتبة التلاوات.</p>
    </div>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ عبد العظيم زاهر</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة صوتية مستقلة في أرشيف إذاعة القرآن الكريم. تُعرض كرابط استماع خارجي؛ ولا يعني وجودها السماح بتنزيل الملف أو إعادة استضافته.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/52c03c0d-4904-46c0-a6ae-ba2e569de555" target="_blank" rel="noopener noreferrer">فتح تسجيل الأذان في الأرشيف الرسمي</a>
    </article>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمود حسين منصور</h3>
      <p className="text-sm leading-6 text-muted-foreground">تسجيل أذان مستقل من أرشيف إذاعة القرآن الكريم.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/f9e7e6bb-87b6-40e7-99a8-2c1e3b0059d6" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">الأذان بصوت الشيخ عبد الرحيم دويدار</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيفية تسمي الشيخ عبد الرحيم دويدار صراحة في عنوان التسجيل.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/a1bc4f40-f0b4-472e-8c80-eb9615c44350" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — الشيخ الطوخي</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة إذاعية تجمع ابتهالًا وأذان الفجر؛ يوجد اختلاف في اسم الشيخ بين عنوان الصفحة ووصفها، لذا يلزم التثبت قبل تثبيت النسبة.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/e93c6741-4eea-44fe-a9e5-151bb74ff3e3" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ سيد النقشبندي</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان بصوت الشيخ سيد النقشبندي. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/ae587b62-9cdb-4ced-9808-3d44ebea3b71" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمد عبد العزيز الحصان</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ محمد عبد العزيز الحصان. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/1b039167-703b-42a0-b58f-8d6a1971a39b" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ كامل يوسف البهتيمي</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ كامل يوسف البهتيمي. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/fe0798b5-1719-4573-8b79-7a88a21693bc" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمد صديق المنشاوي</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ محمد صديق المنشاوي. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/5cdeb169-d24b-4e22-aae2-0d84891c036c" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ عبد الواحد زكي راضي</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ عبد الواحد زكي راضي. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/ac738234-876f-4d51-97f1-afbabedd7b9e" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ أحمد محمد عامر</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ أحمد محمد عامر. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/76574b21-371c-4b61-a7f6-52ccd2cb0d0e" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمد أحمد بسيوني</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ محمد أحمد بسيوني. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/2956716a-0489-4009-95f7-e31f7aad9e10" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمود عبد الحكم</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ محمود عبد الحكم. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/18de562c-e843-496b-a066-4ae958ff019a" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمود محمد الخشت</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة أرشيف مستقلة بعنوان أذان الشيخ محمود محمد الخشت. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/49f6f650-ad42-47d0-bea7-848218c31025" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">مادة تجمع الابتهال والأذان</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — الشيخ محمد عمران</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع ابتهالًا وأذان الفجر، وعنوان الصفحة ينسبها إلى الشيخ محمد عمران. يُعرض كرابط أرشيفي خارجي؛ لم يتم تنزيل الملف أو فحص حقوق إعادة استخدامه.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/9e19953e-9c8e-4743-a3c4-dce7d895478f" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ أحمد نعينع</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/8683c93e-a0d7-4cbc-9f73-7a5f8dd270c2" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ عبد الوارث عبد العزيز الإمام</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/788591d2-297a-470f-ac95-3621d1f94e04" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمود علي البنا</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/9d33098e-8d45-47de-86fc-d424d33ba55c" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمد أحمد شبيب</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/35cd0f8e-a29b-4d41-93a1-f9123a097206" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمود خليل الحصري</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/ee711ded-915f-41a8-a414-69a0b210810d" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ مصطفى إسماعيل</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/5d15b162-5dfe-4b55-9217-4f20d26ccc12" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ محمد رفعت</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/04ddfe19-a6ea-4611-9b29-5227bc6c8077" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">تسجيل أذان — أرشيف رسمي</p>
      <h3 className="font-medium">أذان الشيخ شعبان عبد العزيز الصياد</h3>
      <p className="text-sm leading-6 text-muted-foreground">صفحة مستقلة بعنوان أذان الفجر أو أذان الشيخ في أرشيف إذاعة القرآن الكريم. لم يُفحص الملف صوتيًا ولم تُراجع حقوق التنزيل وإعادة الاستخدام.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/audio-details/5d323ea4-d6d9-4eb6-9e50-8dbdc28cbf87" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — سيد عطية ندا</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/921b6311-2df2-40f3-990d-559a75f08e2a" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — إبراهيم الإسكندراني</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/d29da2e8-1018-485f-940c-194a9e87e582" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — محمدي عمار</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/bdd7cf60-e51e-466b-b7e7-3b13690c149a" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — محمد الطوخي — تسجيل آخر</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/80cc5a93-5a01-4180-9706-dd44a23d3f06" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — محمد الطوخي — تسجيل ثالث</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/363d09c1-9af6-40c6-a6c0-18fdfa47a528" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">ابتهال وأذان — مادة إذاعية</p>
      <h3 className="font-medium">ابتهال وأذان الفجر — محمد الطوخي — تسجيل رابع</h3>
      <p className="text-sm leading-6 text-muted-foreground">مادة إذاعية تجمع الابتهال وأذان الفجر؛ صُنفت منفصلة عن تسجيلات الأذان المستقلة. لا تُعامل كملف أذان خالص.</p>
      <a className="inline-flex underline underline-offset-4" href="https://misrquran.gov.eg/episodedetails/30a9837e-cce0-44a6-836f-5861deb3ae90" target="_blank" rel="noopener noreferrer">فتح التسجيل في الأرشيف الرسمي</a>
    </article>
    <article className="space-y-2 rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-primary">فهرس تاريخي خارجي — غير رسمي</p>
      <h3 className="font-medium">أذانات تراثية لعدد من أعلام التلاوة المصرية</h3>
      <p className="text-sm leading-6 text-muted-foreground">يعرض منتدى سماعي مرفقات معنونة بأسماء الشيخ عبد الفتاح الشعشاعي والشيخ أبي العينين شعيشع، إلى جانب أسماء أخرى. أُدرج كرابط بحث تاريخي فقط؛ المنتدى ليس الأرشيف الرسمي، ولم تُراجع سلامة الملفات أو نسبتها أو حقوقها، لذلك لا نوفر تنزيلًا أو تشغيلًا مباشرًا منها داخل سكينة.</p>
      <a className="inline-flex underline underline-offset-4" href="https://www.sama3y.net/forum/showthread.php?t=64659" target="_blank" rel="noopener noreferrer">فتح الفهرس التاريخي الخارجي</a>
    </article>  </section>;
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
    <LegacyAdhanSources />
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
