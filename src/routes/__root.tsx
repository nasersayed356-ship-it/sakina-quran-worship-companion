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

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl text-primary">٤٠٤</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">الصفحة غير موجودة</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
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
          <a href="/" className="rounded-md border border-input px-4 py-2 text-sm text-foreground">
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
      { name: "theme-color", content: "#0B3D2E" },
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
  const [updateWaiting, setUpdateWaiting] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

    let disposed = false;
    let registration: ServiceWorkerRegistration | undefined;
    let installingWorker: ServiceWorker | null = null;
    let installingWorkerStateHandler: (() => void) | null = null;
    let updateFoundHandler: (() => void) | null = null;

    const checkForUpdate = () => {
      if (!disposed && document.visibilityState === "visible") {
        void registration?.update().catch((error) => {
          if (!disposed) console.error("تعذر التحقق من تحديث سكينة:", error);
        });
      }
    };

    const watchForWaitingWorker = (worker: ServiceWorker | null) => {
      if (disposed || !worker) return;
      if (installingWorker && installingWorkerStateHandler) {
        installingWorker.removeEventListener("statechange", installingWorkerStateHandler);
      }
      installingWorker = worker;
      const onStateChange = () => {
        if (disposed) return;
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          setUpdateWaiting(true);
        }
        if (worker.state === "activated" || worker.state === "redundant" ||
            (worker.state === "installed" && navigator.serviceWorker.controller)) {
          worker.removeEventListener("statechange", onStateChange);
          if (installingWorker === worker) {
            installingWorker = null;
            installingWorkerStateHandler = null;
          }
        }
      };
      installingWorkerStateHandler = onStateChange;
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        setUpdateWaiting(true);
        worker.removeEventListener("statechange", onStateChange);
        installingWorker = null;
        installingWorkerStateHandler = null;
      } else {
        worker.addEventListener("statechange", onStateChange);
      }
    };

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((currentRegistration) => {
        if (disposed) return;
        registration = currentRegistration;

        // A waiting worker may already exist when this page is opened.
        if (registration.waiting && navigator.serviceWorker.controller) {
          setUpdateWaiting(true);
        }

        updateFoundHandler = () => {
          watchForWaitingWorker(registration?.installing ?? null);
        };
        registration.addEventListener("updatefound", updateFoundHandler);
        document.addEventListener("visibilitychange", checkForUpdate);
        checkForUpdate();
      })
      .catch((error) => {
        console.error("تعذر تسجيل خدمة التخزين المؤقت لملفات سكينة:", error);
      });

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", checkForUpdate);
      if (registration && updateFoundHandler) {
        registration.removeEventListener("updatefound", updateFoundHandler);
      }
      if (installingWorker && installingWorkerStateHandler) {
        installingWorker.removeEventListener("statechange", installingWorkerStateHandler);
      }
    };
  }, []);

  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <RecitationProvider>
        <AppShell>
          <Outlet />
        </AppShell>
        {updateWaiting && (
          <div
            role="status"
            aria-live="polite"
            dir="rtl"
            className="fixed inset-x-3 bottom-20 z-[100] mx-auto flex max-w-2xl items-center gap-3 rounded-xl border border-primary/20 bg-card p-3 text-card-foreground shadow-lg sm:bottom-4"
          >
            <p className="min-w-0 flex-1 text-sm">
              يتوفر تحديث جديد لسكينة. احفظ ما تعمل عليه، ثم أغلق جميع نوافذ سكينة وافتحها مجددًا لتطبيق التحديث بأمان.
            </p>
            <Button variant="outline" size="sm" onClick={() => setUpdateWaiting(false)}>
              إخفاء
            </Button>
          </div>
        )}
        <Toaster position="top-center" dir="rtl" />
        </RecitationProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
