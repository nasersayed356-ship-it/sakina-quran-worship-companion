import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, RotateCcw, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-settings";
import {
  PRAYER_NAMES, formatCountdown, formatTime, khatmaPortions, loadKhatma, loadTasbih, nextPrayer, nightTimes, normalizeHeading,
  prayerTimes, qiblaBearing, khatmaDayIndex, saveKhatma, saveTasbih, type KhatmaPlan,
} from "@/lib/worship";

import { NumericInput } from "@/components/NumericInput";
import { arabicDigits } from "@/lib/numerals";

function useNow(ms = 30000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

const card = "rounded-2xl border border-gold/20 bg-card/75 p-4 shadow-sm shadow-emerald/5 backdrop-blur-sm";

function NeedLocation({ children }: { children: (loc: NonNullable<ReturnType<typeof useSettings>["settings"]["location"]>) => ReactNode }) {
  const { settings, ready } = useSettings();
  if (!ready) return <p role="status">جارٍ تحميل الإعدادات…</p>;
  if (!settings.location) return <div className={card + " space-y-3"} role="status">
    <p className="flex items-center gap-2 font-medium"><MapPin className="size-5 text-primary" />يلزم تحديد موقعك أولًا</p>
    <p className="text-sm text-muted-foreground">تُحسب المواقيت والقبلة على جهازك من إحداثيات موقعك فقط، ولا يُرسل الموقع إلى أي خادم. احفظه من صفحة الإعدادات.</p>
    <Button asChild><Link to="/settings">فتح الإعدادات وتحديد الموقع</Link></Button>
  </div>;
  return <>{children(settings.location)}</>;
}

function CalcNote() {
  return <p className="text-xs leading-6 text-muted-foreground">الحساب فلكي على الجهاز بمكتبة adhan مفتوحة المصدر، وفق طريقة الحساب والمذهب المختارين في الإعدادات. قد تختلف دقائق قليلة عن تقويم مسجدك المحلي. التنبيهات والأذان في الخلفية غير متوفرة في نسخة الويب.</p>;
}

export function PrayerTimesView() {
  const { settings } = useSettings();
  const now = useNow();
  return <NeedLocation>{(loc) => {
    if (!now) return null;
    const t = prayerTimes(loc, now, settings);
    const next = nextPrayer(loc, now, settings);
    return <div className="space-y-4">
      <div className={card + " bg-primary text-primary-foreground"} role="status">
        <p className="text-sm opacity-80">الصلاة القادمة</p>
        <p className="font-display text-3xl">{PRAYER_NAMES[next.key]} · {formatTime(next.time)}</p>
        <p className="text-sm">بعد {formatCountdown(next.time.getTime() - now.getTime())}</p>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-gold/20 bg-card/75 shadow-sm shadow-emerald/5 backdrop-blur-sm">
        {(Object.keys(PRAYER_NAMES) as (keyof typeof PRAYER_NAMES)[]).map((k) => <li key={k} className={"flex justify-between p-4 " + (k === next.key ? "font-bold text-primary" : "")}>
          <span>{PRAYER_NAMES[k]}</span><span className="tabular-nums">{formatTime(t[k])}</span></li>)}
      </ul>
      <p className="text-xs text-muted-foreground">الموقع: {loc.label ?? "محفوظ"} (<bdi dir="ltr">{arabicDigits(loc.latitude)}، {arabicDigits(loc.longitude)}</bdi>) · <Link className="underline" to="/settings">تغيير</Link></p>
      <CalcNote />
    </div>;
  }}</NeedLocation>;
}

export function QiyamView() {
  const { settings } = useSettings();
  const now = useNow();
  return <NeedLocation>{(loc) => {
    if (!now) return null;
    // Before today's Fajr, the relevant night began yesterday.
    const base = new Date(now);
    if (now < prayerTimes(loc, now, settings).fajr) base.setDate(base.getDate() - 1);
    const n = nightTimes(loc, base, settings);
    const rows: [string, Date][] = [["المغرب (بداية الليل)", n.maghrib], ["منتصف الليل", n.midnight], ["بداية الثلث الأخير", n.lastThird], ["الفجر (نهاية الليل)", n.fajr]];
    const inLastThird = now >= n.lastThird && now < n.fajr;
    return <div className="space-y-4">
      <div className={card} role="status"><p className="font-medium">{inLastThird ? "أنت الآن في الثلث الأخير من الليل" : now < n.lastThird ? `يبدأ الثلث الأخير بعد ${formatCountdown(n.lastThird.getTime() - now.getTime())}` : "انتهى الليل؛ تظهر ليلة اليوم بعد المغرب"}</p></div>
      <ul className="divide-y divide-border rounded-2xl border border-gold/20 bg-card/75 shadow-sm shadow-emerald/5 backdrop-blur-sm">{rows.map(([l, d]) => <li key={l} className="flex justify-between p-4"><span>{l}</span><span className="tabular-nums">{formatTime(d)}</span></li>)}</ul>
      <p className="text-xs leading-6 text-muted-foreground">الليل محسوب من المغرب إلى الفجر التالي ومقسوم إلى أثلاث. لا توجد منبّهات في نسخة الويب.</p>
      <CalcNote />
    </div>;
  }}</NeedLocation>;
}

type Orient = DeviceOrientationEvent & { webkitCompassHeading?: number };
export function QiblaView() {
  const [heading, setHeading] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "on" | "denied" | "unsupported" | "no-signal">("idle");
  useEffect(() => {
    if (state !== "on" || heading !== null) return;
    const timeout = window.setTimeout(() => setState("no-signal"), 8000);
    return () => window.clearTimeout(timeout);
  }, [state, heading]);
  useEffect(() => {
    if (state !== "on") return;
    const h = (e: Orient) => {
      const raw = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
      if (raw != null) {
        const normalized = normalizeHeading(raw);
        if (normalized != null) setHeading(normalized);
      }
    };
    const ev = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    window.addEventListener(ev, h as EventListener);
    return () => window.removeEventListener(ev, h as EventListener);
  }, [state]);
  const start = async () => {
    setHeading(null);
    if (typeof DeviceOrientationEvent === "undefined") return setState("unsupported");
    const req = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (req) { try { if ((await req()) !== "granted") return setState("denied"); } catch { return setState("denied"); } }
    setState("on");
  };
  return <NeedLocation>{(loc) => {
    const q = qiblaBearing(loc);
    const rot = heading == null ? q : q - heading;
    return <div className="space-y-4">
      <div className={card + " text-center"}>
        <p className="text-sm text-muted-foreground">اتجاه القبلة من الشمال الجغرافي</p>
        <p className="font-display text-5xl text-primary tabular-nums">{Math.round(q).toLocaleString("ar-EG-u-nu-arab")}°</p>
        <div className="relative mx-auto mt-4 aspect-square w-full max-w-56 overflow-hidden rounded-full border-4 border-gold" aria-hidden>
          <span className="absolute inset-x-0 top-1 text-center text-xs">{heading == null ? "ش" : ""}</span>
          <div className="absolute inset-0 flex justify-center transition-transform" style={{ transform: `rotate(${rot}deg)` }}>
            <div className="mt-3 h-24 w-1.5 rounded bg-emerald" />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{heading == null ? "السهم يشير إلى القبلة بالنسبة لأعلى الدائرة كشمال." : `اتجاه الجهاز ${Math.round(heading).toLocaleString("ar-EG-u-nu-arab")}° — وجّه الهاتف حتى يشير السهم إلى الأعلى.`}</p>
      </div>
      {state !== "on" && <Button onClick={start}><Compass />{state === "idle" ? "تفعيل البوصلة (على الهاتف)" : "إعادة محاولة البوصلة"}</Button>}
      {state === "on" && heading == null && <p role="status" className="text-sm">بانتظار قراءة البوصلة…</p>}
      {state === "on" && heading !== null && <Button variant="outline" onClick={() => { setHeading(null); setState("idle"); }}>إيقاف البوصلة</Button>}
      {state === "no-signal" && <p role="alert" className="text-sm text-destructive">لم تصل قراءة من مستشعر الاتجاه خلال ٨ ثوانٍ. تحقق من دعم الجهاز وإذن المستشعر، ثم أعد المحاولة.</p>}
      {state === "denied" && <p role="alert" className="text-sm text-destructive">رُفض إذن مستشعر الحركة. اسمح به من إعدادات المتصفح ثم أعد المحاولة.</p>}
      {state === "unsupported" && <p role="alert" className="text-sm text-destructive">هذا المتصفح لا يدعم البوصلة؛ استخدم الدرجة الظاهرة مع بوصلة أخرى.</p>}
      <p className="text-xs leading-6 text-muted-foreground">الدرجة محسوبة رياضيًا من موقعك. دقة البوصلة تتأثر بالمعادن والمغناطيس؛ عايرها بتحريك الهاتف على شكل ٨.</p>
    </div>;
  }}</NeedLocation>;
}

const TASBIH = [
  { id: "subhan", text: "سُبْحَانَ اللَّهِ", target: 33 },
  { id: "hamd", text: "الْحَمْدُ لِلَّهِ", target: 33 },
  { id: "akbar", text: "اللَّهُ أَكْبَرُ", target: 33 },
];
export function TasbihView() {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => setCounts(loadTasbih(window.localStorage)), []);
  const set = async (next: Record<string, number>) => { setCounts(next); setError(!await saveTasbih(window.localStorage, next)); };
  if (!counts) return null;
  return <div className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-3">{TASBIH.map((d) => { const c = counts[d.id] ?? 0; return <div key={d.id} className={card + " text-center space-y-2"}>
      <p className="font-display text-2xl">{d.text}</p>
      <button type="button" aria-label={`تسبيح: ${d.text}`} onClick={() => { void set({ ...counts, [d.id]: c + 1 }); }} className={"mx-auto grid size-24 place-items-center rounded-full text-3xl tabular-nums " + (c >= d.target ? "bg-emerald text-emerald-foreground" : "bg-primary text-primary-foreground")}>{c.toLocaleString("ar-EG-u-nu-arab")}</button>
      <p className="text-xs text-muted-foreground">{c >= d.target ? "اكتمل العدد" : `الهدف ${d.target.toLocaleString("ar-EG-u-nu-arab")}`}</p>
      <Button className="min-h-11" variant="ghost" size="sm" aria-label={`تصفير عداد ${d.text}`} onClick={() => { void set({ ...counts, [d.id]: 0 }); }}><RotateCcw />تصفير</Button>
    </div>; })}</div>
    {error && <p role="alert" className="text-sm text-destructive">تعذّر حفظ العدّاد على الجهاز.</p>}
    <p className="text-xs leading-6 text-muted-foreground">التسبيح والتحميد والتكبير ثلاثًا وثلاثين دبر كل صلاة — صحيح مسلم (٥٩٧). يُحفظ العدد على هذا الجهاز فقط.</p>
  </div>;
}

export function KhatmaView({ counts, names }: { counts: number[]; names: string[] }) {
  const now = useNow(60_000);
  const [plan, setPlan] = useState<KhatmaPlan | null | undefined>(undefined);
  const [days, setDays] = useState("30");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setPlan(loadKhatma(window.localStorage)), []);
  const portions = useMemo(() => plan ? khatmaPortions(counts, plan.days) : [], [plan, counts]);
  const persist = async (p: KhatmaPlan | null) => { if (await saveKhatma(window.localStorage, p)) { setPlan(p); setError(null); } else setError("تعذّر الحفظ على الجهاز."); };
  if (plan === undefined) return null;
  if (!plan) return <form className={card + " space-y-3"} onSubmit={async (e) => { e.preventDefault(); const n = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 365) return setError("أدخل عددًا صحيحًا من ١ إلى ٣٦٥.");
    const d = new Date(); await persist({ days: n, start: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, done: [] }); }}>
    <label className="block text-sm font-medium" htmlFor="kd">أختم القرآن في (يوم)</label>
    <NumericInput id="kd" value={days} onValueChange={setDays} />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit">إنشاء الخطة</Button>
    <p className="text-xs text-muted-foreground">تُقسم آيات المصحف (٦٢٣٦ آية) بالتساوي على الأيام. تُحفظ الخطة على هذا الجهاز.</p>
  </form>;
  const ref = (r: { surah: number; ayah: number }) => `${names[r.surah - 1]} ${r.ayah.toLocaleString("ar-EG-u-nu-arab")}`;
  const today = khatmaDayIndex(plan, now ?? new Date()) ?? -1;
  const completed = new Set(plan.done.filter((day) => Number.isInteger(day) && day >= 0 && day < plan.days)).size;
  return <div className="space-y-4">
    <div className={card} role="status"><p className="font-medium">أُنجز {completed.toLocaleString("ar-EG-u-nu-arab")} من {plan.days.toLocaleString("ar-EG-u-nu-arab")} وِردًا</p>
      <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-emerald" style={{ width: `${(completed / plan.days) * 100}%` }} /></div></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <ol className="divide-y divide-border rounded-2xl border border-gold/20 bg-card/75 shadow-sm shadow-emerald/5 backdrop-blur-sm">{portions.map((p, i) => { const done = plan.done.includes(i); return <li key={i} className={"flex flex-wrap items-center gap-2 p-3 " + (i === today ? "bg-secondary" : "")}>
      <span className="w-16 text-sm">اليوم {(i + 1).toLocaleString("ar-EG-u-nu-arab")}</span>
      <Link className="inline-flex min-h-11 min-w-0 flex-1 items-center text-sm text-primary underline" to="/quran" search={{ surah: p.from.surah, ayah: p.from.ayah }}>{ref(p.from)} ← {ref(p.to)}</Link>
      <Button className="min-h-11" size="sm" variant={done ? "default" : "outline"} aria-pressed={done} onClick={() => { void persist({ ...plan, done: done ? plan.done.filter((x) => x !== i) : [...plan.done, i] }); }}>{done ? "تمّ ✓" : "تحديد كمنجز"}</Button>
    </li>; })}</ol>
    <Button className="min-h-11" variant="outline" onClick={() => { if (window.confirm("حذف الخطة الحالية وتقدّمها؟")) void persist(null); }}>حذف الخطة والبدء من جديد</Button>
  </div>;
}
