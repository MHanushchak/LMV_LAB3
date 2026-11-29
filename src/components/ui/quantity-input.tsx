"use client";

import { Minus, Plus } from "lucide-react";
import { useLocale } from "@/src/i18n/locale";
import { validQuantity, type Unit } from "@/src/features/sets/model";
import { Button } from "./button";
import { Input, type InputProps } from "./input";

type Props = Omit<InputProps, "onChange" | "value"> & {
  unit: Unit;
  value: string;
  onValueChange: (value: string) => void;
};

export function QuantityInput({ unit, value, onValueChange, disabled, ...props }: Props) {
  const { t } = useLocale();
  const quantity = Number(value.trim().replace(",", "."));
  const current = validQuantity(quantity) ? quantity : 0;
  const step = unit === "pcs" ? 1 : 0.1;
  const lower = Math.round((current - step) * 1000) / 1000;
  const higher = Math.round((current + step) * 1000) / 1000;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Input {...props} inputMode={unit === "pcs" ? "numeric" : "decimal"} value={value} disabled={disabled}
        onChange={event => onValueChange(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" aria-label={t("Decrease quantity")} disabled={disabled || !validQuantity(lower)}
          onClick={() => onValueChange(String(lower))}><Minus className="h-5 w-5" aria-hidden="true" /></Button>
        <Button variant="secondary" aria-label={t("Increase quantity")} disabled={disabled || !validQuantity(higher)}
          onClick={() => onValueChange(String(higher))}><Plus className="h-5 w-5" aria-hidden="true" /></Button>
      </div>
    </div>
  );
}
