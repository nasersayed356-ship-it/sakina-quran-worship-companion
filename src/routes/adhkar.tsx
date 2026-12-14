import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { TasbihView } from "@/components/Worship";
import { WakingAdhkar } from "@/components/WakingAdhkar";

export const Route = createFileRoute("/adhkar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الأذكار | سكينة" },
      { name: "description", content: "أذكار الاستيقاظ والسبحة مع حفظ التقدم والتخريج." },
      { property: "og:title", content: "الأذكار | سكينة" },
      { property: "og:description", content: "أذكار الاستيقاظ والسبحة مع حفظ التقدم والتخريج." },
    ],
  }),
  component: AdhkarPage,
});

function AdhkarPage() {
  return <div className="space-y-6"><PageHeader title="الأذكار" icon={Sparkles} status="partial" description="أذكار الاستيقاظ والسبحة، مع النص والتخريج وحفظ التقدم." /><WakingAdhkar /><TasbihView /></div>;
}
