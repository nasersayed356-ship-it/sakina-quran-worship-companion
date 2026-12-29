import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Settings as SettingsIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSettings } from "@/hooks/use-settings";
import { arabicDigits } from "@/lib/numerals";
import type { Settings } from "@/lib/settings";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الإعدادات | سكينة" },
      { name: "description", content: "إعدادات المظهر وحجم الخط والموقع وطريقة حساب المواقيت." },
      { property: "og:title", content: "الإعدادات | سكينة" },
      { property: "og:description", content: "إعدادات تطبيق سكينة." },
    ],
  }),
  component: SettingsPage,
});

const METHODS: { value: Settings["calculationMethod"]; label: string }[] = [
  { value: "UmmAlQura", label: "أم القرى (مكة)" },
  { value: "Egyptian", label: "الهيئة المصرية العامة للمساحة" },
  { value: "MuslimWorldLeague", label: "رابطة العالم الإسلامي" },
  { value: "Karachi", label: "جامعة العلوم الإسلامية، كراتشي" },
  { value: "Dubai", label: "دبي" },
  { value: "NorthAmerica", label: "أمريكا الشمالية (ISNA)" },
];

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-semibold text-card-foreground">{title}</h2>
      {children}
    </section>
  );
}

function SettingsPage() {
  const { settings, ready, storageAvailable, update, reset } = useSettings();
  const [locating, setLocating] = useState(false);
  const navigate = useNavigate();

  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast.error("المتصفح لا يدعم تحديد الموقع");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        update({
          location: {
            latitude: Number(pos.coords.latitude.toFixed(4)),
            longitude: Number(pos.coords.longitude.toFixed(4)),
            label: "الموقع الحالي",
          },
        });
        setLocating(false);
        toast.success("تم تحديد الموقع؛ ستظهر حالة الحفظ هنا.");
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === err.PERMISSION_DENIED ? "تم رفض إذن الموقع" : "تعذّر تحديد الموقع");
      },
      { enableHighAccuracy: false, timeout: 15000 },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الإعدادات"
        icon={SettingsIcon}
        status="ready"
        description={!ready ? "جارٍ التحقق من حفظ الإعدادات…" : storageAvailable
          ? "تُحفظ الإعدادات تلقائياً على هذا الجهاز فقط، ولا تُرسل لأي خادم."
          : "تعذّر الوصول إلى التخزين المحلي؛ ستظل التغييرات مؤقتة لهذه الجلسة وقد لا تبقى بعد إغلاق الصفحة."}
      />
      {ready && !storageAvailable && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          لم يتم تأكيد حفظ الإعدادات على هذا الجهاز. تحقق من إعدادات الخصوصية ومساحة التخزين في المتصفح، ولا تحذف بيانات الموقع إذا كنت تحتاج إلى الاحتفاظ بإعداداتك الحالية.
        </p>
      )}

      <Card title="سهولة الاستخدام">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="senior-mode">وضع كبار السن</Label>
            <p className="mt-1 text-sm text-muted-foreground">خط أكبر، أزرار أوضح، وقائمة مبسطة بالأقسام الأساسية.</p>
          </div>
          <Switch id="senior-mode" dir="ltr" checked={settings.seniorMode} onCheckedChange={(v) => update({ seniorMode: v })} />
        </div>
        <Button
          variant="outline"
          onClick={() => {
            update({ onboardingDone: false });
            void navigate({ to: "/" });
          }}
        >
          عرض المقدمة التعريفية مرة أخرى
        </Button>
      </Card>

      <Card title="المظهر">
        <div className="space-y-2">
          <Label>السمة</Label>
          <Select value={settings.theme} onValueChange={(v) => update({ theme: v as Settings["theme"] })}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="system">حسب النظام</SelectItem>
              <SelectItem value="light">فاتح</SelectItem>
              <SelectItem value="dark">داكن</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-3">
          <Label>حجم خط الواجهة: {arabicDigits(Math.round(settings.uiFontScale * 100))}٪</Label>
          <Slider
            dir="rtl"
            min={0.85}
            max={1.4}
            step={0.05}
            value={[settings.uiFontScale]}
            onValueChange={([v]) => v !== undefined && update({ uiFontScale: v })}
          />
        </div>
        <div className="space-y-3">
          <Label>حجم خط المصحف: {arabicDigits(Math.round(settings.quranFontScale * 100))}٪</Label>
          <Slider
            dir="rtl"
            min={0.8}
            max={2}
            step={0.1}
            value={[settings.quranFontScale]}
            onValueChange={([v]) => v !== undefined && update({ quranFontScale: v })}
          />
          <p className="rounded-lg bg-muted p-3 text-center font-quran text-foreground" aria-label="معاينة الخط">
            معاينة حجم الخط
          </p>
          <p className="text-xs text-muted-foreground">المعاينة نص عادي وليست آية؛ لن يُعرض نص قرآني إلا من مصدر موثّق.</p>
        </div>
      </Card>

      <Card title="الموقع ومواقيت الصلاة">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={locate} disabled={locating}>
            {locating ? "جارٍ التحديد…" : "تحديد موقعي"}
          </Button>
          {settings.location ? (
            <>
              <span className="text-sm text-muted-foreground" dir="ltr">
                {arabicDigits(settings.location.latitude)}، {arabicDigits(settings.location.longitude)}
              </span>
              <Button variant="outline" size="sm" onClick={() => update({ location: null })}>
                حذف الموقع
              </Button>
            </>
          ) : (
            <span className="text-sm text-muted-foreground">لم يُحدَّد موقع</span>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>طريقة الحساب</Label>
            <Select
              value={settings.calculationMethod}
              onValueChange={(v) => update({ calculationMethod: v as Settings["calculationMethod"] })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>المذهب (لوقت العصر)</Label>
            <Select value={settings.madhab} onValueChange={(v) => update({ madhab: v as Settings["madhab"] })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="shafi">الجمهور (شافعي، مالكي، حنبلي)</SelectItem>
                <SelectItem value="hanafi">حنفي</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">تُستخدم هذه الإعدادات في مواقيت الصلاة وقيام الليل واتجاه القبلة، وتُحسب على جهازك فقط.</p>
      </Card>

      <Card title="التاريخ الهجري">
        <div className="space-y-2">
          <Label>تعديل التاريخ الهجري</Label>
          <Select
            value={String(settings.hijriAdjustment)}
            onValueChange={(v) => update({ hijriAdjustment: Number(v) })}
          >
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[-2, -1, 0, 1, 2].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n === 0 ? "بدون تعديل" : `${n > 0 ? "+" : ""}${arabicDigits(n)} يوم`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Button
        variant="outline"
        onClick={() => {
          reset();
          toast.success("تمت إعادة الإعدادات الافتراضية");
        }}
      >
        إعادة الإعدادات الافتراضية
      </Button>
    </div>
  );
}
