/**
 * Build consecutive local calendar dates without adding fixed 24-hour periods.
 * This keeps the displayed date and local wall-clock time correct across DST changes.
 */
export function buildCalendarDays(start: Date, count: number): Date[] {
  if (!Number.isInteger(count) || count < 0 || count > 366) {
    throw new RangeError("Calendar day count must be an integer between 0 and 366.");
  }

  return Array.from({ length: count }, (_, index) => {
    const day = new Date(start.getTime());
    day.setDate(day.getDate() + index);
    return day;
  });
}

/** Return the next local midnight, respecting the device's local timezone and DST. */
export function getNextLocalMidnight(now: Date): Date {
  const next = new Date(now.getTime());
  next.setHours(24, 0, 0, 0);
  return next;
}
