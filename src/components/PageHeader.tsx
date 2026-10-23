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
    <header className="flex items-start gap-4">
      <div className="rounded-2xl bg-primary p-3 text-gold">
        <Icon className="size-7" aria-hidden />
      </div>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-3xl text-foreground">{title}</h1>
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
