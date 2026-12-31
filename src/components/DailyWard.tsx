import { useEffect, useState } from "react";
import { BookOpen, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DAILY_WARD_STORAGE_KEY, emptyDailyWard, loadDailyWard, localDayKey, pagesCompletedOn, recordCompletedPage, saveDailyWard, setDailyGoal, type DailyWardState } from "@/lib/daily-ward";

const ar = (value: number) => value.toLocaleString("ar-EG-u-nu-arab");

export function DailyWard({ day = localDayKey(new Date()) }: { day?: string }) {
  const [state, setState] = useState<DailyWardState>(emptyDailyWard);
  const [goalInput, setGoalInput] = useState("3");
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const loaded = loadDailyWard(window.localStorage);
      // Probe access explicitly; loadDailyWard safely falls back on malformed data.
      window.localStorage.getItem(DAILY_WARD_STORAGE_KEY);
      setState(loaded);
      setGoalInput(String(loaded.goalPages));
      setStorageReady(true);
    } catch {
      setStorageReady(false);
      setStorageError(true);
    }
  }, []);

  const completed = pagesCompletedOn(state, day);
  const percent = Math.min(100, Math.round((completed / state.goalPages) * 100));

  const persist = (next: DailyWardState) => {
    try {
      const ok = saveDailyWard(window.localStorage, next);
      setState(next);
      setStorageError(!ok);
    } catch {
      setStorageError(true);
    }
  };

  const saveGoal = () => {
    const goal = Number(goalInput);
    if (!Number.isInteger(goal) || goal < 1 || goal > 30) {
      setGoalInput(String(state.goalPages));
      return;
    }
    persist(setDailyGoal(state, goal));
  };

  return (
    <section aria-labelledby="daily-ward-title" className="rounded-2xl border border-gold/40 bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="daily-ward-title" className="flex items-center gap-2 font-semibold"><BookOpen className="size-5 text-primary" aria-hidden />وردي الذي لا أنساه</h3>
        <span className="text-xs text-muted-foreground">تسجيل يدوي لما أتممت قراءته</span>
      </div>
      {!storageReady ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">جارٍ استعادة الورد اليومي…</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="space-y-1 text-sm">هدفي اليومي (صفحات)
              <Input className="w-24" type="number" min={1} max={30} value={goalInput} onChange={(event) => setGoalInput(event.target.value)} onBlur={saveGoal} onKeyDown={(event) => { if (event.key === "Enter") saveGoal(); }} aria-label="عدد صفحات الورد اليومي" />
            </label>
            <div className="ms-auto text-end">
              <p className="font-display text-2xl">{ar(completed)} / {ar(state.goalPages)}</p>
              <p className="text-xs text-muted-foreground">صفحات أتممتها اليوم</p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="إنجاز الورد اليومي" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="h-full rounded-full bg-emerald transition-[width]" style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => persist(recordCompletedPage(state, day, 1))} disabled={completed >= 604}><Plus />أتممت صفحة</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => persist(recordCompletedPage(state, day, -1))} disabled={completed === 0}><Minus />تراجع</Button>
            {completed >= state.goalPages && <span className="text-sm font-medium text-primary" role="status">أحسنت، أتممت هدف اليوم.</span>}
          </div>
          {storageError && <p role="alert" className="mt-2 text-xs text-destructive">تعذّر حفظ الورد على هذا الجهاز.</p>}
          <p className="mt-2 text-xs text-muted-foreground">لا يُحتسب فتح المصحف تلقائيًا؛ لا تُضاف صفحة إلا بعد تأكيدك.</p>
        </>
      )}
    </section>
  );
}
