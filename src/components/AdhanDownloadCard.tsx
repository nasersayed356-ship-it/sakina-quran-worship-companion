import { Download, ExternalLink, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The source page exposes a multi-muezzin adhan album for personal downloads.
 * We deliberately link to the publisher instead of mirroring or redistributing
 * recordings whose individual reuse rights are not licensed to SAKINA.
 */
export function AdhanDownloadCard() {
  return (
    <section className="rounded-2xl border border-gold/40 bg-card p-4 sm:p-5" aria-labelledby="adhan-library-title">
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden>
          <Headphones className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="adhan-library-title" className="font-semibold">مكتبة الأذان وأصوات المؤذنين</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            مجموعة تضم ٤١ تسجيلًا بأصوات مؤذنين من الحرم المكي، ومنهم علي بن أحمد ملا ومحمد خليل رمل وفاروق حضراوي ونايف فيده، مع أصوات أخرى.
          </p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <a
            href="https://islamhouse.com/ar/audios/808260/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح مكتبة تنزيل الأذان بأصوات متعددة على موقع IslamHouse"
          >
            <Download aria-hidden />
            تنزيل أصوات المؤذنين
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        يفتح المصدر الأصلي لاختيار التسجيل وتنزيله على جهازك. التنزيل للاستخدام الشخصي وفق شروط المصدر؛ لا تُخزّن سكينة هذه الملفات ولا تعيد توزيعها.
      </p>
    </section>
  );
}
