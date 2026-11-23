import { createFileRoute, useRouter } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useQueryErrorResetBoundary, useSuspenseQuery } from "@tanstack/react-query";
import { Mic } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { MemorizationStudio } from "@/components/MemorizationStudio";
import { Button } from "@/components/ui/button";
import { validateQuran } from "@/lib/quran";

const quranQuery = queryOptions({
  queryKey: ["quran", "tanzil-uthmani-1.1"],
  queryFn: async () => validateQuran((await import("@/data/quran/quran.json")).default),
  staleTime: Infinity,
  retry: false,
});

export const Route = createFileRoute("/memorization")({
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(quranQuery); },
  pendingMs: 150,
  pendingComponent: () => <p role="status" className="py-8">جارٍ تحميل نص القرآن الموثّق…</p>,
  errorComponent: MemorizationError,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "التسميع والحفظ | سكينة" },
      { name: "description", content: "سجّل تلاوتك واختبر حفظك مع النص الموثّق؛ التسجيلات تبقى على جهازك." },
      { property: "og:title", content: "التسميع والحفظ | سكينة" },
      { property: "og:description", content: "سجّل تلاوتك واختبر حفظك مع النص الموثّق؛ التسجيلات تبقى على جهازك." },
    ],
  }),
  component: MemorizationPage,
});

function MemorizationPage() {
  const { data } = useSuspenseQuery(quranQuery);
  return (
    <div className="space-y-6">
      <PageHeader title="التسميع والحفظ" icon={Mic} status="ready" description="تسجيل التلاوة واختبار الحفظ بالنص الموثّق" />
      <MemorizationStudio data={data} />
      <footer className="space-y-2 border-t border-border pt-5 text-xs leading-6 text-muted-foreground">
        <p>التسجيلات تُحفظ على جهازك فقط ولا تُرفع إلى أي خادم؛ حذف بيانات المتصفح يحذفها. نص المقارنة هو نص مشروع تنزيل الموثّق نفسه المستخدم في المصحف.</p>
        <p>على بعض متصفحات الهواتف قد تُفرَّغ مساحة التخزين تلقائياً عند ضغط المساحة؛ استخدم زر «تنزيل» بجوار كل تسجيل للاحتفاظ بنسخة خارج المتصفح.</p>
      </footer>
    </div>
  );
}

function MemorizationError() {
  const router = useRouter();
  const client = useQueryClient();
  const boundary = useQueryErrorResetBoundary();
  return (
    <div role="alert" className="space-y-4 py-8">
      <h1 className="font-display text-3xl">تعذّر تحميل النص الموثّق</h1>
      <p>اختبار الحفظ يحتاج نص القرآن الموثّق. تحقق من الاتصال ثم أعد المحاولة.</p>
      <Button onClick={async () => { boundary.reset(); client.removeQueries({ queryKey: quranQuery.queryKey }); await router.invalidate(); }}>إعادة المحاولة</Button>
    </div>
  );
}
