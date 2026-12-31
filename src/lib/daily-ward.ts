import { z } from "zod";

export const DAILY_WARD_STORAGE_KEY = "sakina.daily-ward.v1";
const dayKeySchema = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/);
const recordSchema = z.object({
  day: dayKeySchema,
  completedPages: z.number().int().min(0).max(604),
});
const dailyWardSchema = z.object({
  goalPages: z.number().int().min(1).max(30).default(3),
  records: z.array(recordSchema).max(365).default([]),
});
export type DailyWardState = z.infer<typeof dailyWardSchema>;

export const emptyDailyWard: DailyWardState = { goalPages: 3, records: [] };

export function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function loadDailyWard(storage: Pick<Storage, "getItem">): DailyWardState {
  try {
    const raw = storage.getItem(DAILY_WARD_STORAGE_KEY);
    if (!raw) return emptyDailyWard;
    const parsed = dailyWardSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : emptyDailyWard;
  } catch {
    return emptyDailyWard;
  }
}

export function saveDailyWard(storage: Pick<Storage, "setItem">, state: DailyWardState): boolean {
  try {
    storage.setItem(DAILY_WARD_STORAGE_KEY, JSON.stringify(dailyWardSchema.parse(state)));
    return true;
  } catch {
    return false;
  }
}

export function pagesCompletedOn(state: DailyWardState, day: string): number {
  return state.records.find((record) => record.day === day)?.completedPages ?? 0;
}

export function setDailyGoal(state: DailyWardState, goalPages: number): DailyWardState {
  return dailyWardSchema.parse({ ...state, goalPages });
}

/** Count a page only after the user explicitly confirms completing it. */
export function recordCompletedPage(state: DailyWardState, day: string, delta: 1 | -1): DailyWardState {
  dayKeySchema.parse(day);
  const current = pagesCompletedOn(state, day);
  const completedPages = Math.max(0, Math.min(604, current + delta));
  const records = state.records.filter((record) => record.day !== day);
  records.push({ day, completedPages });
  records.sort((a, b) => a.day.localeCompare(b.day));
  return dailyWardSchema.parse({ ...state, records: records.slice(-365) });
}
