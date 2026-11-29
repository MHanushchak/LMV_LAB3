"use client";

import { useLocale } from "@/src/i18n/locale";
import { useSimulatedRequest } from "@/src/lib/use-simulated-request";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, X } from "lucide-react";
import { Button, ErrorState } from "@/src/components/ui";
import { focusRing } from "@/src/components/ui/styles";
import { alternatives, type StoreId } from "../catalog/catalog";
import { type MealSet } from "../sets/model";
import { retryCart, saveCart, useCart } from "../cart/store";
import { effectiveStores } from "../settings/model";
import { usePreferences } from "../settings/store";
import { BasketLines } from "./basket-lines";
import { buildBasket, type Choices } from "./model";

type Props = { source: MealSet; originalSource?: MealSet; storeId: StoreId; focusItemId?: string; onClose: () => void };
export function BasketDialog({ source, originalSource, storeId, focusItemId, onClose }: Props) {
  const { t, money, itemName, productName, number } = useLocale();
  const { pending, run } = useSimulatedRequest();
  const [choices, setChoices] = useState<Choices>({});
  const [cartChanged, setCartChanged] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const router = useRouter();
  const cart = useCart();
  const preferences = usePreferences();
  const storeEligible = preferences.loaded && !preferences.error && effectiveStores(preferences.value).includes(storeId);
  const original = buildBasket(source, storeId);
  const basket = buildBasket(source, storeId, choices);
  const unresolved = original.lines.filter(line => line.status === "missing");
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog?.showModal();
    const field = [...(dialog?.querySelectorAll("fieldset") ?? [])].find(element => element.dataset.itemId === focusItemId);
    if (field) field.focus();
    else dialog?.querySelector<HTMLElement>("[data-dialog-title]")?.focus();
    return () => {
      dialog?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [focusItemId]);
  const comparisonExclusions = originalSource?.items.filter(item => !source.items.some(kept => kept.id === item.id)).length ?? 0;
  function confirm() {
    if (pending || !storeEligible || !cart.loaded || cart.error || basket.missingCount || !basket.availableCount) return;
    setCartChanged(false);
    run("confirm", () => {
      const result = saveCart({ version: 1, id: crypto.randomUUID(), city: preferences.value.city, source, originalSource, storeId, choices }, cart.value);
      if (result === "saved") {
        onClose();
        router.push("/cart");
      }
      if (result === "changed") setCartChanged(true);
    });
  }
  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={event => { event.preventDefault(); if (!pending) onClose(); }} className="device-dialog rounded-2xl border border-neutral-300 bg-white p-0 text-neutral-900 shadow-xl">
      <section className="flex min-w-0 flex-col gap-4 p-4">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-neutral-300 bg-white pb-2">
          <h2 id={titleId} data-dialog-title tabIndex={-1} className="min-w-0 break-words text-h4">{t("Review {store} basket", { store: basket.storeName })}</h2>
          <Button variant="text" aria-label={t("Close basket review")} disabled={!!pending} onClick={onClose}><X className="h-6 w-6" aria-hidden="true" /></Button>
        </header>
        <p id={descriptionId} className="text-body-sm text-neutral-600">{t("Basket for {name}.", { name: source.name })}</p>
        {!!comparisonExclusions && <p className="text-body-sm text-neutral-600">{t("{count} items excluded from the comparison.", { count: comparisonExclusions })}</p>}
        {!!unresolved.length && <>
          <p className="flex items-start gap-2 text-body-sm text-status-error"><CircleAlert className="h-6 w-6 shrink-0" aria-hidden="true" />{t("Resolve each missing item. Substitutions may have different ingredients; review the product name before choosing.")}</p>
          {unresolved.map(line => {
            const item = line.item;
            const excluded = buildBasket(source, storeId, { ...choices, [item.id]: "exclude" });
            const options = [...alternatives(item, storeId), null];
            return <fieldset key={item.id} data-item-id={item.id} tabIndex={-1} disabled={!!pending} className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 break-words text-h6">{itemName(item)} · {number(item.quantity)} {t(item.unit)}</legend>
              {options.map(product => {
                const value = product?.id ?? "exclude";
                const preview = product ? buildBasket(source, storeId, { ...choices, [item.id]: value }) : excluded;
                const checked = choices[item.id] === value;
                return <label key={value} className={`flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-3 has-disabled:cursor-not-allowed has-disabled:opacity-70 ${checked ? "border-primary-700 bg-primary-100" : product ? "border-neutral-500 bg-white hover:bg-neutral-50" : "border-primary-700 bg-primary-100/40 text-primary-700 hover:bg-primary-100"}`}>
                  <input type="radio" name={`${titleId}-${item.id}`} value={value} checked={checked} onChange={() => setChoices(current => ({ ...current, [item.id]: value }))} className={`mt-1 h-5 w-5 shrink-0 accent-primary-700 ${focusRing}`} />
                  <span className="flex min-w-0 flex-col gap-1 break-words">
                    <span className="font-semibold">{product ? t("Replace with {name} · {quantity} {unit}", { name: productName(product), quantity: number(item.quantity), unit: t(item.unit) }) : t("Exclude this item")}</span>
                    {product && <span className="text-body-sm text-neutral-600">{t(product.packLabel)} · {money(product.offers[storeId].packPriceCents)} / {t("pack")}</span>}
                    <span className="text-body-sm">{t(preview.missingCount ? "Available subtotal after choice: {amount}" : "Basket after choice: {amount}", { amount: money(preview.totalCents) })}</span>
                    {product && <span className="text-caption text-neutral-600">{t("+{amount} compared with excluding this item", { amount: money(preview.totalCents - excluded.totalCents) })}</span>}
                  </span>
                </label>;
              })}
            </fieldset>;
          })}
        </>}
        <BasketLines lines={basket.lines} />
        {!storeEligible && <p role="alert" className="text-body-sm text-status-error">{t("Store preferences changed. Return to comparison and choose an available store.")}</p>}
        {cart.error && <ErrorState description={cart.error} onRetry={retryCart} />}
        <footer className="sticky bottom-0 z-10 flex flex-col gap-3 border-t border-neutral-300 bg-white py-3">
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-primary-100 p-3">
          {(basket.missingCount > 0 || basket.excludedCount > 0) && <p className="w-full text-body-sm">{t("{missing} unresolved · {excluded} excluded", { missing: basket.missingCount, excluded: basket.excludedCount })}</p>}
          <p className="text-body-sm">{basket.missingCount ? t("Available items subtotal") : basket.excludedCount ? t("Adjusted basket total") : t("Basket total")}</p>
          <output aria-label={t("Review basket total")} className="text-h3">{money(basket.totalCents)}</output>
        </div>
        {!basket.availableCount && !basket.missingCount && <p className="text-body-sm text-status-error">{t("Keep at least one available item to continue.")}</p>}
        {cartChanged && <p role="alert" className="text-body-sm text-status-warning">{t("The saved basket changed. Review and try again.")}</p>}
        {cart.value && <p id={`${titleId}-replace`} className="text-body-sm text-status-warning">{t("Saving replaces your current basket.")}</p>}
        <Button aria-describedby={cart.value ? `${titleId}-replace` : undefined} loading={!!pending} disabled={!storeEligible || !cart.loaded || !!cart.error || basket.missingCount > 0 || basket.availableCount === 0} onClick={confirm}>{cart.value ? "Replace saved basket" : "Save basket"}</Button>
        </footer>
        <Button variant="text" disabled={!!pending} onClick={onClose}>{t("Back to comparison")}</Button>
      </section>
    </dialog>
  );
}
