import { Input } from "@/components/ui/input";
import { arabicDigits, latinDigits } from "@/lib/numerals";
import type { ComponentProps } from "react";

/** Keep numeric state unchanged while accepting either digit set. */
export function NumericInput({ value, onValueChange, ...props }: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & { value: string; onValueChange: (value: string) => void }) {
  return <Input {...props} type="text" inputMode="numeric" value={arabicDigits(value)} onChange={(event) => onValueChange(latinDigits(event.target.value))} />;
}