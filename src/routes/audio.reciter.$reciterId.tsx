import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ReciterDetail } from "@/components/ReciterLibrary";
import { reciterById } from "@/lib/recitations";
import { validateQuran } from "@/lib/quran";
const quranQuery = queryOptions({ queryKey: ["quran", "tanzil-uthmani-1.1"], queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default), staleTime: Infinity });
export const Route = createFileRoute("/audio/reciter/$reciterId")({
  loader: async ({ params, context }) => {
    const reciter = reciterById(params.reciterId);
    if (!reciter) throw notFound();
    await context.queryClient.ensureQueryData(quranQuery);
    return { reciter };
  },
  pendingComponent: () => <p role="status">جارٍ تحميل سور القارئ…</p>,
  notFoundComponent: () => <p role="alert">هذا القارئ غير متاح في المكتبة.</p>,
  head: ({ params }) => {
    const name = reciterById(params.reciterId)?.name ?? "القارئ";
    const title = `${name} — تلاوات القرآن | سكينة`;
    const style = reciterById(params.reciterId)?.style ?? "التلاوة المرتلة";
    const description = `الاستماع لسور القرآن الكريم بصوت ${name} — ${style}، برواية حفص عن عاصم.`;
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  component: DetailPage,
});
function DetailPage() {
  const { reciter } = Route.useLoaderData();
  const { data } = useSuspenseQuery(quranQuery);
  return <ReciterDetail reciter={reciter} data={data} />;
}