import { useState } from "react";
import { BookOpen, Clock, Headphones, Mic, ShieldCheck, Type } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useSettings } from "@/hooks/use-settings";

const STEPS = [
  { icon: BookOpen, title: "مرحبًا بك في سكينة", body: "مصحف بنص عثماني موثّق من مصدر معتمد، مع البحث في السور وحفظ موضع القراءة والعلامات المرجعية." },
  { icon: Headphones, title: "استمع إلى التلاوات", body: "تلاوات حقيقية لقرّاء معروفين، ويستمر الاستماع أثناء تنقلك بين الصفحات." },
  { icon: Mic, title: "التسميع والحفظ", body: "سجّل تلاوتك واختبر حفظك، وتبقى تسجيلاتك على جهازك ولا تُرفع إلى أي مكان." },
  { icon: Clock, title: "مواقيت الصلاة والقبلة والختمة", body: "مواقيت وقيام الليل واتجاه القبلة تُحسب على جهازك، مع خطة لختم القرآن." },
  { icon: ShieldCheck, title: "بلا حساب وبخصوصية تامة", body: "يمكنك استخدام سكينة كاملًا دون إنشاء حساب. بياناتك محفوظة على هذا الجهاز." },
];

/** Optional first-run tour; skipping or finishing just marks it done. */
export function Onboarding() {
  const { settings, ready, update } = useSettings();
  const [step, setStep] = useState(0);
  if (!ready || settings.onboardingDone) return null;
  const s = STEPS[step];
  if (!s) return null;
  const last = step === STEPS.length - 1;
  const finish = () => {
    update({ onboardingDone: true });
    setStep(0);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && finish()}>
      <DialogContent dir="rtl" className="text-start sm:max-w-md">
        <div className="flex flex-col items-center gap-4 pt-2 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <s.icon className="size-8" aria-hidden />
          </span>
          <DialogTitle className="font-display text-2xl">{s.title}</DialogTitle>
          <DialogDescription className="text-base leading-8">{s.body}</DialogDescription>
          {last && (
            <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-card/70 p-3 text-start shadow-sm backdrop-blur-sm">
              <Label htmlFor="onb-senior" className="flex items-center gap-2"><Type className="size-5 text-primary" aria-hidden />وضع كبار السن (خط أكبر وقائمة مبسطة)</Label>
              <Switch id="onb-senior" dir="ltr" checked={settings.seniorMode} onCheckedChange={(v) => update({ seniorMode: v })} />
            </div>
          )}
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {(step + 1).toLocaleString("ar-EG-u-nu-arab")} من {STEPS.length.toLocaleString("ar-EG-u-nu-arab")}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" onClick={finish}>تخطي</Button>
          <div className="flex gap-2">
            {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>السابق</Button>}
            <Button onClick={() => (last ? finish() : setStep(step + 1))}>{last ? "ابدأ استخدام سكينة" : "التالي"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
