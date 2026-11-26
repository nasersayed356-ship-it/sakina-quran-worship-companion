import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, Settings as SettingsIcon } from "lucide-react";
import { useState, type ReactNode, type ChangeEvent } from "react";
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
import { downloadLocalBackup, previewLocalBackupFile, type LocalBackupPreview } from "@/lib/backup";
import type { RecordingConflictPolicy } from "@/lib/restore-import";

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
    <section className="sakina-surface space-y-4 rounded-2xl border border-gold/20 bg-card/75 p-5 shadow-sm shadow-emerald/5 backdrop-blur-sm">
      <h2 className="font-semibold text-card-foreground">{title}</h2>
      {children}
    </section>
  );
}

function SettingsPage() {
  const { settings, update, reset } = useSettings();
  const [locating, setLocating] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [checkingBackup, setCheckingBackup] = useState(false);
  const [backupPreview, setBackupPreview] = useState<LocalBackupPreview | null>(null);
  const [restorePolicy, setRestorePolicy] = useState<RecordingConflictPolicy | "">("");
  const navigate = useNavigate();

  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast.error("المتصفح لا يدعم تحديد الموقع");
      return;
    }
    setLocating(true);
    try {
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
        toast.success("تم تحديث الموقع؛ يجري حفظه محليًا");
        },
        (err) => {
        setLocating(false);
        toast.error(err.code === err.PERMISSION_DENIED ? "تم رفض إذن الموقع" : "تعذّر تحديد الموقع");
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
      );
    } catch {
      setLocating(false);
      toast.error("تعذّر بدء خدمة تحديد الموقع؛ تحقق من أذونات المتصفح والاتصال الآمن");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الإعدادات"
        icon={SettingsIcon}
        status="ready"
        description="تُحفظ جميع الإعدادات تلقائياً على هذا الجهاز فقط، ولا تُرسل لأي خادم."
      />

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
            aria-label="حجم خط الواجهة"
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
            aria-label="حجم خط المصحف"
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
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => update({ location: null })}>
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

      <Card title="النسخ الاحتياطي لبياناتك">
        <p className="text-sm text-muted-foreground">
          أنشئ ملفًا على جهازك يحفظ موضع القراءة والعلامات المرجعية والإعدادات والختمة والتسبيح ومتابعة الأذكار وقائمة المراجعة والتسجيلات الصوتية الشخصية.
        </p>
        <p className="text-xs text-muted-foreground">
          تتم العملية محليًا على هذا الجهاز دون رفع بياناتك إلى أي خادم. احفظ الملف في مكان آمن؛ فالنسخة الواحدة تدعم تسجيلات صوتية بإجمالي يصل إلى ٣٢ ميجابايت. هذه النسخة مخصصة للتصدير حاليًا، والاستعادة الآمنة ستُضاف بعد اختبارها.
        </p>
        <Button
          className="min-h-11 w-full sm:w-auto"
          disabled={exportingBackup}
          onClick={async () => {
            setExportingBackup(true);
            try {
              await downloadLocalBackup();
              toast.success("تم تجهيز ملف النسخة الاحتياطية وتنزيله");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "تعذّر إنشاء النسخة الاحتياطية");
            } finally {
              setExportingBackup(false);
            }
          }}
        >
          <Download className="me-2 h-4 w-4" />
          {exportingBackup ? "جارٍ إنشاء النسخة…" : "تنزيل نسخة احتياطية"}
        </Button>
      </Card>


      <Card title="فحص نسخة احتياطية قبل الاستعادة">
        <p className="text-sm text-muted-foreground">
          اختر ملف نسخة سكينة لقراءة محتوياته والتحقق من سلامته فقط. لن تُعدّل هذه الخطوة أي بيانات محفوظة على الجهاز، ولن تستبدل شيئًا.
        </p>
        <input
          type="file"
          accept=".json,application/json"
          aria-label="اختيار ملف نسخة سكينة الاحتياطية"
          disabled={checkingBackup}
          className="block min-h-11 w-full text-sm file:me-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:font-medium file:text-primary-foreground"
          onChange={async (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            setBackupPreview(null);
            setRestorePolicy("");
            if (!file) return;
            setCheckingBackup(true);
            try {
              const preview = await previewLocalBackupFile(file);
              setBackupPreview(preview);
              toast.success("اجتاز الملف فحص البنية والبيانات؛ لم تتم استعادة أي شيء");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "تعذّر فحص ملف النسخة");
            } finally {
              setCheckingBackup(false);
              event.target.value = "";
            }
          }}
        />
        {checkingBackup && <p className="text-sm text-muted-foreground" role="status">جارٍ فحص الملف محليًا…</p>}
        {backupPreview && (
          <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm" aria-live="polite">
            <p className="font-semibold">نتيجة الفحص: الملف صالح مبدئيًا للاستعادة</p>
            <p>تاريخ إنشاء النسخة: {new Date(backupPreview.createdAt).toLocaleString("ar-EG")}</p>
            <div className="grid grid-cols-2 gap-2">
              <p>العلامات المرجعية: {arabicDigits(backupPreview.bookmarks)}</p>
              <p>عناصر المراجعة: {arabicDigits(backupPreview.reviewItems)}</p>
              <p>أيام الختمة المنجزة: {arabicDigits(backupPreview.completedKhatmaDays)}</p>
              <p>عدادات التسبيح: {arabicDigits(backupPreview.tasbihCounters)}</p>
              <p>متابعات الأذكار: {arabicDigits(backupPreview.adhkarCounters)}</p>
              <p>التسجيلات الصوتية في النسخة: {arabicDigits(backupPreview.recordings)}</p>
              <p>معرّفات تسجيل متعارضة مع الجهاز الحالي: {arabicDigits(backupPreview.existingRecordingConflicts)}</p>
            </div>
            <p>حجم الصوتيات: {arabicDigits((backupPreview.totalAudioBytes / (1024 * 1024)).toFixed(2))} ميجابايت</p>
            <div className="space-y-3 border-t border-border pt-3">
              <p className="font-medium">كيف تريد التعامل مع التسجيلات عند الاستعادة؟</p>
              <Select value={restorePolicy} onValueChange={(value) => setRestorePolicy(value as RecordingConflictPolicy)}>
                <SelectTrigger className="w-full" aria-label="سياسة التسجيلات المتعارضة">
                  <SelectValue placeholder="اختر سياسة التعامل مع التسجيلات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preserve-existing-recordings">الاحتفاظ بالتسجيلات الموجودة وإضافة غير المتعارض</SelectItem>
                  <SelectItem value="replace-recordings">استبدال مكتبة التسجيلات بالكامل بتسجيلات النسخة</SelectItem>
                </SelectContent>
              </Select>
              {restorePolicy === "preserve-existing-recordings" && (
                <p className="text-xs text-muted-foreground">
                  في المعاينة فقط: ستبقى تسجيلات هذا الجهاز، وستُتجاوز معرّفات النسخة المتعارضة ويُضاف غير المتعارض.
                </p>
              )}
              {restorePolicy === "replace-recordings" && (
                <p className="text-xs text-muted-foreground">
                  في المعاينة فقط: ستُستبدل مكتبة التسجيلات الحالية بالكامل بمكتبة النسخة الاحتياطية؛ قد تفقد تسجيلات أُنشئت بعد تاريخ النسخة.
                </p>
              )}
              <Button type="button" className="w-full sm:w-auto" disabled>
                الاستعادة غير مفعّلة حاليًا
              </Button>
              <p className="text-xs text-muted-foreground">
                اختيار السياسة هنا لا ينفّذ أي تغيير ولا يستدعي محرك الاستعادة. هذه واجهة مراجعة فقط؛ سيظل التنفيذ معطّلًا إلى أن تكتمل المراجعة وتحصل آلية الاستعادة على موافقة صريحة.
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              فحص الملف للقراءة فقط: لم تُكتب أي بيانات ولم تُستعد التسجيلات. عدد التعارضات يُحسب وقت المعاينة، وسيُعاد التحقق منه داخل قفل الاستعادة قبل أي تنفيذ مستقبلي.
            </p>
          </div>
        )}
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
