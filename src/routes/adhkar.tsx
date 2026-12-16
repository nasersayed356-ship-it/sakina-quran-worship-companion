import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { TasbihView } from "@/components/Worship";
import { WakingAdhkar } from "@/components/WakingAdhkar";
import { DailyAdhkarView } from "@/components/DailyAdhkarView";

export const Route = createFileRoute("/adhkar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الأذكار | سكينة" },
      { name: "description", content: "أذكار الاستيقاظ والصباح والمساء وما بعد الصلاة، مع حفظ التقدم والتخريج." },
      { property: "og:title", content: "الأذكار | سكينة" },
      { property: "og:description", content: "أذكار الاستيقاظ والصباح والمساء وما بعد الصلاة، مع حفظ التقدم والتخريج." },
    ],
  }),
  component: AdhkarPage,
});

function AdhkarPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="الأذكار" icon={Sparkles} status="partial" description="أذكار الاستيقاظ والصباح والمساء وما بعد الصلاة، مع النص والتخريج وحفظ التقدم." />
      <WakingAdhkar />
      <DailyAdhkarView />
      <TasbihView />
      <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-labelledby="verified-adhkar-sources">
        <div>
          <h2 id="verified-adhkar-sources" className="text-lg font-semibold">مصادر الأذكار الموثقة</h2>
          <p className="text-sm text-muted-foreground">روابط مباشرة إلى أبواب حصن المسلم الأصلية. أُضيفت كمرجع مؤقت إلى حين استكمال عرض هذه الأبواب داخل سكينة ومراجعة نصوصها وتخريجها.</p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          <li><a className="text-primary underline underline-offset-4" href="https://hisnmuslim.com/i/ar/27" target="_blank" rel="noopener noreferrer">أذكار الصباح والمساء</a></li>
          <li><a className="text-primary underline underline-offset-4" href="https://hisnmuslim.com/i/ar/0" target="_blank" rel="noopener noreferrer">أذكار النوم</a></li>
          <li><a className="text-primary underline underline-offset-4" href="https://hisnmuslim.com/i/ar/25" target="_blank" rel="noopener noreferrer">الأذكار بعد السلام من الصلاة</a></li>
          <li><a className="text-primary underline underline-offset-4" href="https://hisnmuslim.com/" target="_blank" rel="noopener noreferrer">الفهرس الكامل لحصن المسلم</a></li>
        </ul>
      </section>
    </div>
  );
}
