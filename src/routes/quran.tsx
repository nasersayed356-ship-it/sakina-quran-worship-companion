import { createFileRoute, useRouter } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { QuranReader } from "@/components/QuranReader";
import { Button } from "@/components/ui/button";
import { validateQuran } from "@/lib/quran";

const quranQuery = queryOptions({
  queryKey: ["quran", "tanzil-uthmani-1.1"],
  queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default),
  staleTime: Infinity,
  retry: false,
});

export const Route = createFileRoute("/quran")({
  validateSearch: (search: Record<string, unknown>): { surah?: number; ayah?: number } => {
    const surah = search["surah"];
    const ayah = search["ayah"];
    const out: { surah?: number; ayah?: number } = {};
    if (typeof surah === "number" && Number.isInteger(surah)) out.surah = surah;
    if (typeof ayah === "number" && Number.isInteger(ayah)) out.ayah = ayah;
    return out;
  },
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(quranQuery); },
  pendingMs: 150,
  pendingComponent: () => <p role="status" className="py-8">جارٍ تحميل نص القرآن الموثّق…</p>,
  errorComponent: QuranError,
  notFoundComponent: () => <p role="alert">تعذّر العثور على بيانات القرآن.</p>,
  head: () => ({
    meta: [
      { title: "القرآن الكريم | سكينة" },
      { name: "description", content: "قراءة المصحف بنص موثّق مع التشكيل وأرقام الآيات." },
      { property: "og:title", content: "القرآن الكريم | سكينة" },
      { property: "og:description", content: "قراءة المصحف بنص موثّق مع التشكيل وأرقام الآيات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuranPage,
});

function QuranPage() {
  const { data } = useSuspenseQuery(quranQuery);
  const { surah, ayah } = Route.useSearch();
  const focus = surah !== undefined && ayah !== undefined ? { surah, ayah } : null;
  return (
    <div className="space-y-6">
      <PageHeader title="القرآن الكريم" icon={BookOpen} status="ready" />
      <QuranReader data={data} focus={focus} />
      <footer className="space-y-2 border-t border-border pt-5 text-xs leading-6 text-muted-foreground">
        <p>النص العثماني: <a className="underline" href="https://tanzil.net/" target="_blank" rel="noopener noreferrer">مشروع Tanzil</a> · الإصدار ١.١ · © ٢٠٠٧–٢٠٢٦ Tanzil Project.</p>
        <p><a className="underline" href="https://tanzil.net/docs/Text_License" target="_blank" rel="noopener noreferrer">ترخيص النص: المشاع الإبداعي — نَسب المصنَّف ٣.٠</a>؛ مع اشتراط عدم تغيير النص. أسماء السور وبياناتها من مشروع Tanzil، بترخيص نَسب المصنَّف.</p>
        <p>النص مضمّن في التطبيق ولا يحتاج إلى خدمة خارجية. بعد تحميله يمكن القراءة دون اتصال في الصفحة المفتوحة؛ فتح التطبيق مجدداً دون إنترنت غير مضمون حالياً.</p>
        <p>العلامات وموضع القراءة محفوظان على هذا الجهاز فقط؛ حذف بيانات المتصفح يحذفهما.</p>
      </footer>
    </div>
  );
}

function QuranError() {
  const router = useRouter();
  const client = useQueryClient();
  const boundary = useQueryErrorResetBoundary();
  return <div role="alert" className="space-y-4 py-8">
    <h1 className="font-display text-3xl">تعذّر تحميل القرآن</h1>
    <p>تحقق من الاتصال ثم أعد المحاولة. لن يُعرض نص بديل غير موثّق.</p>
    <Button onClick={async () => { boundary.reset(); client.removeQueries({ queryKey: quranQuery.queryKey }); await router.invalidate(); }}>إعادة المحاولة</Button>
  </div>;
}
