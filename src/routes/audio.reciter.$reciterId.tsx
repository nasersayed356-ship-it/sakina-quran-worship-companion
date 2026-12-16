import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ReciterDetail } from "@/components/ReciterLibrary";
import { recitationsQuery, reciterById, reciterPersonById, type ReciterPerson } from "@/lib/recitations";
import { validateQuran } from "@/lib/quran";

const quranQuery = queryOptions({
  queryKey: ["quran", "tanzil-uthmani-1.1"],
  queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default),
  staleTime: Infinity,
});

export const Route = createFileRoute("/audio/reciter/$reciterId")({
  loader: async ({ params, context }) => {
    const recitations = await context.queryClient.ensureQueryData(recitationsQuery);
    // New routes identify the parent reciter; retain old moshaf-ID URLs as a
    // one-recording compatibility path for previously shared links.
    const reciter = reciterPersonById(recitations, params.reciterId);
    const legacyMoshaf = reciter ? undefined : reciterById(recitations, params.reciterId);
    if (!reciter && !legacyMoshaf) throw notFound();
    const selectedReciter: ReciterPerson = reciter ?? {
      id: legacyMoshaf!.reciterId,
      name: legacyMoshaf!.name,
      recitations: [legacyMoshaf!],
    };
    await context.queryClient.ensureQueryData(quranQuery);
    return { reciter: selectedReciter };
  },
  pendingComponent: () => <p role="status">جارٍ تحميل بيانات القارئ والمصحف…</p>,
  notFoundComponent: () => <p role="alert">هذا المصحف غير متاح في الفهرس الحالي.</p>,
  head: () => ({
    meta: [
      { title: "تلاوات القرآن الكريم | سكينة" },
      { name: "description", content: "استمع إلى تلاوات القراء والمصاحف المتاحة من فهرس MP3Quran." },
      { property: "og:title", content: "تلاوات القرآن الكريم | سكينة" },
      { property: "og:description", content: "استمع إلى تلاوات القراء والمصاحف المتاحة من فهرس MP3Quran." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DetailPage,
});

function DetailPage() {
  const { reciter } = Route.useLoaderData();
  const { data } = useSuspenseQuery(quranQuery);
  return <ReciterDetail reciter={reciter} data={data} />;
}
