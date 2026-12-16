import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { Settings as SettingsIcon } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSettings } from "@/hooks/use-settings";
import { arabicDigits } from "@/lib/numerals";
import { SETTINGS_STORAGE_KEY, type Settings } from "@/lib/settings";
import { READING_STORAGE_KEY } from "@/lib/quran-storage";
import { KHATMA_KEY, TASBIH_KEY } from "@/lib/worship";
import { REVIEW_STORAGE_KEY } from "@/lib/memorization";
import { WAKING_ADHKAR_STORAGE_KEY } from "@/lib/waking-adhkar";
import { QURAN_NOTES_STORAGE_KEY } from "@/lib/quran-study";
import { DAILY_ADHKAR_STORAGE_KEY } from "@/lib/adhkar";
import { createSakinaBackup, parseSakinaBackup, restoreSakinaBackup, type BackupRestoreResult } from "@/lib/backup";
import { decryptSakinaBackup, encryptSakinaBackup, isEncryptedSakinaBackup, MAX_BACKUP_FILE_BYTES } from "@/lib/backup-crypto";

export const Route = createLazyFileRoute("/settings")({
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

const BACKUP_KEY_LABELS: Record<string, string> = {
  [SETTINGS_STORAGE_KEY]: "الإعدادات والتفضيلات",
  [READING_STORAGE_KEY]: "موضع القراءة والعلامات",
  [KHATMA_KEY]: "خطة الختمة",
  [TASBIH_KEY]: "عدادات التسبيح",
  [REVIEW_STORAGE_KEY]: "قائمة مراجعة الحفظ",
  [WAKING_ADHKAR_STORAGE_KEY]: "تقدم أذكار الاستيقاظ",
  [QURAN_NOTES_STORAGE_KEY]: "ملاحظات التدبر المرتبطة بالآيات",
  [DAILY_ADHKAR_STORAGE_KEY]: "تقدم أذكار الصباح والمساء",
};

function SettingsPage() {
  const { settings, update, reset, persistenceAvailable } = useSettings();
  const [locating, setLocating] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [restoreReport, setRestoreReport] = useState<BackupRestoreResult | null>(null);
  const [backupPassword, setBackupPassword] = useState("");
  const [backupPasswordConfirm, setBackupPasswordConfirm] = useState("");
  const [restorePassword, setRestorePassword] = useState("");
  const [storagePersistence, setStoragePersistence] = useState<"idle" | "granted" | "denied" | "unsupported">("idle");
  const [requestingPersistence, setRequestingPersistence] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);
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
        toast.message("تم تحديد الموقع؛ راجع مؤشر الحفظ في صفحة الإعدادات.");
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
        description="تُحفظ الإعدادات محلياً على هذا الجهاز عند إتاحة التخزين في المتصفح؛ ولا تُرسل من هذه الصفحة إلى خادم."
      />

      {persistenceAvailable === false && (
        <p role="status" aria-live="polite" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-foreground">
          تعذّر حفظ الإعدادات على هذا الجهاز. قد يكون التخزين المحلي غير متاح أو محظوراً في المتصفح؛ وقد لا تبقى التغييرات بعد إغلاق الصفحة. تحقق من إعدادات المتصفح ثم أعد المحاولة.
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

      <Card title="النسخ الاحتياطي والاستعادة">
        <div className="space-y-2 rounded-xl border border-border p-3">
          <p className="text-sm text-muted-foreground">
            قد يحذف المتصفح بعض البيانات المحلية تلقائيًا عند ضغط مساحة الجهاز. يمكنك طلب تخزين دائم لهذا الموقع؛ القرار للمتصفح ولا يمنع حذف البيانات يدويًا أو فقدان الجهاز.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={requestingPersistence || storagePersistence === "granted"}
              onClick={async () => {
                if (!navigator.storage?.persist) {
                  setStoragePersistence("unsupported");
                  toast.message("هذا المتصفح لا يتيح طلب التخزين الدائم.");
                  return;
                }
                setRequestingPersistence(true);
                try {
                  const granted = await navigator.storage.persist();
                  setStoragePersistence(granted ? "granted" : "denied");
                  toast.message(granted
                    ? "وافق المتصفح على التخزين الدائم لهذا الموقع، مع بقاء النسخ الاحتياطي مهمًا."
                    : "لم يمنح المتصفح التخزين الدائم؛ احتفظ بنسخة احتياطية خارج الجهاز.");
                } catch {
                  setStoragePersistence("denied");
                  toast.error("تعذّر التحقق من طلب التخزين الدائم.");
                } finally {
                  setRequestingPersistence(false);
                }
              }}
            >
              {requestingPersistence ? "جارٍ طلب الحماية…" : storagePersistence === "granted" ? "التخزين الدائم مُفعّل" : "طلب التخزين الدائم"}
            </Button>
            {storagePersistence === "denied" && <span role="status" className="text-xs text-muted-foreground">لم يمنح المتصفح الطلب.</span>}
            {storagePersistence === "unsupported" && <span role="status" className="text-xs text-muted-foreground">غير مدعوم في هذا المتصفح.</span>}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          أنشئ ملفًا مشفّرًا يحفظ إعداداتك وموضع القراءة والعلامات والختمة والتسبيح ومراجعة الحفظ وتسجيلاتك الصوتية. يجري التشفير على جهازك ولا يُرسل الملف إلى أي خادم.
        </p>
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          استخدم كلمة مرور قوية واحفظها في مكان آمن؛ لا يمكن استعادة الملف المشفّر دونها، ولا تحتفظ سكينة بكلمة المرور. يتضمن الملف بياناتك المحلية المدعومة والتسجيلات، وقد يحتوي موقعك المحفوظ. لا يتضمن كلمات المرور أو رموز الدخول. الاستعادة تضيف العناصر غير الموجودة فقط ولا تستبدل بيانات الجهاز. الحد الأقصى للنسخة 50 ميجابايت لحماية ذاكرة الهاتف والمتصفح.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="backup-password">كلمة مرور النسخة الجديدة</Label>
            <input
              id="backup-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              value={backupPassword}
              onChange={(event) => setBackupPassword(event.currentTarget.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              dir="auto"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="backup-password-confirm">تأكيد كلمة المرور</Label>
            <input
              id="backup-password-confirm"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              value={backupPasswordConfirm}
              onChange={(event) => setBackupPasswordConfirm(event.currentTarget.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              dir="auto"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            disabled={backupBusy || persistenceAvailable === false}
            onClick={async () => {
              if (backupPassword.length < 12) {
                toast.error("كلمة المرور يجب ألا تقل عن 12 حرفًا.");
                return;
              }
              if (backupPassword !== backupPasswordConfirm) {
                toast.error("كلمتا المرور غير متطابقتين.");
                return;
              }
              setBackupBusy(true);
              try {
                const backup = await createSakinaBackup(window.localStorage);
                const encrypted = await encryptSakinaBackup(backup, backupPassword);
                const blob = new Blob([encrypted], { type: "application/json;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `sakina-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                toast.success("تم إنشاء نسخة احتياطية مشفّرة على جهازك.");
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "تعذّر إنشاء النسخة الاحتياطية.");
              } finally {
                setBackupPassword("");
                setBackupPasswordConfirm("");
                setBackupBusy(false);
              }
            }}
          >
            إنشاء نسخة مشفّرة
          </Button>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:max-w-sm">
            <Label htmlFor="restore-backup-password">كلمة مرور الاستعادة</Label>
            <input
              id="restore-backup-password"
              type="password"
              autoComplete="current-password"
              maxLength={1024}
              value={restorePassword}
              onChange={(event) => setRestorePassword(event.currentTarget.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              dir="auto"
            />
            <Button variant="outline" disabled={backupBusy} onClick={() => backupInputRef.current?.click()}>
              اختيار ملف واستعادة
            </Button>
          </div>
          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="اختيار ملف نسخة سكينة الاحتياطية"
            onChange={async (event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (!file) return;
              setRestoreReport(null);
              setBackupBusy(true);
              try {
                if (file.size > MAX_BACKUP_FILE_BYTES) {
                  throw new Error("حجم ملف النسخة يتجاوز الحد المدعوم البالغ 50 ميجابايت.");
                }
                const raw = await file.text();
                const encrypted = isEncryptedSakinaBackup(raw);
                const backup = encrypted
                  ? await decryptSakinaBackup(raw, restorePassword)
                  : parseSakinaBackup(raw);
                const date = new Date(backup.createdAt).toLocaleString("ar-EG");
                const legacyWarning = encrypted
                  ? ""
                  : "\nتنبيه: هذا ملف قديم غير مشفّر. لا تتابع إلا إذا كنت تثق بمصدره.";
                const accepted = window.confirm(
                  `النسخة بتاريخ ${date}. تحتوي ${Object.keys(backup.localData).length} مجموعات بيانات و${backup.recordings.length} تسجيلات مكتملة و${backup.recordingDrafts.length} مسودات تسجيل صوتي. ستُضاف البيانات غير الموجودة فقط، وستُترك بيانات هذا الجهاز كما هي.${legacyWarning} هل تريد المتابعة؟`,
                );
                if (!accepted) return;
                const result = await restoreSakinaBackup(backup, window.localStorage);
                setRestoreReport(result);
                toast.message("اكتملت محاولة الاستعادة. راجع التقرير أسفل أدوات النسخ الاحتياطي، ثم حدّث الصفحة لتحميل البيانات المستعادة.");
                setRestorePassword("");
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "تعذّرت استعادة النسخة الاحتياطية.");
              } finally {
                setRestorePassword("");
                setBackupBusy(false);
              }
            }}
          />
        </div>
        {restoreReport && (
          <section className="space-y-3 rounded-xl border border-border bg-muted/40 p-4" role="status" aria-live="polite">
            <div>
              <h3 className="font-semibold text-foreground">تقرير الاستعادة</h3>
              <p className="mt-1 text-sm text-muted-foreground">أُضيفت العناصر غير الموجودة فقط، ولم تُستبدل أي بيانات كانت موجودة على هذا الجهاز.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-background p-3">
                <p className="text-sm font-medium">بيانات التطبيق</p>
                <p className="mt-1 text-sm text-muted-foreground">أُضيفت: {restoreReport.restoredKeys.length} مجموعات</p>
                <p className="text-sm text-muted-foreground">تُركت كما هي: {restoreReport.skippedKeys.length} مجموعات</p>
                {restoreReport.restoredKeys.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                    {restoreReport.restoredKeys.map((key) => <li key={key}>{BACKUP_KEY_LABELS[key] ?? key}</li>)}
                  </ul>
                )}
                {restoreReport.skippedKeys.length > 0 && (
                  <div className="mt-2 text-sm">
                    <p className="font-medium">لم تُستبدل (موجودة مسبقًا):</p>
                    <ul className="list-disc space-y-1 ps-5">
                      {restoreReport.skippedKeys.map((key) => <li key={key}>{BACKUP_KEY_LABELS[key] ?? key}</li>)}
                    </ul>
                  </div>
                )}
              </div>
              <div className="rounded-lg bg-background p-3">
                <p className="text-sm font-medium">التسجيلات الصوتية</p>
                <p className="mt-1 text-sm text-muted-foreground">تم استيراد: {restoreReport.importedRecordings} تسجيلات</p>
                <p className="text-sm text-muted-foreground">تم تجاوز: {restoreReport.skippedRecordings} تسجيلات لوجود المعرّف مسبقًا على هذا الجهاز</p>
                <p className="mt-2 text-sm text-muted-foreground">مسودات الحفظ الصوتية: استُوردت {restoreReport.importedRecordingDrafts}، وتُركت كما هي {restoreReport.skippedRecordingDrafts} لوجودها مسبقًا.</p>
                {restoreReport.incompleteSkipped > 0 && (
                  <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                    تنبيه: {restoreReport.incompleteSkipped} معرّفًا متعارضًا لديه بيانات غير مكتملة (بيانات وصفية بلا ملف صوتي، أو ملف صوتي بلا بيانات وصفية). لم نستبدل أو نحذف أي جزء؛ افحص التسجيلات على الجهاز يدويًا قبل اتخاذ أي إجراء.
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">قد تحتاج إلى تحديث الصفحة حتى تظهر مواضع القراءة والختمة والتسجيلات المستعادة في أقسامها.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
              تحديث سكينة بعد الاستعادة
            </Button>
          </section>
        )}
        <p className="text-xs text-muted-foreground">
          يمكن استيراد النسخ القديمة غير المشفّرة، لكن سيظهر تحذير قبل الاستعادة. لا تخلط بين كلمة مرور النسخة وكلمة مرور حسابك.
        </p>
      </Card>

      <Button
        variant="outline"
        onClick={() => {
          reset();
          toast.message("أُعيدت الإعدادات الافتراضية؛ وتظهر حالة الحفظ أعلى الصفحة.");
        }}
      >
        إعادة الإعدادات الافتراضية
      </Button>
    </div>
  );
}
