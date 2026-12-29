import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookMarked, BookOpen, ExternalLink, LibraryBig, Search, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import {
  ADVERTISED_FOUNDATIONAL_VOLUME_TOTAL,
  FOUNDATIONAL_BOOK_CATEGORIES,
  FOUNDATIONAL_ISLAMIC_BOOKS,
} from "@/data/foundational-islamic-books";

type ScholarCollection = {
  name: string;
  description: string;
  catalogueUrl: string;
  catalogueLabel: string;
  sourceType: "official" | "bibliographic";
  books: string[];
  verifiedBookPages?: { title: string; url: string }[];
  sermonCollections?: { title: string; count?: string; url: string; description: string }[];
  writtenMaterials?: { title: string; count?: string; url: string; description: string }[];
  note?: string;
};

const collections: ScholarCollection[] = [
  {
    name: "الشيخ خالد بن محمد الراشد",
    description: "قسم مستقل لخطب الشيخ ومحاضراته الصوتية والمرئية، مع فهرس للمواد المكتوبة والمفرغة دون نسبة كل تفريغ إلى كتاب ألّفه الشيخ.",
    catalogueUrl: "https://khalid-alrashed.com/",
    catalogueLabel: "موقع الشيخ",
    sourceType: "official",
    books: [],
    sermonCollections: [
      {
        title: "المحاضرات الصوتية – الموقع",
        count: "مواد صوتية متعددة",
        url: "https://khalid-alrashed.com/",
        description: "الموقع يعرض موادًا صوتية منها: الصلاة تشتكي، يا أمة محمد، الثبات، لمن كان له قلب، إنما أعظكم بواحدة، متفائلون، يحبهم ويحبونه، مفرق الجماعات، ابن الوليد، ويا رفيق الدرب. تُراجع طبيعة كل تسجيل قبل وسمه خطبة جمعة.",
      },
      {
        title: "أرشيف المحاضرات الصوتية – الموقع القديم",
        count: "فهرس صوتي متعدد الصفحات",
        url: "https://khaled-alrashed.com/cat/3",
        description: "يضم عناوين مثل: أبشروا لقد جاء النصر، ففروا إلى الله، رجال صدقوا ما عاهدوا الله عليه، رفقًا بالقوارير، حقيقة الدنيا، الغفلة، والرحيل. اختلاف كتابة نطاق الموقع لا يثبت وحده أنه المصدر الرسمي؛ يُستخدم كأرشيف مرتبط ويُراجع قبل اعتماد كل مادة.",
      },

      {
        title: "المحاضرات المرئية والمقتطفات",
        url: "https://khaled-alrashed.com/",
        description: "الموقع الآخر يعرض أقسامًا للمرئيات والمقتطفات والإصدارات، ومنها أم عمارة وموقف الأبطال، متزوجة ولكن، وخلق الأمانة. تُعرض باعتبارها إصدارات/مرئيات ولا تُخلط بالخطب الصوتية.",
      },
    ],
    writtenMaterials: [
      {
        title: "دروس الشيخ خالد الراشد – المكتبة الإسلامية",
        count: "80 جزءًا",
        url: "https://books.islam-db.com/book/37421",
        description: "تجميعة نصية لمحاضرات مفرغة وليست إثباتًا لوجود 80 كتابًا مطبوعًا من تأليف الشيخ. من عناوين محتوياتها: قوافل العائدات، لمن كان له قلب، أحوال الغارقين، أصحاب الجنة والنار، الملتقى الجنة، أحوال العابدات، الاستغفار سيد الأذكار، أنين المذنبين، توبة صادقة، رجال الفلوجة، سلاح المؤمنة، غربة صائم، قصة بطل، لبيك اللهم لبيك، يا تارك الصلاة، ويوم الفرار.",
      },
    ],
    note: "لم أعثر في المصادر المتاحة على فهرس رسمي موثوق لكتب مطبوعة من تأليف الشيخ؛ لذلك لم أضع عناوين التفريغات في خانة المؤلفات المطبوعة. المصدر الرسمي الحالي يعرض محاضرات صوتية ومقتطفات مرئية، والمكتبة الإسلامية تصنف التجميعة ضمن «محاضرات مفرغة». لا تنزيل أو إعادة استضافة دون التحقق من الحقوق والإذن.",
  },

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
      "تفسير الربانيين لعموم المسلمين – سورة البقرة",
      "تفسير الربانيين لعموم المسلمين – سورة آل عمران",
      "تفسير الربانيين لعموم المسلمين – سورة النساء",
      "تفسير الربانيين لعموم المسلمين – سورة المائدة",
      "تفسير الربانيين لعموم المسلمين – جزء عم",
      "فقه الدعاء والتعوذات",
      "النور الساري في شرح صحيح البخاري",
      "الصحيح المسند من أحاديث الفتن والملاحم وأشراط الساعة",
      "الصحيح المسند من أحكام النكاح",
      "الصحيح المسند من الأحاديث القدسية",
      "فصول في الصحيح من أبواب الإيمان والتوحيد والمعتقد",
      "ذلكم الله ربكم فاعبدوه",
      "الملائكة المقربون",
      "خطب العام – الأجزاء الأول والثاني والثالث",
      "فتاوى مهمة لنساء الأمة – الجزء الأول",
      "فتاوى مهمة لنساء الأمة – الجزء الثاني",
      "الناسخ والمنسوخ في القرآن الكريم",
    ],
    verifiedBookPages: [
      { title: "تفسير سورة المائدة – تفسير الربانيين", url: "https://mostafaaladwy.com/books/193782/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%B3%D9%88%D8%B1%D8%A9-%D8%A7%D9%84%D9%85%D8%A7%D8%A6%D8%AF%D8%A9-%D9%80-%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D9%86%D9%8A%D9%8A%D9%86/" },
      { title: "تفسير سورة النساء – تفسير الربانيين", url: "https://mostafaaladwy.com/books/193780/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%B3%D9%88%D8%B1%D8%A9-%D8%A7%D9%84%D9%86%D8%B3%D8%A7%D8%A1-%D9%80-%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D9%86%D9%8A%D9%8A%D9%86/" },
      { title: "تفسير الربانيين – سورة البقرة", url: "https://mostafaaladwy.com/books/193773/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D9%86%D9%8A%D9%8A%D9%86-%D9%80-%D8%B3%D9%88%D8%B1%D8%A9-%D8%A7%D9%84%D8%A8%D9%82%D8%B1%D8%A9/" },
      { title: "تفسير الربانيين – سورة آل عمران", url: "https://mostafaaladwy.com/books/193636/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D9%86%D9%8A%D9%8A%D9%86-%D8%B3%D9%88%D8%B1%D8%A9-%D8%A2%D9%84-%D8%B9%D9%85%D8%B1%D8%A7%D9%86/" },
      { title: "تفسير الربانيين – جزء عم", url: "https://mostafaaladwy.com/books/193634/%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B1%D8%A8%D8%A7%D9%86%D9%8A%D9%8A%D9%86-%D8%AC%D8%B2%D8%A1-%D8%B9%D9%85/" },
      { title: "فقه الدعاء والتعوذات", url: "https://mostafaaladwy.com/books/193631/%D9%81%D9%82%D9%87-%D8%A7%D9%84%D8%AF%D8%B9%D8%A7%D8%A1-%D9%88-%D8%A7%D9%84%D8%AA%D8%B9%D9%88%D8%B0%D8%A7%D8%AA-%D8%A8%D9%8A-%D8%AF%D9%8A-%D8%A7%D9%81/" },
      { title: "فتاوى مهمة لنساء الأمة – الجزء الأول", url: "https://mostafaaladwy.com/books/193701/%D9%81%D8%AA%D8%A7%D9%88%D9%89-%D9%85%D9%87%D9%85%D8%A9-%D9%84%D9%86%D8%B3%D8%A7%D8%A1-%D8%A7%D9%84%D8%A3%D9%85%D8%A9-%D8%AC1/" },
      { title: "فتاوى مهمة لنساء الأمة – الجزء الثاني", url: "https://mostafaaladwy.com/books/193703/%D9%81%D8%AA%D8%A7%D9%88%D9%89-%D9%85%D9%87%D9%85%D8%A9-%D9%84%D9%86%D8%B3%D8%A7%D8%A1-%D8%A7%D9%84%D8%A3%D9%85%D8%A9-%D8%AC-2/" },
    ],
    note: "القائمة الموسعة مبنية على عناوين مكتبة الموقع الرسمي وتصنيفاته. أضيفت روابط فردية مباشرة للصفحات التي أمكن فتحها والتحقق من ظهور اسم الشيخ فيها، وبعضها يعرض خيارات التصفح والتنزيل من الموقع نفسه. لم تُحوّل الأجزاء إلى مؤلفات مستقلة بلا بيان، ولم تُدرج كتب لغير الشيخ ظهرت ضمن نتائج المكتبة مثل «إعلام الموقعين» على أنها من تأليفه. إتاحة التنزيل من الموقع لا تعني تلقائيًا السماح لسكينة بنسخ الملف أو إعادة استضافته؛ يلزم إذن مستقل لذلك.",
  },
  {
    name: "الشيخ محمد بن عبد الملك الزغبي",
    description: "قسم مستقل لمؤلفات الشيخ ومحاضراته، مع فصل ما نُسب إليه من تأليف عن الكتب التي قام بتحقيقها، وربط الزائر بموقعه الرسمي ومصادر الفهارس الصوتية والببليوغرافية.",
    catalogueUrl: "https://www.alzoghby.com/",
    catalogueLabel: "الموقع الرسمي للشيخ",
    sourceType: "official",
    sermonCollections: [
      {
        title: "سلسلة خطب الجمعة",
        count: "12 خطبة",
        url: "https://old.way2allah.com/khotab-series-5335.htm",
        description: "فهرس سلسلة الخطب، ويضم عناوين مثل: رحمة النبي وأخلاق الأعداء، نداء إلى الشباب في زمن الفتن، احذر الخاتمة، أزمة أمة، الله يدافع عن أوليائه، وأمة واحدة.",
      },
      {
        title: "الصوتيات والخطب",
        count: "فهرس صوتي: 58 مادة و9 سلاسل",
        url: "https://api.moazinplus.com/lectures?sheikh=mhmd-aabd-almlk-alzghby&type=audio",
        description: "فهرس صوتي عام للشيخ؛ تُراجع كل مادة منفردة لتمييز الخطبة من الدرس والمحاضرة قبل عرضها في تصنيفها النهائي.",
      },
      {
        title: "صوتيات الشيخ – الطريق إلى الله",
        count: "يتضمن قائمة خطب ودروس",
        url: "https://way2allah.com/khotab-audio-69.htm",
        description: "أرشيف صوتي يضم خطبًا ودروسًا، ومنها سلسلة العالم الآخر ومواد في الدعاء والعقيدة.",
      },
      {
        title: "مرئيات قناة الرحمة – الطريق إلى الله",
        count: "سلاسل مرئية متعددة",
        url: "https://site.way2allah.com/channel-2-69.htm",
        description: "أرشيف مرئي يضم سلاسل ومحاضرات وبرامج؛ لا تُصنف جميع مواده على أنها خطب جمعة.",
      },
      {
        title: "مواد الشيخ على منصة مداد",
        count: "27 محاضرة بحسب الفهرس",
        url: "https://midad.com/scholar/42106",
        description: "فهرس إضافي للمحاضرات والمواد العلمية، يستخدم للمقارنة واستكمال البيانات لا لإثبات الحقوق.",
      },
    ],
    books: [
      "صرخة إلى العصاة",
      "الواعظ الصامت",
      "أإله مع الله",
      "الموسوعة الفقهية للأسرة العصرية",
      "أشهر الأحاديث الضعيفة والموضوعة على ألسنة الوعاظ والدعاة",
      "الترشيد والتعريف في حكم العمل بالحديث الضعيف",
      "صحيح أهوال القبور",
      "إبليس إلى المسيح الدجال",
      "الحجاب",
      "الويل لك يا تارك الصلاة",
      "أهوال القبور",
      "100 سؤال وجواب في الجنة والنار",
      "100 سؤال وجواب في كل ما يهم العروسين",
      "تحفة العروس وبدع الأفراح",
      "وصية ميت",
      "الخائفون من الله",
      "رهبان الليل",
      "لطائف العلماء",
      "مناظرات الأئمة",
      "تزكية النفوس",
      "فزع الموت",
      "علامات الساعة",
      "أهوال القيامة",
      "أنيس الصالحين",
      "النساء أكثر أهل النار",
      "صحيح عذاب القبر ونعيمه",
      "قصص الأنبياء للأطفال",
      "صور من حياة الصحابة للأطفال",
      "شهداء الصحابة للأطفال",
      "القبر يتكلم",
      "غسل الميت",
      "الإنصاف فيما بين أنصار السنة ومجمع الإيمان من خلاف",
      "الرد الجسور على من أنكر زيارة النساء للقبور",
      "وقفة الأبناء مع العلماء الأجلاء",
      "مقارنة الأديان حول كلمة التوحيد",
      "حرب اليهود على الله",
      "حرب الغرب على الإسلام والنبي",
      "القرآن يتحدى",
      "موسوعة العقيدة الصحيحة",
      "موسوعة الفقه المبسط",
      "علو الهمة عند النساء",
      "عيش السعداء",
      "القبر: رؤية واقعية من القرآن والسنة النبوية في سؤال وجواب",
      "فقه الوصية وأغرب وصايا الأموات",
    ],
    note: "هذه قائمة ببليوغرافية موسعة وليست حصرًا نهائيًا؛ صفحة نداء الإيمان تنسب إلى الشيخ نحو 85 مؤلفًا وتذكر دور نشر متعددة، بينما قائمة المجلس العلمي وفهارس الكتب مصادر ثانوية قد تختلف في ضبط العناوين والطبعات. لا تُعد الكتب التي حققها الشيخ من تأليفه، ومنها إحياء علوم الدين وتفسير ابن كثير وقصص الأنبياء وبعض كتب ابن القيم؛ ستفهرس لاحقًا في باب التحقيقات العلمية لا المؤلفات. لا يعني ظهور عنوان في فهرس خارجي توفر نسخة رقمية أو الإذن بتنزيلها أو إعادة استضافتها.",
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
  const [bookQuery, setBookQuery] = useState("");
  const [bookCategory, setBookCategory] = useState("الكل");
  const filteredFoundationalBooks = useMemo(() => {
    const query = bookQuery.trim().toLocaleLowerCase("ar");
    return FOUNDATIONAL_ISLAMIC_BOOKS.filter((book) => {
      const categoryMatches = bookCategory === "الكل" || book.category === bookCategory;
      const searchable = `${book.title} ${book.author} ${book.category}`.toLocaleLowerCase("ar");
      return categoryMatches && (!query || searchable.includes(query));
    });
  }, [bookQuery, bookCategory]);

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
            {collection.verifiedBookPages && collection.verifiedBookPages.length > 0 && (
              <div className="mt-4 rounded-xl border border-border/70 p-3">
                <h3 className="text-sm font-semibold text-foreground">صفحات كتب موثقة من الموقع الرسمي</h3>
                <ul className="mt-2 space-y-2 text-sm leading-6">
                  {collection.verifiedBookPages.map((book) => (
                    <li key={book.url}>
                      <a href={book.url} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {book.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
            {collection.writtenMaterials && collection.writtenMaterials.length > 0 && (
              <details className="mt-4 rounded-xl border border-border/70 p-3">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
                  <BookOpen className="size-4" aria-hidden />
                  المواد المكتوبة والمفرغة ({collection.writtenMaterials.length})
                </summary>
                <ul className="mt-3 space-y-3">
                  {collection.writtenMaterials.map((item) => (
                    <li key={item.url} className="text-sm leading-6">
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {item.title}
                      </a>
                      {item.count && <span className="ms-2 text-xs text-muted-foreground">({item.count})</span>}
                      <p className="mt-1 text-muted-foreground">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {collection.sermonCollections && collection.sermonCollections.length > 0 && (
              <details className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-3">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
                  <BookOpen className="size-4" aria-hidden />
                  الخطب والدروس والمحاضرات ({collection.sermonCollections.length} فهارس)
                </summary>
                <ul className="mt-3 space-y-3">
                  {collection.sermonCollections.map((item) => (
                    <li key={item.url} className="text-sm leading-6">
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {item.title}
                      </a>
                      {item.count && <span className="ms-2 text-xs text-muted-foreground">({item.count})</span>}
                      <p className="mt-1 text-muted-foreground">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {collection.note && <p className="mt-3 text-xs leading-6 text-muted-foreground">{collection.note}</p>}
          </article>
        ))}
      </div>

      <section className="space-y-4 rounded-3xl border border-gold/30 bg-card p-5 sm:p-7" aria-labelledby="foundational-books-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="foundational-books-heading" className="font-display text-xl font-semibold text-foreground">المجموعة الأساسية: 23 كتابًا</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              فهرس المجموعة الواردة في طلب إضافة المكتبة؛ مجموع الأجزاء المذكور في الإعلان 50، وليس وصفًا موحدًا لطبعات الكتب الرقمية.
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
            {FOUNDATIONAL_ISLAMIC_BOOKS.length.toLocaleString("ar")} عنوانًا · {ADVERTISED_FOUNDATIONAL_VOLUME_TOTAL.toLocaleString("ar")} مجلدًا بالإعلان
          </span>
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">ابحث في المجموعة الأساسية</span>
          <input
            value={bookQuery}
            onChange={(event) => setBookQuery(event.target.value)}
            placeholder="ابحث باسم الكتاب أو المؤلف أو التخصص…"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {["الكل", ...FOUNDATIONAL_BOOK_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setBookCategory(category)}
              aria-pressed={bookCategory === category}
              className={`rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${bookCategory === category ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}
            >
              {category}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          عرض {filteredFoundationalBooks.length.toLocaleString("ar")} من {FOUNDATIONAL_ISLAMIC_BOOKS.length.toLocaleString("ar")} عنوانًا.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {filteredFoundationalBooks.map((book) => (
            <article key={book.id} className="space-y-2 rounded-2xl border border-border bg-background p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold leading-7 text-foreground">{book.title}</h3>
                  <p className="text-sm text-muted-foreground">{book.author}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-muted px-2 py-1 text-xs text-muted-foreground">
                  {book.advertisedVolumes.toLocaleString("ar")} {book.advertisedVolumes === 1 ? "مجلد" : "مجلدات"}
                </span>
              </div>
              <p className="text-xs text-primary">{book.category}</p>
              {book.sourceUrl ? (
                <a
                  href={book.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {book.sourceLabel ?? "فتح مصدر الكتاب"} <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : (
                <p className="text-xs text-muted-foreground">لم يُثبت بعد رابط مباشر لطبعة مطابقة؛ لا نضع رابطًا تخمينيًا.</p>
              )}
              {book.verificationNote && <p className="text-xs leading-6 text-muted-foreground">{book.verificationNote}</p>}
            </article>
          ))}
        </div>
        <div className="rounded-2xl border border-border bg-muted/40 p-4">
          <h3 className="text-sm font-semibold text-foreground">مصادر البحث والفهرسة</h3>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <a href="https://www.waqfeya.net/" target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">المكتبة الوقفية</a>
            <a href="https://www.islamweb.net/ar/library/" target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">مكتبة إسلام ويب</a>
            <a href="https://islamhouse.com/ar/books/" target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">كتب إسلام هاوس</a>
          </div>
        </div>
      </section>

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
