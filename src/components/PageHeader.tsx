import type { LucideIcon } from "lucide-react";
import { STATUS_LABEL, type FeatureStatus } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  icon: Icon,
  description,
  status,
}: {
  title: string;
  icon: LucideIcon;
  description?: string;
  status?: FeatureStatus;
}) {
  return (
    <header className="relative flex items-start gap-4 overflow-hidden rounded-2xl border border-gold/25 bg-card/65 p-4 shadow-sm shadow-emerald/5 backdrop-blur-sm sm:p-5">
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-gold/35 bg-gradient-to-br from-primary to-emerald text-[#F8F5E9] shadow-inner shadow-black/10 sm:size-14">
        <Icon className="size-6 sm:size-7" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl text-foreground sm:text-3xl">{title}</h1>
          {status && (
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                status === "ready" && "bg-emerald text-emerald-foreground",
                status === "partial" && "bg-gold text-gold-foreground",
                status === "planned" && "bg-muted text-muted-foreground",
              )}
            >
              {STATUS_LABEL[status]}
            </span>
          )}
        </div>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
    </header>
  );
}
