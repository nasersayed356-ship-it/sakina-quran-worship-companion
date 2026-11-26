import { useMemo } from "react";
import { toast } from "sonner";
import { useSettings } from "@/hooks/use-settings";
import type { DailyContentCategory, DailyContentWidgetSettings } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

const CATEGORIES: { id: DailyContentCategory; label: string; description: string }[] = [
  { id: "quran", label: "آية قرآنية", description: "نص مطابق للمصحف مع اسم السورة ورقم الآية." },
  { id: "hadith", label: "حديث موثق", description: "مع المصدر وبيان درجة الحديث والجهة التي حكمت عليه." },
  { id: "adhkar", label: "ذكر صحيح", description: "باللفظ الثابت ومصدر الذكر وموضعه." },
  { id: "benefit", label: "فائدة إسلامية موثقة", description: "مع نسبة واضحة للمؤلف أو المرجع، وتمييز النقل من التلخيص." },
];

const INTERVAL_LABELS: Record<number, string> = {
  5: "٥ دقائق",
  15: "١٥ دقيقة",
  30: "٣٠ دقيقة",
  60: "ساعة",
  120: "ساعتان",
  240: "٤ ساعات",
  360: "٦ ساعات",
  720: "١٢ ساعة",
  1440: "يوم كامل",
};

function intervalLabel(value: number) {
  return INTERVAL_LABELS[value] ?? `${value.toLocaleString("ar-EG-u-nu-arab")} دقيقة`;
}

export function DailyContentWidgetSettings() {
  const { settings, update } = useSettings();
  const widget = settings.dailyContentWidget;
  const selected = widget.selectedCategories;

  const selectedCount = useMemo(() => selected.length, [selected]);

  const updateWidget = (patch: Partial<DailyContentWidgetSettings>) => {
    update({ dailyContentWidget: { ...widget, ...patch } });
  };

  const toggleCategory = (category: DailyContentCategory, checked: boolean) => {
    const next = checked
      ? [...new Set([...selected, category])]
      : selected.filter((item) => item !== category);
    updateWidget({
      selectedCategories: next,
      ...(next.length === 0 ? { enabled: false } : {}),
    });
  };

  const updateInterval = (category: DailyContentCategory, raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const value = Math.min(1440, Math.max(5, Math.round(parsed)));
    updateWidget({
      perCategoryIntervals: { ...widget.perCategoryIntervals, [category]: value },
    });
  };

  return (
    <section aria-labelledby="daily-widget-settings-title" className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground">
      <div className="space-y-1">
        <h2 id="daily-widget-settings-title" className="text-lg font-semibold">نافذة لحظات السكينة المكتبية</h2>
        <p className="text-sm text-muted-foreground">اختر ما تريد أن يظهر بجوار ساعة Windows، وحدد أوقات ظهوره.</p>
      </div>

      <div className="rounded-xl border border-gold/40 bg-muted/40 p-3 text-sm leading-6" role="status">
        هذه الإعدادات تُحفظ على هذا الجهاز. ظهور النافذة وعملها بعد تصغير البرنامج أو إخفائه إلى جوار الساعة يتطلبان اكتمال نسخة Windows المكتبية ومحرك الخلفية؛ وهما لم يُفعّلا بعد.
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor="daily-widget-enabled">تفعيل الميزة عند جاهزية التشغيل المكتبي</Label>
          <p className="text-xs text-muted-foreground">يحفظ اختيارك، ولا يعني أن نافذة Windows تعمل الآن.</p>
        </div>
        <Switch
          id="daily-widget-enabled"
          dir="ltr"
          checked={widget.enabled}
          disabled={selectedCount === 0}
          onCheckedChange={(enabled) => updateWidget({ enabled })}
        />
      </div>

      <fieldset className="space-y-3">
        <legend className="font-semibold">أنواع المحتوى</legend>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => updateWidget({ selectedCategories: CATEGORIES.map((item) => item.id) })}>
            تحديد الكل
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => updateWidget({ selectedCategories: [], enabled: false })}
          >
            إلغاء تحديد الكل
          </Button>
          <span className="self-center text-xs text-muted-foreground">
            تم اختيار {selectedCount.toLocaleString("ar-EG-u-nu-arab")} من ٤
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {CATEGORIES.map((category) => (
            <label key={category.id} htmlFor={`daily-category-${category.id}`} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 hover:border-gold">
              <Checkbox
                id={`daily-category-${category.id}`}
                checked={selected.includes(category.id)}
                onCheckedChange={(checked) => toggleCategory(category.id, checked === true)}
                className="mt-1"
              />
              <span className="space-y-1">
                <span className="block font-medium">{category.label}</span>
                <span className="block text-xs leading-5 text-muted-foreground">{category.description}</span>
              </span>
            </label>
          ))}
        </div>
        {selectedCount === 0 && (
          <p className="text-sm text-amber-700" role="alert">اختر نوعًا واحدًا على الأقل لتفعيل نافذة المحتوى.</p>
        )}
      </fieldset>

      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="font-semibold">مواعيد العرض</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label>الفاصل الزمني المشترك</Label>
            <span className="text-sm font-medium tabular-nums">{intervalLabel(widget.intervalMinutes)}</span>
          </div>
          <Slider
            dir="rtl"
            min={5}
            max={1440}
            step={5}
            value={[widget.intervalMinutes]}
            onValueChange={([value]) => value !== undefined && updateWidget({ intervalMinutes: value })}
            aria-label="الفاصل الزمني المشترك بالدقائق"
          />
          <p className="text-xs text-muted-foreground">يُستخدم هذا الفاصل لجميع الأنواع المختارة ما لم تفعل جدولًا مستقلًا لكل نوع.</p>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="daily-widget-per-category">جدول مستقل لكل نوع</Label>
            <p className="text-xs text-muted-foreground">يسمح بتحديد فاصل مختلف للآية والحديث والذكر والفائدة.</p>
          </div>
          <Switch
            id="daily-widget-per-category"
            dir="ltr"
            checked={widget.usePerCategoryIntervals}
            onCheckedChange={(checked) => updateWidget({ usePerCategoryIntervals: checked })}
          />
        </div>

        {widget.usePerCategoryIntervals && (
          <div className="grid gap-3 sm:grid-cols-2">
            {CATEGORIES.filter((category) => selected.includes(category.id)).map((category) => (
              <div key={category.id} className="space-y-2">
                <Label htmlFor={`daily-interval-${category.id}`}>{category.label} — بالدقائق</Label>
                <Input
                  id={`daily-interval-${category.id}`}
                  type="number"
                  min={5}
                  max={1440}
                  step={5}
                  value={widget.perCategoryIntervals[category.id]}
                  onChange={(event) => updateInterval(category.id, event.target.value)}
                />
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="daily-display-start">بداية وقت العرض</Label>
            <Input id="daily-display-start" type="time" value={widget.displayStart} onChange={(event) => updateWidget({ displayStart: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="daily-display-end">نهاية وقت العرض</Label>
            <Input id="daily-display-end" type="time" value={widget.displayEnd} onChange={(event) => updateWidget({ displayEnd: event.target.value })} />
          </div>
        </div>
      </div>

      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="font-semibold">الهدوء والأذان</h3>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="daily-quiet-enabled">تفعيل ساعات الهدوء</Label>
            <p className="text-xs text-muted-foreground">لن تظهر النافذة خلال الفترة المحددة.</p>
          </div>
          <Switch id="daily-quiet-enabled" dir="ltr" checked={widget.quietHoursEnabled} onCheckedChange={(checked) => updateWidget({ quietHoursEnabled: checked })} />
        </div>
        {widget.quietHoursEnabled && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="daily-quiet-start">بداية الهدوء</Label>
              <Input id="daily-quiet-start" type="time" value={widget.quietStart} onChange={(event) => updateWidget({ quietStart: event.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="daily-quiet-end">نهاية الهدوء</Label>
              <Input id="daily-quiet-end" type="time" value={widget.quietEnd} onChange={(event) => updateWidget({ quietEnd: event.target.value })} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="daily-pause-adhan">إيقاف العرض وقت الأذان</Label>
            <p className="text-xs text-muted-foreground">يؤجل المحتوى أثناء تشغيل الأذان بدل مقاطعته.</p>
          </div>
          <Switch id="daily-pause-adhan" dir="ltr" checked={widget.pauseDuringAdhan} onCheckedChange={(checked) => updateWidget({ pauseDuringAdhan: checked })} />
        </div>
      </div>

      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="font-semibold">المحتوى وطريقة العرض</h3>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="daily-offline-only">المحتوى المحفوظ دون إنترنت فقط</Label>
            <p className="text-xs text-muted-foreground">لا يُسمح بعرض محتوى غير موجود في التخزين المحلي المعتمد.</p>
          </div>
          <Switch id="daily-offline-only" dir="ltr" checked={widget.offlineOnly} onCheckedChange={(checked) => updateWidget({ offlineOnly: checked })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="daily-presentation-mode">طريقة العرض المفضلة</Label>
          <select
            id="daily-presentation-mode"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={widget.presentationMode}
            onChange={(event) => updateWidget({ presentationMode: event.target.value as DailyContentWidgetSettings["presentationMode"] })}
          >
            <option value="popup">نافذة صغيرة بجوار الساعة</option>
            <option value="tray-panel">لوحة مختصرة تفتح من أيقونة سكينة بجوار الساعة</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="daily-snooze-minutes">مدة التأجيل بالدقائق</Label>
          <Input
            id="daily-snooze-minutes"
            type="number"
            min={1}
            max={180}
            value={widget.snoozeMinutes}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) updateWidget({ snoozeMinutes: Math.round(parsed) });
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">تُحفظ الاختيارات تلقائيًا على هذا الجهاز.</p>
        <Button type="button" variant="outline" onClick={() => {
          updateWidget({
            enabled: false,
            selectedCategories: ["quran"],
            intervalMinutes: 60,
            usePerCategoryIntervals: false,
            perCategoryIntervals: { quran: 60, hadith: 90, adhkar: 45, benefit: 120 },
            displayStart: "08:00",
            displayEnd: "22:00",
            quietHoursEnabled: true,
            quietStart: "22:00",
            quietEnd: "07:00",
            pauseDuringAdhan: true,
            offlineOnly: true,
            presentationMode: "popup",
            snoozeMinutes: 15,
          });
          toast.success("تمت استعادة إعدادات نافذة لحظات السكينة");
        }}>
          استعادة الإعدادات الافتراضية
        </Button>
      </div>
    </section>
  );
}
