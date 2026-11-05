/** Hijri date via the platform's Umm al-Qura calendar (Intl). Adjustment shifts by whole days. */
export function formatHijri(date: Date, adjustmentDays = 0, locale = "ar-SA-u-ca-islamic-umalqura-nu-arab") {
  const d = new Date(date.getTime() + adjustmentDays * 86_400_000);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(d);
}

export function formatGregorianAr(date: Date) {
  return new Intl.DateTimeFormat("ar-EG-u-nu-arab", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}
