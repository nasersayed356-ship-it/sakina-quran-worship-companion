import { Link, useLocation } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { NAV_ITEMS } from "@/lib/nav";
import { useSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const [showAll, setShowAll] = useState(false);
  const simple = settings.seniorMode && !showAll;
  const items = simple ? NAV_ITEMS.filter((i) => i.essential) : NAV_ITEMS;
  return (
    <nav aria-label="القائمة الرئيسية" className="flex flex-col gap-1">
      {items.map((item) => {
        const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              settings.seniorMode && "py-3.5 text-base font-medium",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-gold/15"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <item.icon className="size-5 shrink-0" aria-hidden />
            <span>{item.label}</span>
          </Link>
        );
      })}
      {settings.seniorMode && (
        <Button variant="ghost"
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-2 rounded-lg border border-sidebar-border px-3 py-2.5 text-start text-sm text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {showAll ? "عرض الأقسام الأساسية فقط" : "عرض جميع الأقسام"}
        </Button>
      )}
    </nav>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <img src="/icons/icon-192.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
      <div>
        <div className="font-display text-2xl leading-none text-gold">سكينة</div>
        <div className="mt-1 text-xs text-sidebar-foreground/70">رفيقك في القرآن والذكر</div>
      </div>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const primary = NAV_ITEMS.filter((i) => i.primary);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[60] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground focus:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
      >
        تجاوز إلى المحتوى
      </a>

      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col gap-6 overflow-y-auto border-e border-gold/20 bg-gradient-to-b from-sidebar via-sidebar to-emerald/90 p-4 shadow-xl shadow-emerald/10 lg:flex">
        <Brand />
        <NavList />
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-gold/25 bg-sidebar/95 px-4 py-3 shadow-sm backdrop-blur-xl lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="فتح القائمة"
            className="flex size-11 items-center justify-center rounded-xl text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
          >
            <Menu className="size-6" />
          </SheetTrigger>
          <SheetContent side="right" className="w-72 overflow-y-auto border-sidebar-border bg-sidebar p-4">
            <SheetHeader className="p-0 pb-4">
              <SheetTitle className="text-start text-sidebar-foreground">جميع الأقسام</SheetTitle>
            </SheetHeader>
            <NavList onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main id="main-content" tabIndex={-1} className="pb-24 outline-none lg:ms-64 lg:pb-8">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">{children}</div>
      </main>

      <nav
        aria-label="التنقل السريع"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-gold/25 bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_-18px_rgba(12,55,39,0.35)] backdrop-blur-xl lg:hidden"
      >
        {primary.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center leading-tight",
                settings.seniorMode ? "min-h-14 text-sm font-medium" : "min-h-12 text-[11px]",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className={settings.seniorMode ? "size-6" : "size-5"} aria-hidden />
              <span className="max-w-full break-words">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
