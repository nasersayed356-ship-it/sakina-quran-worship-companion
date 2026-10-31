import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { NAV_ITEMS, STATUS_LABEL } from "@/lib/nav";
import { formatGregorianAr, formatHijri } from "@/lib/hijri";
import { useSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";
import { DailyCompanion } from "@/components/DailyCompanion";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "سكينة — رفيقك في القرآن والذكر" },
      { name: "description", content: "الصفحة الرئيسية لتطبيق سكينة: القرآن، الحفظ، الأذكار، مواقيت الصلاة والمزيد." },
      { property: "og:title", content: "سكينة — رفيقك في القرآن والذكر" },
      { property: "og:description", content: "تطبيق عربي للقرآن الكريم والحفظ والأذكار ومواقيت الصلاة." },
    ],
  }),
  component: Index,
});

function Index() {
  const { settings } = useSettings();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-10">
        <p className="text-sm text-gold">{now ? formatGregorianAr(now) : "\u00a0"}</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl">السلام عليكم</h1>
        <p className="mt-3 font-display text-2xl text-gold">
          {now ? formatHijri(now, settings.hijriAdjustment) : "\u00a0"}
        </p>
        <div className="absolute -start-10 -top-10 size-40 rounded-full border-8 border-gold/20" aria-hidden />
      </section>

      <DailyCompanion />

      <section>
        <h2 className="mb-4 text-lg font-semibold">الأقسام</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {NAV_ITEMS.filter((i) => i.to !== "/").map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-gold"
            >
              <item.icon className="size-7 text-primary group-hover:text-emerald" aria-hidden />
              <span className="font-medium text-card-foreground">{item.label}</span>
              <span
                className={cn(
                  "w-fit rounded-full px-2 py-0.5 text-[11px]",
                  item.status === "ready" && "bg-emerald text-emerald-foreground",
                  item.status === "partial" && "bg-gold text-gold-foreground",
                  item.status === "planned" && "bg-muted text-muted-foreground",
                )}
              >
                {STATUS_LABEL[item.status]}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
