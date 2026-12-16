import { Link, useLocation, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { isNavItemActive, NAV_ITEMS } from "@/lib/nav";
import { useSettings } from "@/hooks/use-settings";
import { cn } from "@/lib/utils";
import { navigateBackOrHome } from "@/lib/navigation";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { settings } = useSettings();
  const [showAll, setShowAll] = useState(false);
  const simple = settings.seniorMode && !showAll;
  const items = simple ? NAV_ITEMS.filter((i) => i.essential) : NAV_ITEMS;
  return (
    <nav aria-label="القائمة الرئيسية" className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isNavItemActive(pathname, item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
              settings.seniorMode && "py-3.5 text-base font-medium",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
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
          className={cn(
            "mt-2 rounded-lg border border-sidebar-border px-3 py-2.5 text-start text-sm text-sidebar-foreground hover:bg-sidebar-accent",
            settings.seniorMode && "py-3.5 text-base font-medium",
          )}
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
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={40} height={40} className="size-10 rounded-xl" />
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
  const router = useRouter();
  const canGoBack = useRouterState({ select: () => router.history.canGoBack() });
  const navigate = useNavigate();
  const primary = NAV_ITEMS.filter((i) => i.primary);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-[60] focus-visible:block focus-visible:rounded-lg focus-visible:bg-primary focus-visible:px-4 focus-visible:py-3 focus-visible:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        تخطي إلى المحتوى الرئيسي
      </a>
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col gap-6 overflow-y-auto border-e border-sidebar-border bg-sidebar p-4 lg:flex">
        <Brand />
        <NavList />
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-sidebar-border bg-sidebar px-4 py-3 lg:hidden">
        <Brand />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="فتح القائمة"
            className="min-h-12 min-w-12 rounded-lg p-3 text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <Menu className="size-6" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="right" className="w-72 overflow-y-auto border-sidebar-border bg-sidebar p-4">
            <SheetHeader className="p-0 pb-4">
              <SheetTitle className="text-start text-sidebar-foreground">جميع الأقسام</SheetTitle>
            </SheetHeader>
            <NavList onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <main id="main-content" tabIndex={-1} className="scroll-mt-20 pb-24 outline-none focus-visible:outline-none lg:ms-64 lg:pb-8">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
          {pathname !== "/" && (
            <div className="mb-4 flex justify-start">
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  navigateBackOrHome(
                    canGoBack,
                    () => router.history.back(),
                    () => void navigate({ to: "/" }),
                  )
                }
                aria-label="الرجوع إلى الصفحة السابقة أو الرئيسية"
                className="min-h-11 gap-2 text-primary hover:bg-primary/10"
              >
                <ArrowRight className="size-4" aria-hidden />
                رجوع
              </Button>
            </div>
          )}
          {children}
        </div>
      </main>

      <nav
        aria-label="التنقل السريع"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {primary.map((item) => {
          const active = isNavItemActive(pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-1 px-1 py-2 text-xs",
                settings.seniorMode && "min-h-14 text-sm font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
