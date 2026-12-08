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
import { useEffect, useRef, useState, type ReactNode } from "react";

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
          <a href={import.meta.env.BASE_URL} className="rounded-md border border-input px-4 py-2 text-sm text-foreground">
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
      { rel: "icon", type: "image/png", href: `${import.meta.env.BASE_URL}favicon.png` },
      { rel: "apple-touch-icon", href: `${import.meta.env.BASE_URL}icons/apple-touch-icon.png` },
      { rel: "manifest", href: `${import.meta.env.BASE_URL}manifest.webmanifest` },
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

function isChunkLoadFailure(reason: unknown): boolean {
  const candidate = reason as { name?: unknown; message?: unknown } | null;
  const name = typeof candidate?.name === "string" ? candidate.name : "";
  const message = typeof candidate?.message === "string"
    ? candidate.message
    : typeof reason === "string"
      ? reason
      : "";
  return (
    name === "ChunkLoadError" ||
    /loading chunk [\w-]+ failed|failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module/i.test(message)
  );
}

function RootComponent() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isUpdateActivated, setIsUpdateActivated] = useState(false);
  const [updateFailed, setUpdateFailed] = useState(false);
  const [chunkLoadFailed, setChunkLoadFailed] = useState(false);
  const reloadAfterControllerChange = useRef(false);

  useEffect(() => {
    const onWindowError = (event: ErrorEvent) => {
      if (isChunkLoadFailure(event.error) || isChunkLoadFailure(event.message)) {
        setChunkLoadFailed(true);
      }
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadFailure(event.reason)) setChunkLoadFailed(true);
    };

    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("error", onWindowError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

    let disposed = false;
    const hadControllerAtStartup = Boolean(navigator.serviceWorker.controller);
    let registration: ServiceWorkerRegistration | undefined;
    let installingWorker: ServiceWorker | null = null;
    let onInstallingStateChange: (() => void) | undefined;

    const onControllerChange = () => {
      if (disposed) return;
      if (reloadAfterControllerChange.current) {
        window.location.reload();
      } else if (hadControllerAtStartup) {
        // Another open tab may have approved the update. Do not reload this
        // tab without its user's action; offer a deliberate refresh instead.
        setIsUpdateActivated(true);
      }
    };

    const watchInstallingWorker = () => {
      const worker = registration?.installing;
      if (!worker || installingWorker === worker) return;

      if (installingWorker && onInstallingStateChange) {
        installingWorker.removeEventListener("statechange", onInstallingStateChange);
      }
      installingWorker = worker;
      onInstallingStateChange = () => {
        if (disposed) return;
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          setUpdateFailed(false);
          setWaitingWorker(registration?.waiting ?? worker);
        } else if (worker.state === "redundant" && reloadAfterControllerChange.current) {
          // The approved worker failed or was superseded before taking control.
          // Keep the current app usable and let the user retry deliberately.
          reloadAfterControllerChange.current = false;
          setWaitingWorker((current) => (current === worker ? null : current));
          setIsUpdating(false);
          setUpdateFailed(true);
        }
      };
      worker.addEventListener("statechange", onInstallingStateChange);
      onInstallingStateChange();
    };

    const onUpdateFound = () => watchInstallingWorker();

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: "none" })
      .then((result) => {
        if (disposed) return;
        registration = result;
        if (result.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(result.waiting);
        }
        result.addEventListener("updatefound", onUpdateFound);
        // Registration may resolve after updatefound has already fired.
        if (result.installing) watchInstallingWorker();
      })
      .catch((error) => {
        console.error("تعذر تسجيل خدمة التخزين المؤقت لملفات سكينة:", error);
      });

    return () => {
      disposed = true;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      registration?.removeEventListener("updatefound", onUpdateFound);
      if (installingWorker && onInstallingStateChange) {
        installingWorker.removeEventListener("statechange", onInstallingStateChange);
      }
    };
  }, []);

  const applyServiceWorkerUpdate = () => {
    if (isUpdateActivated) {
      window.location.reload();
      return;
    }
    if (!waitingWorker || isUpdating) return;
    reloadAfterControllerChange.current = true;
    setUpdateFailed(false);
    setIsUpdating(true);
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <RecitationProvider>
          <AppShell>
            <Outlet />
          </AppShell>
          {(waitingWorker || isUpdateActivated || updateFailed || chunkLoadFailed) && (
            <div
              role="status"
              aria-live="polite"
              dir="rtl"
              className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-sidebar p-4 text-sidebar-foreground shadow-lg lg:bottom-4"
            >
              <p className="text-sm">
                {chunkLoadFailed
                  ? "تعذر تحميل جزء من ملفات سكينة، غالبًا بسبب تحديث الملفات. يمكنك إعادة تحميل الصفحة يدويًا؛ لن نعيد تحميلها تلقائيًا."
                  : isUpdateActivated
                    ? "تم تفعيل تحديث سكينة في نافذة أخرى. أعد تحميل هذه الصفحة لتطبيق النسخة الجديدة."
                    : updateFailed
                      ? "تعذر إكمال تحديث سكينة. ما زالت النسخة الحالية متاحة؛ أعد تحميل الصفحة وحاول التحديث لاحقًا."
                      : isUpdating
                        ? "جارٍ تحديث سكينة، ستُعاد الصفحة بعد اكتمال التحديث..."
                        : "يتوفر تحديث جديد لسكينة. يمكنك تثبيته الآن دون مقاطعة استخدامك الحالي."}
              </p>
              <Button
                type="button"
                size="sm"
                disabled={isUpdating && !chunkLoadFailed}
                onClick={chunkLoadFailed || updateFailed ? () => window.location.reload() : applyServiceWorkerUpdate}
              >
                {chunkLoadFailed || isUpdateActivated || updateFailed ? "إعادة تحميل سكينة" : isUpdating ? "جارٍ التحديث..." : "تحديث سكينة"}
              </Button>
            </div>
          )}
          <Toaster position="top-center" dir="rtl" />
        </RecitationProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
