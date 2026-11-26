import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

/**
 * Honest placeholder for sections not built yet. Shows no interactive controls —
 * only what the section will do and what it depends on.
 */
export function FeaturePlaceholder({
  title,
  icon,
  description,
  planned,
  dependencies,
}: {
  title: string;
  icon: LucideIcon;
  description: string;
  planned: string[];
  dependencies: string[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} icon={icon} description={description} status="planned" />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-gold/20 bg-card/75 p-5 shadow-sm shadow-emerald/5 backdrop-blur-sm">
          <h2 className="mb-3 font-semibold text-card-foreground">ما سيتضمنه هذا القسم</h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-muted-foreground">
            {planned.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-gold/40 bg-gold/10 p-5">
          <h2 className="mb-3 font-semibold text-foreground">متطلبات قبل التفعيل</h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-muted-foreground">
            {dependencies.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="text-xs text-muted-foreground">هذا القسم غير مفعّل بعد في المرحلة الأولى، ولا يحتوي على أزرار وهمية.</p>
    </div>
  );
}
