import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { FavoriteVerses } from "@/components/FavoriteVerses";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { validateQuran } from "@/lib/quran";

const favoritesQuery = queryOptions({
  queryKey: ["quran", "tanzil-uthmani-1.1"],
  queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default),
  staleTime: Infinity,
});

export const Route = createFileRoute("/favorites")({
  loader: ({ context }) => context.queryClient.ensureQueryData(favoritesQuery),
  pendingComponent: () => <p role="status">جارٍ تحميل الآيات المحفوظة…</p>,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "المفضلة | سكينة" },
      { name: "description", content: "الآيات القرآنية التي حفظتها للرجوع إليها." },
      { property: "og:title", content: "المفضلة | سكينة" },
      { property: "og:description", content: "آياتك القرآنية المحفوظة." },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { data } = useSuspenseQuery(favoritesQuery);
  return <div className="space-y-6"><PageHeader title="المفضلة" icon={Heart} status="partial" description="الآيات التي أضفتها إلى مفضلتك، ويمكنك العودة إلى موضعها في المصحف." /><FavoriteVerses data={data} /></div>;
}
