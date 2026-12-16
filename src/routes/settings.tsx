import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Settings as SettingsIcon, RotateCcw, MapPin } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-settings";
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

const fieldClass = "mt-2 min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-foreground";
const sectionClass = "space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5";

function SettingsPage() {
  const { settings, update, reset, ready, persistenceAvailable } = useSettings();
  const [locationStatus, setLocationStatus] = useState("");
  const [resetStatus, setResetStatus] = useState("");

  const updateNumber = (key: "uiFontScale" | "quranFontScale" | "hijriAdjustment", value: number) => {
    update({ [key]: value });
  };

  const useCurrentLocation = () => {
    if (!("geolocation" in navigator)) {
      setLocationStatus("المتصفح لا يدعم تحديد الموقع.");
      return;
    }
    setLocationStatus("جارٍ تحديد الموقع…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        update({ location: { latitude: coords.latitude, longitude: coords.longitude, label: "الموقع الحالي" } });
        setLocationStatus("تم حفظ إحداثيات موقعك على هذا الجهاز لاستخدامها في حساب المواقيت.");
      },
      (error) => {
        setLocationStatus(
          error.code === error.PERMISSION_DENIED
            ? "لم يُسمح بالوصول إلى الموقع. يمكنك تفعيل الإذن من إعدادات المتصفح."
            : "تعذّر تحديد الموقع الآن. تحقق من اتصال الجهاز وخدمة الموقع ثم حاول مجددًا.",
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
    );
  };

  const resetSettings = () => {
    reset();
    setResetStatus("أُعيدت إعدادات العرض والحساب إلى القيم الافتراضية. لم تُحذف بيانات الحفظ أو المفضلة.");
  };

  if (!ready) return <p role="status" className="py-8">جارٍ تحميل إعدادات سكينة…</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="الإعدادات" icon={SettingsIcon} status="ready" description="تحكم في مظهر سكينة وحجم النص وطريقة حساب مواقيت الصلاة." />

      {persistenceAvailable === false && (
        <p role="status" className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm leading-6">
          تعذّر التأكد من حفظ الإعدادات في هذا المتصفح. ستظل التغييرات ظاهرة خلال الجلسة الحالية، لكن قد لا تبقى بعد إغلاق المتصفح.
        </p>
      )}

      <section className={sectionClass} aria-labelledby="appearance-title">
        <h2 id="appearance-title" className="font-semibold text-card-foreground">المظهر وسهولة القراءة</h2>
        <label className="block text-sm font-medium">
          نمط العرض
          <select className={fieldClass} value={settings.theme} onChange={(event) => update({ theme: event.target.value as Settings["theme"] })}>
            <option value="system">حسب الجهاز</option>
            <option value="light">فاتح</option>
            <option value="dark">داكن</option>
          </select>
        </label>

        <label className="block text-sm font-medium">
          حجم خط الواجهة: {Math.round(settings.uiFontScale * 100)}٪
          <input className="mt-3 w-full accent-primary" type="range" min="0.85" max="1.4" step="0.05" value={settings.uiFontScale}
            onChange={(event) => updateNumber("uiFontScale", Number(event.target.value))} />
        </label>

        <label className="block text-sm font-medium">
          حجم خط القرآن: {Math.round(settings.quranFontScale * 100)}٪
          <input className="mt-3 w-full accent-primary" type="range" min="0.8" max="2" step="0.05" value={settings.quranFontScale}
            onChange={(event) => updateNumber("quranFontScale", Number(event.target.value))} />
        </label>

        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-border p-3 text-sm font-medium">
          <input type="checkbox" className="size-5 accent-primary" checked={settings.seniorMode}
            onChange={(event) => update({ seniorMode: event.target.checked })} />
          وضع كبار السن (خط أكبر وأزرار أوضح وقائمة مبسطة)
        </label>
      </section>

      <section className={sectionClass} aria-labelledby="prayer-settings-title">
        <h2 id="prayer-settings-title" className="font-semibold text-card-foreground">إعدادات مواقيت الصلاة</h2>
        <label className="block text-sm font-medium">
          طريقة حساب المواقيت
          <select className={fieldClass} value={settings.calculationMethod}
            onChange={(event) => update({ calculationMethod: event.target.value as Settings["calculationMethod"] })}>
            <option value="UmmAlQura">أم القرى</option>
            <option value="Egyptian">الهيئة المصرية العامة للمساحة</option>
            <option value="MuslimWorldLeague">رابطة العالم الإسلامي</option>
            <option value="Karachi">كراتشي</option>
            <option value="NorthAmerica">أمريكا الشمالية</option>
            <option value="Dubai">دبي</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          المذهب لحساب العصر
          <select className={fieldClass} value={settings.madhab}
            onChange={(event) => update({ madhab: event.target.value as Settings["madhab"] })}>
            <option value="shafi">الشافعي (ظل واحد)</option>
            <option value="hanafi">الحنفي (ظلّان)</option>
          </select>
        </label>
        <div className="space-y-2">
          <p className="text-sm font-medium">الموقع المحفوظ</p>
          <p className="text-sm text-muted-foreground">
            {settings.location
              ? `${settings.location.label ?? "موقع محفوظ"} — ${settings.location.latitude.toFixed(3)}, ${settings.location.longitude.toFixed(3)}`
              : "لم يُحفظ موقع بعد. يمكن حساب المواقيت بعد تحديد موقعك."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={useCurrentLocation}><MapPin className="me-2 size-4" />تحديد موقعي الحالي</Button>
            {settings.location && <Button type="button" variant="outline" onClick={() => update({ location: null })}>مسح الموقع</Button>}
          </div>
          {locationStatus && <p role="status" className="text-sm text-muted-foreground">{locationStatus}</p>}
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="calendar-settings-title">
        <h2 id="calendar-settings-title" className="font-semibold text-card-foreground">التقويم الهجري</h2>
        <label className="block text-sm font-medium">
          تعديل التاريخ: {settings.hijriAdjustment > 0 ? "+" : ""}{settings.hijriAdjustment} يوم
          <input className="mt-3 w-full accent-primary" type="range" min="-2" max="2" step="1" value={settings.hijriAdjustment}
            onChange={(event) => updateNumber("hijriAdjustment", Number(event.target.value))} />
        </label>
        <p className="text-xs leading-5 text-muted-foreground">يُستخدم التعديل في عرض التاريخ الهجري داخل سكينة، ولا يغيّر التاريخ الميلادي.</p>
      </section>

      <div className="space-y-2">
        <Button type="button" variant="outline" onClick={resetSettings}><RotateCcw className="me-2 size-4" />استعادة الإعدادات الافتراضية</Button>
        {resetStatus && <p role="status" className="text-sm text-muted-foreground">{resetStatus}</p>}
      </div>
    </div>
  );
}
