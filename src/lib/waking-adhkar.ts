import { z } from "zod";

export const WAKING_ADHKAR_STORAGE_KEY = "sakina.adhkar.waking.v1";

export const WAKING_ADHKAR_ITEM_IDS = ["wake-1", "wake-2", "wake-3"] as const;

const localDateSchema = z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/).refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year!, month! - 1, day!);
  return date.getFullYear() === year && date.getMonth() === month! - 1 && date.getDate() === day;
}, "Invalid local date");

export const wakingAdhkarProgressSchema = z.object({
  date: localDateSchema,
  done: z.array(z.enum(WAKING_ADHKAR_ITEM_IDS)).max(WAKING_ADHKAR_ITEM_IDS.length),
}).strict().superRefine((progress, context) => {
  if (new Set(progress.done).size !== progress.done.length) {
    context.addIssue({ code: "custom", message: "Duplicate completed waking adhkar IDs", path: ["done"] });
  }
});

export type WakingAdhkarProgress = z.infer<typeof wakingAdhkarProgressSchema>;
