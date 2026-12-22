export type FoundationalIslamicBook = {
  id: string;
  title: string;
  author: string;
  category: string;
  advertisedVolumes: number;
  sourceUrl?: string;
  sourceLabel?: string;
  verificationNote?: string;
};

export const FOUNDATIONAL_ISLAMIC_BOOKS: FoundationalIslamicBook[] = [
  { id: "al-bidaya-wa-al-nihaya", title: "البداية والنهاية", author: "ابن كثير", category: "السيرة والتاريخ", advertisedVolumes: 8, sourceUrl: "https://www.islamweb.net/ar/library/index.php?ID=7&bk_no=60&idfrom=1&idto=2", sourceLabel: "تصفح الكتاب في إسلام ويب", verificationNote: "النسخة التي يعرضها إسلام ويب 20 جزءًا؛ عدد 8 مجلدات هو عدد الإعلان وليس وصف هذه الطبعة." },
  { id: "sharh-sahih-muslim", title: "شرح صحيح مسلم (المنهاج)", author: "الإمام النووي", category: "الحديث وعلومه", advertisedVolumes: 9, sourceUrl: "https://www.islamweb.net/ar/library/index.php?ID=7&bk_no=60&idfrom=1&idto=2", sourceLabel: "فهرس إسلام ويب", verificationNote: "إسلام ويب يذكر طبعة من 6 أجزاء؛ يختلف عدد الأجزاء باختلاف الطبعات." },
  { id: "zad-al-maad", title: "زاد المعاد في هدي خير العباد", author: "ابن قيم الجوزية", category: "السيرة والفقه", advertisedVolumes: 4, sourceUrl: "https://ibnalqayim.net/book/zad-al-maad", sourceLabel: "مكتبة ابن القيم", verificationNote: "المكتبة تعرض طبعة محققة في 6 مجلدات." },
  { id: "fiqh-four-schools", title: "الفقه على المذاهب الأربعة", author: "عبد الرحمن الجزيري", category: "الفقه", advertisedVolumes: 5, verificationNote: "يلزم تثبيت الناشر والطبعة المطابقة قبل ربط نسخة بعينها." },
  { id: "mukhtasar-tafsir-ibn-kathir", title: "مختصر تفسير القرآن لابن كثير", author: "بيانات المختصر تحتاج إلى تثبيت", category: "التفسير وعلوم القرآن", advertisedVolumes: 3, verificationNote: "عنوان الإعلان مختصر؛ توجد مختصرات متعددة لتفسير ابن كثير، فلا تُنسب نسخة إلى مختصر أو محقق قبل المطابقة." },
  { id: "sahih-al-bukhari", title: "صحيح البخاري", author: "الإمام محمد بن إسماعيل البخاري", category: "الحديث وعلومه", advertisedVolumes: 4, verificationNote: "تختلف الطبعات وعدد المجلدات؛ يجب اختيار طبعة محققة محددة." },
  { id: "al-raheeq-al-makhtum", title: "الرحيق المختوم", author: "صفي الرحمن المباركفوري", category: "السيرة النبوية", advertisedVolumes: 1, verificationNote: "تُستكمل بيانات الناشر والطبعة قبل إتاحة نسخة رقمية." },
  { id: "qisas-al-anbiya", title: "قصص الأنبياء", author: "ابن كثير", category: "السيرة والقصص", advertisedVolumes: 1, sourceUrl: "https://quranpedia.app/books/b932/index.html", sourceLabel: "قراءة الكتاب في الموسوعة القرآنية", verificationNote: "المصدر يعرض النص في جزأين؛ وهو ليس بالضرورة مطابقًا لتجليد المجلد الواحد في الإعلان." },
  { id: "al-tibb-al-nabawi", title: "الطب النبوي", author: "تعيين المؤلف والنسخة مطلوب", category: "الطب والتراث", advertisedVolumes: 1, verificationNote: "يوجد كتاب بهذا العنوان لابن قيم الجوزية وآخرون؛ لا يمكن حسم المقصود من العنوان وحده." },
  { id: "al-daa-wa-al-dawaa", title: "الداء والدواء (الجواب الكافي)", author: "ابن قيم الجوزية", category: "تزكية النفس", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والتحقيق وحقوق النسخة قبل التنزيل." },
  { id: "al-kabaer", title: "الكبائر", author: "الإمام الذهبي", category: "الأخلاق والرقائق", advertisedVolumes: 1, verificationNote: "توجد طبعات وتحقيقات متعددة؛ يجب تثبيت بيانات النسخة." },
  { id: "al-arbaeen-al-nawawiya", title: "الأربعون النووية", author: "الإمام النووي", category: "الحديث وعلومه", advertisedVolumes: 1, verificationNote: "تُستكمل بيانات الطبعة والشرح إن وجد؛ المتن وحده يختلف عن الشروح." },
  { id: "al-fawaed", title: "الفوائد", author: "ابن قيم الجوزية", category: "تزكية النفس", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والتحقيق قبل ربط ملف محدد." },
  { id: "sharh-hilyat-talib-al-ilm", title: "شرح حلية طالب العلم", author: "أصل الكتاب لبكر أبو زيد؛ الشارح غير محدد", category: "طلب العلم", advertisedVolumes: 1, verificationNote: "يجب تحديد اسم الشارح؛ فالعنوان يشير إلى شرح وليس إلى أصل الكتاب فقط." },
  { id: "al-tibyan-fi-adab-hamalat-al-quran", title: "التبيان في آداب حملة القرآن", author: "الإمام النووي", category: "القرآن وعلومه", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة وحقوق النسخة قبل توفير ملف داخل التطبيق." },
  { id: "two-hundred-aqida-questions", title: "200 سؤال وجواب في العقيدة", author: "المؤلف غير محدد في الإعلان", category: "العقيدة", advertisedVolumes: 1, verificationNote: "لا يُفترض أنه كتاب أعلام السنة المنشورة للحكمي دون مطابقة العنوان والغلاف." },
  { id: "kashf-al-shubuhat", title: "كشف الشبهات", author: "محمد بن عبد الوهاب", category: "العقيدة والتوحيد", advertisedVolumes: 1, verificationNote: "توجد شروح وطبعات متعددة؛ يلزم تحديد هل المقصود المتن أم شرح بعينه." },
  { id: "riyad-al-salihin", title: "رياض الصالحين", author: "الإمام النووي", category: "الحديث والأخلاق", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والتحقيق؛ لا تخلط النسخة المشروحة بالمتن." },
  { id: "al-wabil-al-sayyib", title: "الوابل الصيب من الكلم الطيب", author: "ابن قيم الجوزية", category: "الأذكار وتزكية النفس", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والتحقيق قبل اعتماد نسخة رقمية." },
  { id: "minhaj-al-muslim", title: "منهاج المسلم", author: "أبو بكر الجزائري", category: "الفقه والآداب", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والناشر وحقوق النسخة." },
  { id: "usul-al-iman", title: "أصول الإيمان", author: "العنوان يحتاج إلى تحديد المؤلف والطبعة", category: "العقيدة", advertisedVolumes: 1, verificationNote: "توجد مؤلفات متعددة بهذا الاسم؛ لا يُعتمد كتاب بعينه قبل المطابقة." },
  { id: "al-tuhfa-al-saniya", title: "التحفة السنية بشرح المقدمة الآجرومية", author: "محمد محيي الدين عبد الحميد", category: "اللغة العربية", advertisedVolumes: 1, verificationNote: "يُثبت العنوان الكامل والطبعة؛ هذا هو الكتاب النحوي المعروف بهذا الاسم." },
  { id: "al-naba-al-azeem", title: "النبأ العظيم", author: "محمد عبد الله دراز", category: "التفسير وعلوم القرآن", advertisedVolumes: 1, verificationNote: "تُراجع الطبعة والناشر قبل توفير نسخة رقمية." }
];

export const FOUNDATIONAL_BOOK_CATEGORIES = [
  ...new Set(FOUNDATIONAL_ISLAMIC_BOOKS.map((book) => book.category)),
];

export const ADVERTISED_FOUNDATIONAL_VOLUME_TOTAL = FOUNDATIONAL_ISLAMIC_BOOKS.reduce(
  (total, book) => total + book.advertisedVolumes,
  0,
);
