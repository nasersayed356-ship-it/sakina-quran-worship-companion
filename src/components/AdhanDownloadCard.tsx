import { Download, ExternalLink, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The Egyptian catalog is a third-party index of recordings attributed to
 * Egyptian radio reciters. SAKINA links to the source and does not mirror audio.
 */
export function AdhanDownloadCard() {
  return (
    <section className="rounded-2xl border border-gold/40 bg-card p-4 sm:p-5" aria-labelledby="adhan-library-title">
      <div className="flex flex-wrap items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden>
          <Headphones className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="adhan-library-title" className="font-semibold">مكتبة الأذان بأصوات كبار القراء والمؤذنين المصريين</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            فهرس خارجي يضم تسجيلات أذان منسوبة إلى قراء ومؤذنين مصريين. ووفق الأرقام المعروضة عند آخر مراجعة، يضم ٣٥ مدخلًا للمؤذنين و١٩٤ تسجيلًا إجمالًا، منها ١٤٦ في تصنيف «أذان من العالم الإسلامي». أما الأصوات التسعة التي أعلنت إذاعة القرآن الكريم إدراجها في خريطتها فهي: محمد رفعت، محمود خليل الحصري، محمد صديق المنشاوي، عبد الباسط عبد الصمد، علي محمود، طه الفشني، سيد النقشبندي، مصطفى إسماعيل، ونصر الدين طوبار.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button asChild className="w-full sm:flex-1">
          <a
            href="https://eslami-platform.vercel.app/adhan"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح فهرس الأذان بأصوات القراء المصريين على موقع المنارة"
          >
            <Download aria-hidden />
            استعراض الأذان المصري والتسجيلات
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://islamicaudio.net/ar/section/48"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح فهرس مستقل لتسجيلات أذان من مصر"
          >
            فهرس آخر لأذان من مصر
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://www.repository.cam.ac.uk/items/2fbf4253-d3c7-47ae-a7a6-d904f6ec0159"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح أرشيف جامعة كامبريدج لتسجيلات مؤذني القاهرة"
          >
            أرشيف مؤذني القاهرة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://www.repository.cam.ac.uk/collections/7ec45509-5178-447e-96c5-a2baa7e47e9c"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح المجموعة الكاملة لأرشيف أصوات وأوجه الأذان في القاهرة بجامعة كامبريدج"
          >
            المجموعة الكاملة لأرشيف القاهرة
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <a
            href="https://misrquran.gov.eg/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="فتح الموقع الرسمي لإذاعة القرآن الكريم من القاهرة"
          >
            المصدر الإذاعي المصري
            <ExternalLink className="size-3.5 opacity-70" aria-hidden />
          </a>
        </Button>
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        تفتح الأزرار المصادر الأصلية. لا تنسخ سكينة التسجيلات ولا تعيد توزيعها أو تتيح تنزيلها من خوادمها قبل التحقق من إذن صاحب التسجيل وشروطه. قد تختلف إمكانية الاستماع والتنزيل بحسب المصدر.
      </p>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">
        يضم أرشيف كامبريدج تسجيلات ميدانية لمؤذنين في مساجد القاهرة، ومنها عمر مكرم والسلطان حسن والسلطان أبي العلا، إضافة إلى مشاهد صوتية جماعية من أحياء القاهرة. تظل الملفات خاضعة لشروط أصحاب الحقوق والمستودع.
      </p>
      <div className="mt-4 border-t border-border pt-3">
        <p className="text-sm font-medium">أصوات أخرى من خارج مصر</p>
        <a
          className="mt-2 inline-flex items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
          href="https://islamhouse.com/ar/audios/808260/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <Headphones className="size-4" aria-hidden />
          مكتبة أذان الحرم المكي بأصوات متعددة
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
    </section>
  );
}
