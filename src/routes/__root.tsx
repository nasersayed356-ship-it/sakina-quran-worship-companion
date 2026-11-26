import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "@/components/AppShell";
import { SettingsProvider } from "@/hooks/use-settings";
import { Toaster } from "@/components/ui/sonner";
import { RecitationProvider } from "@/components/RecitationPlayer";
import { Button } from "@/components/ui/button";
import { recoverPendingLocalRestore } from "@/lib/restore-journal";

let localRecoveryPromise: Promise<boolean> | null = null;

function recoverLocalDataOnce(): Promise<boolean> {
  if (!localRecoveryPromise) {
    localRecoveryPromise = recoverPendingLocalRestore().catch((error: unknown) => {
      localRecoveryPromise = null;
      throw error;
    });
  }
  return localRecoveryPromise;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl text-primary">٤٠٤</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">الصفحة غير موجودة</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">تعذّر تحميل الصفحة</h1>
        <p className="mt-2 text-sm text-muted-foreground">حدث خطأ غير متوقع. حاول مرة أخرى.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            إعادة المحاولة
          </Button>
          <a href="/" className="inline-flex min-h-11 items-center rounded-md border border-input px-4 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2">
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "سكينة — رفيقك في القرآن والذكر" },
      { name: "description", content: "سكينة: تطبيق عربي للقرآن الكريم والحفظ والأذكار ومواقيت الصلاة." },
      { name: "theme-color", content: "#174D3A" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "سكينة" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Amiri+Quran&family=Readex+Pro:wght@300;400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [recoveryAttempt, setRecoveryAttempt] = useState(0);
  const [recoveryState, setRecoveryState] = useState<"checking" | "ready" | "blocked">("checking");
  const [recoveryError, setRecoveryError] = useState("");

  useEffect(() => {
    let active = true;
    setRecoveryState("checking");
    setRecoveryError("");

    recoverLocalDataOnce()
      .then(() => {
        if (active) setRecoveryState("ready");
      })
      .catch((error: unknown) => {
        console.error("Local restore recovery is required before app startup.", error);
        if (active) {
          setRecoveryError(error instanceof Error ? error.message : "تعذّر التحقق من سجل الاسترداد المحلي.");
          setRecoveryState("blocked");
        }
      });

    return () => {
      active = false;
    };
  }, [recoveryAttempt]);

  if (recoveryState !== "ready") {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold text-foreground">حماية بيانات سكينة</h1>
          {recoveryState === "checking" ? (
            <p className="mt-3 text-sm text-muted-foreground">جارٍ التحقق من سلامة البيانات المحلية قبل فتح التطبيق…</p>
          ) : (
            <>
              <p className="mt-3 text-sm text-destructive">توقف فتح التطبيق مؤقتًا حتى لا تُحمّل بيانات قد تكون غير مكتملة.</p>
              <p className="mt-3 break-words text-sm text-muted-foreground">{recoveryError}</p>
              <p className="mt-2 text-xs text-muted-foreground">إذا كانت هناك نافذة أخرى لسكينة مفتوحة، أغلقها ثم أعد المحاولة.</p>
              <Button className="mt-5 w-full" onClick={() => setRecoveryAttempt((attempt) => attempt + 1)}>
                إعادة محاولة فحص البيانات
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <RecitationProvider>
        <AppShell>
          <Outlet />
        </AppShell>
        <Toaster position="top-center" dir="rtl" />
        </RecitationProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
