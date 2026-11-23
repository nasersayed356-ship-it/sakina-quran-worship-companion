import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { AdhkarCollection } from "@/components/AdhkarCollection";
import { PageHeader } from "@/components/PageHeader";
import { TasbihView } from "@/components/Worship";

export const Route = createFileRoute("/adhkar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الأذكار | سكينة" },
      { name: "description", content: "أذكار الصباح والمساء وغيرها مع عدّاد." },
      { property: "og:title", content: "الأذكار | سكينة" },
      { property: "og:description", content: "أذكار الصباح والمساء وغيرها مع عدّاد." },
    ],
  }),
  component: AdhkarPage,
});

function AdhkarPage() {
  return <div className="space-y-6"><PageHeader title="الأذكار" icon={Sparkles} status="partial" description="أذكار الصباح والمساء بنصوص منتقاة مع التخريج والعدّاد." /><AdhkarCollection /><TasbihView /></div>;
}
