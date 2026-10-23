import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { formatGregorianAr, formatHijri } from "@/lib/hijri";
import { useSettings } from "@/hooks/use-settings";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "التقويم الهجري | سكينة" },
      { name: "description", content: "التاريخ الهجري (أم القرى) والميلادي لليوم والأيام القادمة." },
      { property: "og:title", content: "التقويم الهجري | سكينة" },
      { property: "og:description", content: "التاريخ الهجري والميلادي." },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const { settings } = useSettings();
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const days = today ? Array.from({ length: 14 }, (_, i) => new Date(today.getTime() + i * 86_400_000)) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="التقويم"
        icon={CalendarDays}
        status="partial"
        description="التحويل الهجري يعتمد تقويم أم القرى المدمج في المتصفح، مع إمكانية التعديل ±٢ يوم من الإعدادات. المناسبات الإسلامية لم تُضف بعد."
      />
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {days.map((d, i) => (
          <li key={d.toISOString()} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="font-display text-lg text-card-foreground">{formatHijri(d, settings.hijriAdjustment)}</span>
            <span className="text-sm text-muted-foreground">
              {i === 0 && <span className="me-2 rounded bg-gold px-1.5 text-xs text-gold-foreground">اليوم</span>}
              {formatGregorianAr(d)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
