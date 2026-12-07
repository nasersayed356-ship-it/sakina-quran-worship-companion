import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { TasbihView } from "@/components/Worship";
import { DailyAdhkarView } from "@/components/DailyAdhkarView";

export const Route = createFileRoute("/adhkar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الأذكار | سكينة" },
      { name: "description", content: "ذكر ما بعد الصلاة بصيغة موثقة مع عدّاد محفوظ محليًا." },
      { property: "og:title", content: "الأذكار | سكينة" },
      { property: "og:description", content: "ذكر ما بعد الصلاة بصيغة موثقة مع عدّاد محفوظ محليًا." },
    ],
  }),
  component: AdhkarPage,
});

function AdhkarPage() {
  return <div className="space-y-6"><PageHeader title="الأذكار" icon={Sparkles} status="partial" description="مجموعة أولية من أذكار الصباح والمساء الموثقة، مع ذكر ما بعد الصلاة." /><DailyAdhkarView /><TasbihView /></div>;
}
