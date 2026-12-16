import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookMarked, BookOpen, ExternalLink, GitBranch, HeartHandshake, Library, ScrollText, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";

type StudyKind = "quran" | "hadith" | "stories" | "tazkiyah" | "qiraat";
type StudyNote = {
  id: string;
  kind: StudyKind;
  title: string;
  center: string;
  branches: string[];
  source: string;
  createdAt: string;
};

const STORAGE_KEY = "sakina:knowledge-study-notes:v1";
const MAX_NOTES = 100;
const MAX_TEXT = 5000;
const QIRAAT_PROGRESS_KEY = "sakina:qiraat-progress:v1";
const QIRAAT_TOPICS = [
  "التعريف بالقراءات العشر ورواتها وطرقها",
  "حرز الأماني (الشاطبية)",
  "الدرة المضية",
  "المقدمة الجزرية",
  "تحفة الأطفال",
  "أصول القراءات",
  "فرش الحروف",
  "الاستعاذة والبسملة",
  "المدود والهمزات",
  "وقف حمزة وهشام على الهمز",
  "الراءات واللامات والإمالة",
  "ياءات الإضافة والزوائد",
] as const;

const sections = [
  {
    id: "quran" as const,
    title: "تدبر القرآن والخرائط الذهنية",
    description: "أنشئ خريطة موضوعية للسورة أو لمقطع تختاره، واربط الفروع بالآيات من المصحف دون نسخ النص القرآني أو تغييره.",
    icon: GitBranch,
    resources: [
      { label: "المصحف والتفسير والإصدارات الرسمية", url: "https://qurancomplex.gov.sa/" },
      { label: "الانتقال إلى مصحف سكينة", internal: "/quran" },
    ],
  },
  {
    id: "hadith" as const,
    title: "الحديث النبوي وشروحه",
    description: "دوّن الفوائد بعد التحقق من نص الحديث وراويه ومصدره وحكم المحدّث وشرح أهل العلم.",
    icon: ScrollText,
    resources: [
      { label: "الموسوعة الحديثية – الدرر السنية", url: "https://dorar.net/hadith" },
      { label: "خدمات API وشروط طلب الوصول", url: "https://dorar.net/api-services/hadith" },
    ],
  },
  {
    id: "stories" as const,
    title: "قصص الأنبياء والسيرة",
    description: "مساحة لتنظيم القصة إلى أحداث ودروس، مع تسجيل مرجع كل معلومة وعدم إضافة تفاصيل لا يثبتها مصدرها.",
    icon: BookMarked,
    resources: [
      { label: "إصدارات مجمع الملك فهد ومصادر علوم القرآن", url: "https://qurancomplex.gov.sa/" },
      { label: "البحث في المصادر الحديثية", url: "https://dorar.net/hadith" },
    ],
  },
  {
    id: "qiraat" as const,
    title: "موسوعة القراءات والمتون",
    description: "مسار متخصص لدراسة القراءات القرآنية وأصولها، مستوحى من الأقسام الظاهرة في التسجيل. لا تُعرض متون أو أوجه أداء غير مراجعة، ولا تُنسب قراءة إلى راوٍ دون توثيق.",
    icon: BookMarked,
    resources: [
      { label: "مصحف ومواد مجمع الملك فهد", url: "https://qurancomplex.gov.sa/" },
      { label: "الانتقال إلى المصحف في سكينة", internal: "/quran" },
    ],
  },
  {
    id: "tazkiyah" as const,
    title: "تزكية النفس والعمل بالعلم",
    description: "حوّل الفائدة الموثقة إلى عمل صغير قابل للمتابعة، مع التمييز بين النص الشرعي والتأمل الشخصي.",
    icon: HeartHandshake,
    resources: [
      { label: "الموسوعة الحديثية – الدرر السنية", url: "https://dorar.net/hadith" },
      { label: "مجمع الملك فهد لطباعة المصحف الشريف", url: "https://qurancomplex.gov.sa/" },
    ],
  },
];

export const Route = createFileRoute("/knowledge")({
  head: () => ({
    meta: [
      { title: "المكتبة والتدبر | سكينة" },
      { name: "description", content: "مساحة منظمة لتدبر القرآن والخرائط الذهنية ودراسة الحديث والقصص وتزكية النفس." },
    ],
  }),
  component: KnowledgePage,
});

function readNotes(): StudyNote[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is StudyNote =>
      typeof item === "object" && item !== null &&
      typeof item.id === "string" &&
      ["quran", "hadith", "stories", "tazkiyah", "qiraat"].includes(item.kind) &&
      typeof item.title === "string" &&
      typeof item.center === "string" &&
      Array.isArray(item.branches) && item.branches.every((branch: unknown) => typeof branch === "string") &&
      typeof item.source === "string" && typeof item.createdAt === "string"
    ).slice(0, MAX_NOTES);
  } catch {
    return [];
  }
}

function KnowledgePage() {
  const [kind, setKind] = useState<StudyKind>("quran");
  const [title, setTitle] = useState("");
  const [center, setCenter] = useState("");
  const [branchesText, setBranchesText] = useState("");
  const [source, setSource] = useState("");
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qiraatProgress, setQiraatProgress] = useState<string[]>([]);

  useEffect(() => {
    setNotes(readNotes());
    try {
      const rawProgress = window.localStorage.getItem(QIRAAT_PROGRESS_KEY);
      const parsed: unknown = rawProgress ? JSON.parse(rawProgress) : [];
      if (Array.isArray(parsed)) {
        setQiraatProgress(parsed.filter((item): item is string =>
          typeof item === "string" && QIRAAT_TOPICS.includes(item as (typeof QIRAAT_TOPICS)[number])
        ));
      }
    } catch {
      setStorageError(true);
    }
    setStorageReady(true);
  }, []);

  const active = sections.find((section) => section.id === kind) ?? sections[0];
  const savedForKind = useMemo(() => notes.filter((note) => note.kind === kind), [notes, kind]);

  function persist(next: StudyNote[]) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setNotes(next);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function saveStudy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanCenter = center.trim();
    const cleanBranches = branchesText.split("\n").map((line) => line.trim()).filter(Boolean);
    const cleanSource = source.trim();
    if (!cleanTitle || !cleanCenter || cleanBranches.length === 0) return;
    if ([cleanTitle, cleanCenter, cleanSource, ...cleanBranches].some((value) => value.length > MAX_TEXT)) return;
    if (editingId) {
      const next = notes.map((note) => note.id === editingId ? {
        ...note, kind, title: cleanTitle, center: cleanCenter,
        branches: cleanBranches, source: cleanSource,
      } : note);
      persist(next);
      setEditingId(null);
    } else {
      if (notes.length >= MAX_NOTES) {
        setStorageError(true);
        return;
      }
      const next: StudyNote[] = [{
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        title: cleanTitle,
        center: cleanCenter,
        branches: cleanBranches,
        source: cleanSource,
        createdAt: new Date().toISOString(),
      }, ...notes];
      persist(next);
    }
    setTitle("");
    setCenter("");
    setBranchesText("");
    setSource("");
  }

  function removeStudy(id: string) {
    persist(notes.filter((note) => note.id !== id));
    if (editingId === id) cancelEdit();
  }

  function startEdit(note: StudyNote) {
    setKind(note.kind);
    setEditingId(note.id);
    setTitle(note.title);
    setCenter(note.center);
    setBranchesText(note.branches.join("\\n"));
    setSource(note.source);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setTitle("");
    setCenter("");
    setBranchesText("");
    setSource("");
  }

  function toggleQiraatTopic(topic: string) {
    const next = qiraatProgress.includes(topic)
      ? qiraatProgress.filter((item) => item !== topic)
      : [...qiraatProgress, topic];
    try {
      window.localStorage.setItem(QIRAAT_PROGRESS_KEY, JSON.stringify(next));
      setQiraatProgress(next);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="المكتبة الإسلامية والتدبر" icon={Library} status="partial"
        description="مساحة دراسة عملية مستوحاة من وسائل التوضيح والخرائط الذهنية، مع إحالة إلى مصادر يمكن مراجعتها." />

      <div className="rounded-2xl border border-gold/40 bg-card p-4 text-sm leading-7 text-muted-foreground">
        <strong className="text-foreground">ضابط المحتوى:</strong> لا يُضاف حديث أو تفسير أو خبر تاريخي إلى مكتبة سكينة باعتباره موثوقًا إلا بعد توثيق النص والمصدر والحكم العلمي وحقوق الاستخدام. ملاحظاتك هنا شخصية ومحفوظة على هذا المتصفح فقط.
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;
          const selected = section.id === kind;
          return (
            <button key={section.id} type="button" onClick={() => setKind(section.id)}
              aria-pressed={selected}
              className={`flex min-h-24 items-start gap-3 rounded-xl border p-4 text-start transition-colors ${selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"}`}>
              <span className="rounded-lg bg-primary p-2 text-gold"><Icon className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">{section.title}</span>
                <span className="mt-1 block text-xs leading-6 text-muted-foreground">{section.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <active.icon className="size-5 text-primary" aria-hidden />
          <h2 className="font-display text-2xl">{active.title}</h2>
        </div>
        <p className="text-sm leading-7 text-muted-foreground">{active.description}</p>
        <div className="flex flex-wrap gap-2">
          {active.resources.map((resource) => "internal" in resource ? (
            <Link key={resource.label} to={resource.internal as "/quran"} className="inline-flex items-center gap-2 rounded-lg border border-primary/30 px-3 py-2 text-sm text-primary hover:bg-primary/5">
              {resource.label}
            </Link>
          ) : (
            <a key={resource.label} href={resource.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-primary hover:bg-muted">
              {resource.label}<ExternalLink className="size-3.5" aria-hidden />
            </a>
          ))}
        </div>
      </section>

      {kind === "qiraat" && (
        <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-primary">مسارات منهج القراءات</h3>
            <span className="text-xs text-muted-foreground">{qiraatProgress.length} من {QIRAAT_TOPICS.length} موضوعًا تمت مراجعته دراسيًا</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="تقدم دراسة القراءات" aria-valuemin={0} aria-valuemax={QIRAAT_TOPICS.length} aria-valuenow={qiraatProgress.length}>
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(qiraatProgress.length / QIRAAT_TOPICS.length) * 100}%` }} />
          </div>
          <ul className="mt-3 grid gap-2 text-sm leading-7 sm:grid-cols-2">
            {QIRAAT_TOPICS.map((topic) => (
              <li key={topic} className="flex items-start gap-2 rounded-lg border border-border p-2">
                <input type="checkbox" checked={qiraatProgress.includes(topic)} onChange={() => toggleQiraatTopic(topic)}
                  aria-label={`تحديد إنجاز موضوع ${topic}`} className="mt-1 size-4 accent-primary" />
                <span>{topic}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-6 text-muted-foreground">هذه عناوين تنظيمية مستخلصة من واجهات الفيديو، وليست متنًا علميًا أو شرحًا معتمدًا. لا تُعد علامة الإنجاز إجازة أو اعتمادًا علميًا. يلزم شيخ أو مختص في القراءات لمراجعة المحتوى والأداء. يُحفظ تقدمك على هذا المتصفح فقط.</p>
        </section>
      )}

      <section className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div>
          <h2 className="font-display text-2xl">{editingId ? "تعديل بطاقة الدراسة" : "إنشاء خريطة أو بطاقة دراسة"}</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">اكتب عنوانًا، ثم الفكرة المركزية، ثم كل فرع في سطر مستقل. يمكنك حفظ مرجع المادة للرجوع إليه.</p>
        </div>
        <form onSubmit={saveStudy} className="space-y-3">
          <label className="block space-y-1 text-sm font-medium">
            عنوان الخريطة أو الدراسة
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5" placeholder="مثال: المحاور الرئيسة لسورة..." />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            الفكرة المركزية
            <textarea value={center} onChange={(event) => setCenter(event.target.value)} maxLength={MAX_TEXT} required rows={2}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5" placeholder="اكتب الفكرة التي تتفرع منها عناصر الدراسة." />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            الفروع (كل فرع في سطر)
            <textarea value={branchesText} onChange={(event) => setBranchesText(event.target.value)} maxLength={MAX_TEXT} required rows={5}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5" placeholder={"المحور الأول\nالمحور الثاني\nالفوائد والتطبيقات"} />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            المصدر أو رابط المرجع (اختياري)
            <input value={source} onChange={(event) => setSource(event.target.value)} maxLength={MAX_TEXT}
              className="w-full rounded-lg border border-input bg-background px-3 py-2.5" placeholder="اسم الكتاب أو رابط المصدر ورقم الصفحة." />
          </label>
          <div className="flex flex-wrap gap-2"><Button type="submit" disabled={!storageReady || !title.trim() || !center.trim() || !branchesText.trim()}>{editingId ? "حفظ التعديلات" : "حفظ الدراسة على هذا الجهاز"}</Button>{editingId && <Button type="button" variant="outline" onClick={cancelEdit}>إلغاء التعديل</Button>}</div>
          {storageError && <p role="alert" className="text-sm text-destructive">تعذّر الحفظ أو وصلت إلى الحد الأقصى. تحقق من مساحة المتصفح ثم حاول مجددًا.</p>}
          <p className="text-xs text-muted-foreground">لا تُرفع هذه الملاحظات إلى خادم ولا تتم مزامنتها بين الأجهزة. احرص على الاحتفاظ بنسخة من ملاحظاتك المهمة.</p>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl">دراساتي المحفوظة</h2>
          <span className="text-xs text-muted-foreground">{savedForKind.length} محفوظ</span>
        </div>
        {!storageReady ? <p className="text-sm text-muted-foreground">جارٍ تحميل ملاحظاتك…</p> :
          savedForKind.length === 0 ? <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">لا توجد دراسات محفوظة في هذا القسم بعد.</p> :
          <div className="space-y-3">
            {savedForKind.map((note) => (
              <article key={note.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{note.title}</h3>
                  <div className="flex shrink-0 gap-1"><Button type="button" variant="outline" size="sm" onClick={() => startEdit(note)} aria-label={`تعديل ${note.title}`}>تعديل</Button><Button type="button" variant="ghost" size="icon" aria-label={`حذف ${note.title}`} onClick={() => removeStudy(note.id)}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button></div>
                </div>
                <div className="rounded-lg bg-muted/60 p-3 text-sm leading-7">
                  <p className="font-semibold text-primary">{note.center}</p>
                  <ul className="mt-2 list-inside list-disc space-y-1">
                    {note.branches.map((branch, index) => <li key={index}>{branch}</li>)}
                  </ul>
                </div>
                {note.source && <p className="text-xs text-muted-foreground">المرجع: {note.source}</p>}
                <p className="text-[11px] text-muted-foreground">{new Date(note.createdAt).toLocaleDateString("ar-EG")}</p>
              </article>
            ))}
          </div>
        }
      </section>

      <div className="rounded-xl border border-border p-4 text-sm leading-7 text-muted-foreground">
        <BookOpen className="mb-2 size-5 text-primary" aria-hidden />
        <strong className="text-foreground">المرحلة التالية للمكتبة:</strong> ربط مواد التفسير والحديث بواجهات بحث معتمدة بعد الحصول على أذونات الاستخدام اللازمة، ثم إعداد محتوى القصص والتزكية بمراجعة علمية وتوثيق مستقل لكل مادة.
      </div>
    </div>
  );
}
