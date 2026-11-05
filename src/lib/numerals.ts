/** Presentation only: never apply to stored values, URLs or Quran source text. */
export const ARABIC_LOCALE = "ar-EG-u-nu-arab";
export function arabicDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".charAt(Number(digit)));
}
export function latinDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}