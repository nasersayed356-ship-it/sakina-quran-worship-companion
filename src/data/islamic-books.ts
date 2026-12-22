export type IslamicBook = {
  id: string;
  title: string;
  author: string;
  category: string;
  volumes: number;
  sourceUrl?: string;
  sourceName?: string;
  sourceNote?: string;
};

export const ISLAMIC_BOOKS: IslamicBook[] = [
  {
    "id": "bidaya",
    "title": "البداية والنهاية",
    "author": "ابن كثير",
    "category": "السيرة والتاريخ",
    "volumes": 8,
    "sourceUrl": "https://www.islamweb.net/ar/library/index.php?ID=7&bk_no=60&idfrom=1&idto=2",
    "sourceName": "إسلام ويب",
    "sourceNote": "توجد نسخة للتصفح؛ عدد أجزائها في هذا المصدر 20 جزءًا، وليس 8."
  },
  {
    "id": "sharh-muslim",
    "title": "شرح صحيح مسلم (المنهاج)",
    "author": "الإمام النووي",
    "category": "الحديث وعلومه",
    "volumes": 9,
    "sourceUrl": "https://www.waqfeya.net/books/المنهاج-في-شرح-صحيح-مسلم-بن-الحجاج-صحيح-مسلم-بشرح-النووي-ط-المصرية-القديمة-b7b7a03127aa47649b524930316e1aca",
    "sourceName": "المكتبة الوقفية",
    "sourceNote": "النسخة المفهرسة المعثور عليها 18 مجلدًا."
  },
  {
    "id": "zad-almaad",
    "title": "زاد المعاد في هدي خير العباد",
    "author": "ابن قيم الجوزية",
    "category": "السيرة والفقه",
    "volumes": 4,
    "sourceUrl": "https://www.waqfeya.net/books/زاد-المعاد-في-هدي-خير-العباد-ط-مجمع-الفقه-0b52d97a4b7a4278a38b096047b54696",
    "sourceName": "المكتبة الوقفية",
    "sourceNote": "النسخة المعثور عليها 6 مجلدات."
  },
  {
    "id": "fiqh-four",
    "title": "الفقه على المذاهب الأربعة",
    "author": "عبد الرحمن الجزيري",
    "category": "الفقه",
    "volumes": 5,
    "sourceUrl": "https://waqfeya.net/books/الفقه-على-المذاهب-الأربعة-dfffeea2ad1d4e7b8a21a7fa184a9d9e",
    "sourceName": "المكتبة الوقفية",
    "sourceNote": "نسخة من 5 مجلدات."
  },
  {
    "id": "mukhtasar-tafsir",
    "title": "مختصر تفسير القرآن العظيم (عمدة التفسير)",
    "author": "أحمد شاكر اختصارًا عن ابن كثير",
    "category": "التفسير وعلوم القرآن",
    "volumes": 3,
    "sourceUrl": "https://islamhouse.com/ar/books/141382/",
    "sourceName": "إسلام هاوس",
    "sourceNote": "ثلاثة ملفات PDF تغطي القرآن كاملًا."
  },
  {
    "id": "bukhari",
    "title": "صحيح البخاري",
    "author": "الإمام البخاري",
    "category": "الحديث وعلومه",
    "volumes": 4,
    "sourceUrl": "https://waqfeya.net/books/صحيح-البخاري-ط-السلفية-ت-عبد-الباقي-d7bfad7116c3429499439b8ac07a6d8c",
    "sourceName": "المكتبة الوقفية",
    "sourceNote": "نسخة من 4 مجلدات."
  },
  {
    "id": "raheeq",
    "title": "الرحيق المختوم",
    "author": "صفي الرحمن المباركفوري",
    "category": "السيرة النبوية",
    "volumes": 1,
    "sourceUrl": "https://waqfeya.net/books/الرحيق-المختوم-ط-أوقاف-قطر/d3f363f40b0d4fd7a312ef833ed5f93e",
    "sourceName": "المكتبة الوقفية"
  },
  {
    "id": "qisas",
    "title": "قصص الأنبياء",
    "author": "ابن كثير",
    "category": "السيرة والقصص",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/2430",
    "sourceName": "إسلام هاوس"
  },
  {
    "id": "tibb",
    "title": "الطب النبوي",
    "author": "الذهبي",
    "category": "الطب والتراث",
    "volumes": 1,
    "sourceUrl": "https://waqfeya.net/books/الطب-النبوي/2c511bd826b3491cbeac0b31cecff73a",
    "sourceName": "المكتبة الوقفية",
    "sourceNote": "النسخة المعثور عليها للذهبي؛ يجب التحقق من مطابقتها للمقصود في الإعلان."
  },
  {
    "id": "daa-wa-dawa",
    "title": "الداء والدواء",
    "author": "ابن قيم الجوزية",
    "category": "تزكية النفس",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/265625",
    "sourceName": "إسلام هاوس",
    "sourceNote": "نسخة PDF مع بيانات مراجعة وناشر موضحة في المصدر."
  },
  {
    "id": "kabaer",
    "title": "الكبائر",
    "author": "الذهبي",
    "category": "الأخلاق والرقائق",
    "volumes": 1,
    "sourceUrl": "https://www.waqfeya.net/books/الكبائر-ت-مشهور-0033bcaf95a0471aabeb122cf6371063",
    "sourceName": "المكتبة الوقفية"
  },
  {
    "id": "arbaeen",
    "title": "الأربعون النووية",
    "author": "الإمام النووي",
    "category": "الحديث وعلومه",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/5271",
    "sourceName": "إسلام هاوس"
  },
  {
    "id": "fawaed",
    "title": "الفوائد",
    "author": "ابن قيم الجوزية",
    "category": "تزكية النفس",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/2841150/",
    "sourceName": "إسلام هاوس"
  },
  {
    "id": "hilya",
    "title": "شرح حلية طالب العلم",
    "author": "الكتاب الأصلي لبكر أبي زيد؛ اسم الشارح والطبعة يحتاجان التحقق",
    "category": "طلب العلم",
    "volumes": 1
  },
  {
    "id": "tibyan",
    "title": "التبيان في آداب حملة القرآن",
    "author": "الإمام النووي",
    "category": "القرآن وعلومه",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/141386/",
    "sourceName": "إسلام هاوس",
    "sourceNote": "المصدر يعرض نسخة إلكترونية CHM؛ لم أتحقق من توفر PDF."
  },
  {
    "id": "aqida-200",
    "title": "200 سؤال وجواب في العقيدة",
    "author": "تحتاج بيانات المؤلف والطبعة إلى التحقق",
    "category": "العقيدة",
    "volumes": 1
  },
  {
    "id": "kashf",
    "title": "كشف الشبهات",
    "author": "محمد بن عبد الوهاب",
    "category": "العقيدة والتوحيد",
    "volumes": 1,
    "sourceUrl": "https://waqfeya.net/books/كشف-الشبهات/3eaeb811c11a415aac26c91ac8940ab6",
    "sourceName": "المكتبة الوقفية"
  },
  {
    "id": "riyad",
    "title": "رياض الصالحين",
    "author": "الإمام النووي",
    "category": "الحديث والأخلاق",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/111275",
    "sourceName": "إسلام هاوس"
  },
  {
    "id": "wabil",
    "title": "الوابل الصيب",
    "author": "ابن قيم الجوزية",
    "category": "الأذكار وتزكية النفس",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/2841143/",
    "sourceName": "إسلام هاوس"
  },
  {
    "id": "minhaj",
    "title": "منهاج المسلم",
    "author": "أبو بكر الجزائري",
    "category": "الفقه والآداب",
    "volumes": 1,
    "sourceUrl": "https://www.waqfeya.net/books/منهاج-المسلم--91fcf5be9b054e689e8797f44e681359",
    "sourceName": "المكتبة الوقفية"
  },
  {
    "id": "usul-iman",
    "title": "أصول الإيمان",
    "author": "تحتاج بيانات المؤلف والطبعة إلى التحقق",
    "category": "العقيدة",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/79521/",
    "sourceName": "إسلام هاوس",
    "sourceNote": "هذا المصدر لكتاب أصول الإيمان في ضوء الكتاب والسنة؛ يلزم تأكيد أنه المقصود بالعنوان الوارد في القائمة."
  },
  {
    "id": "tuhfa-saniya",
    "title": "التحفة السنية بشرح المقدمة الآجرومية",
    "author": "محمد محيي الدين عبد الحميد",
    "category": "اللغة العربية",
    "volumes": 1,
    "sourceUrl": "https://www.waqfeya.net/books/التحفة-السنية-بشرح-المقدمة-الآجرومية-طأوقاف-قطر-0f3fdf7b86c04eaa81d643c57d941734",
    "sourceName": "المكتبة الوقفية"
  },
  {
    "id": "naba-azeem",
    "title": "النبأ العظيم",
    "author": "محمد عبد الله دراز",
    "category": "التفسير وعلوم القرآن",
    "volumes": 1,
    "sourceUrl": "https://islamhouse.com/ar/books/2824462/",
    "sourceName": "إسلام هاوس"
  }
];

export const BOOK_CATEGORIES = [...new Set(ISLAMIC_BOOKS.map((book) => book.category))];
