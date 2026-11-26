import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { NAV_ITEMS, STATUS_LABEL } from "@/lib/nav";
import { formatGregorianAr, formatHijri } from "@/lib/hijri";
import { useSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";
import { DailyCompanion } from "@/components/DailyCompanion";
import { Onboarding } from "@/components/Onboarding";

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
      <section className="sakina-hero relative overflow-hidden rounded-[2rem] border border-gold/30 bg-primary p-6 text-[#F8F5E9] shadow-xl shadow-emerald/15 sm:p-8">
        <p className="text-sm text-gold">{now ? formatGregorianAr(now) : "\u00a0"}</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl">السلام عليكم</h1>
        <p className="mt-3 font-display text-2xl text-gold">
          {now ? formatHijri(now, settings.hijriAdjustment) : "\u00a0"}
        </p>
        <div className="absolute -start-10 -top-10 size-40 rounded-full border-8 border-gold/20" aria-hidden />
      </section>

      <DailyCompanion />

      <section aria-labelledby="quick-title">
        <h2 id="quick-title" className="mb-4 text-lg font-semibold">الوصول السريع</h2>
        <div className={cn("grid gap-3", settings.seniorMode ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
          {NAV_ITEMS.filter((i) => i.essential && i.to !== "/").map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 sakina-surface rounded-2xl border border-gold/20 bg-card/70 p-4 transition-all hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-md hover:shadow-emerald/5"
            >
              <item.icon className="size-7 shrink-0 text-primary group-hover:text-emerald" aria-hidden />
              <span className="font-medium text-card-foreground">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <details className="group rounded-2xl border border-border bg-card p-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-base font-semibold text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
          جميع الأقسام <span className="text-sm font-normal text-muted-foreground">({(NAV_ITEMS.length - 1).toLocaleString("ar-EG-u-nu-arab")})</span>
        </summary>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {NAV_ITEMS.filter((i) => i.to !== "/").map((item) => (
            <Link key={item.to} to={item.to} className="sakina-surface flex flex-col gap-2 rounded-xl border border-gold/20 bg-card/55 p-3 transition-colors hover:border-gold/60">
              <item.icon className="size-6 text-primary" aria-hidden />
              <span className="text-sm font-medium text-card-foreground">{item.label}</span>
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
      </details>

      <Onboarding />
    </div>
  );
}
