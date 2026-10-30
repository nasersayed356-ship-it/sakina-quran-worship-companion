import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { KhatmaView } from "@/components/Worship";
import { validateQuran } from "@/lib/quran";

const quranQuery = queryOptions({ queryKey: ["quran", "tanzil-uthmani-1.1"], queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default), staleTime: Infinity });

export const Route = createFileRoute("/khatma")({
  loader: ({ context }) => context.queryClient.ensureQueryData(quranQuery),
  pendingComponent: () => <p role="status">جارٍ تحميل بيانات المصحف…</p>,
  errorComponent: () => <p role="alert">تعذّر تحميل بيانات المصحف؛ أعد تحميل الصفحة.</p>,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "خطة ختم القرآن | سكينة" },
      { name: "description", content: "خطة يومية لختم القرآن الكريم مع متابعة التقدم." },
      { property: "og:title", content: "خطة ختم القرآن | سكينة" },
      { property: "og:description", content: "خطة يومية لختم القرآن الكريم مع متابعة التقدم." },
    ],
  }),
  component: KhatmaPage,
});

function KhatmaPage() {
  const { data } = useSuspenseQuery(quranQuery);
  return <div className="space-y-6"><PageHeader title="خطة ختم القرآن" icon={CalendarCheck} status="ready" /><KhatmaView counts={data.surahs.map((s) => s.count)} names={data.surahs.map((s) => s.name)} /></div>;
}
