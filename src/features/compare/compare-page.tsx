"use client";

import { useLocale } from "@/src/i18n/locale";
import { useSimulatedRead } from "@/src/lib/use-simulated-request";

import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { CircleAlert, Info, Pencil, Store } from "lucide-react";
import { Button, ButtonLink, EmptyState, ErrorState, StatusBadge } from "@/src/components/ui";
import { fieldStyles, type UIState } from "@/src/components/ui/styles";
import { Loading } from "@/components/layout/screen-states";
import { type MealSet } from "@/src/features/sets/model";
import { retryStorage, useSets } from "@/src/features/sets/store";
import { alternatives, productForItem, type StoreId } from "../catalog/catalog";
import { compareStores } from "./model";
import { BasketDialog } from "./basket-dialog";
import { cities, effectiveStores } from "../settings/model";
import { usePreferences, retryPreferences } from "../settings/store";
import { BasketLines } from "./basket-lines";

export function ComparePage({ state = "Default" }: { state?: UIState }) {
  const { t, money, itemName } = useLocale();
  const { data, loaded, error } = useSets();
  const preferences = usePreferences();
  const search = useSearchParams();
  const [review, setReview] = useState<{ source: MealSet; storeId: StoreId; focusItemId?: string; originalSource?: MealSet } | null>(null);
  const [excludedBySet, setExcludedBySet] = useState<Record<string, string[]>>({});
  const selectId = useId();
  const requestedId = search.get("set");
  const selected = requestedId ? data.sets.find(set => set.id === requestedId) : data.sets[0];
  const loadingResults = useSimulatedRead(JSON.stringify([selected, preferences.value.city, effectiveStores(preferences.value)]));
  if (!loaded || !preferences.loaded || state === "Loading") return <Loading />;
  const problem = state === "Error" ? "Your saved sets could not be loaded." : error;
  const empty = !data.sets.length || state === "Empty";
  const storeIds = effectiveStores(preferences.value);
  const missingEverywhere = !selected || !storeIds.length ? [] : selected.items.filter(item => {
    const product = productForItem(item);
    return product && storeIds.every(storeId => !product.offers[storeId].available);
  });
  const excludedIds = selected ? excludedBySet[selected.id] ?? [] : [];
  const comparisonSet = selected && {
    ...selected,
    items: selected.items.filter(item => !excludedIds.includes(item.id) || !missingEverywhere.some(missing => missing.id === item.id)),
  };
  const originalSource = selected && comparisonSet && selected.items.length !== comparisonSet.items.length ? selected : undefined;
  const baskets = comparisonSet && !loadingResults ? compareStores(comparisonSet, storeIds) : [];
  const recommended = baskets.find(basket => basket.bestValue);
  const nextComplete = baskets.find(basket => basket.complete && basket.totalCents > (recommended?.totalCents ?? 0));
  function toggleExcluded(setId: string, itemId: string) {
    setExcludedBySet(current => {
      const ids = current[setId] ?? [];
      return { ...current, [setId]: ids.includes(itemId) ? ids.filter(id => id !== itemId) : [...ids, itemId] };
    });
  }

  function selectSet(id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("set", id);
    window.history.replaceState(null, "", url);
  }
  return (
    <section className="flex min-w-0 flex-col gap-4" aria-labelledby="compare-title">
      <header className="flex flex-col gap-2"><h1 id="compare-title" className="text-h1">{t("Where Cheaper")}</h1></header>
      {preferences.error && <ErrorState description={preferences.error} onRetry={retryPreferences} />}
      {problem ? <ErrorState description={problem} onRetry={retryStorage} /> : empty ? (
        <EmptyState title={t("Start with a saved set")} description={t("Create a meal template before comparing basket prices across stores.")} action={{ label: t("Create a Set"), href: "/sets" }} />
      ) : <>
        <div className="flex min-w-0 flex-col gap-2">
          <label htmlFor={selectId} className="text-h6">{t("Choose a set")}</label>
          <select id={selectId} value={selected?.id ?? ""} onChange={event => selectSet(event.target.value)} disabled={state === "Disabled"} className={fieldStyles}>
            {!selected && <option value="" disabled>{t("Choose a set")}</option>}
            {data.sets.map(set => <option key={set.id} value={set.id}>{set.name}</option>)}
          </select>
          {selected && <ButtonLink className="self-start" variant="text" href={`/sets/${encodeURIComponent(selected.id)}`}>
            <Pencil className="h-5 w-5" aria-hidden="true" />{t("Edit set products")}
          </ButtonLink>}
        </div>
        {!selected ? <p role="status" className="text-body-sm text-status-warning">{t("The previous set is unavailable. Choose another set to compare.")}</p> : !storeIds.length ? <EmptyState title={t("No stores selected")} description={t("Choose a city and at least one store in Settings.")} action={{ label: t("Settings"), href: "/settings" }} /> : !selected.items.length ? <EmptyState title={t("This set has no items")} description={t("Add products to your set before comparing stores.")} action={{ label: t("Open set"), href: `/sets/${encodeURIComponent(selected.id)}` }} /> : <>
          <div className="flex flex-col gap-1 text-body-sm text-neutral-600">
            <p>{t("City")}: {t(cities.find(city => city.id === preferences.value.city)!.name)}</p>
            <p className="flex items-start gap-2"><Info className="h-5 w-5 shrink-0" aria-hidden="true" />{t("Demo prices and stock.")}</p>
          </div>
          {!!missingEverywhere.length && comparisonSet && <section aria-label={t("Unavailable in every selected store")} className="flex flex-col gap-2 rounded-xl border border-neutral-300 bg-white p-3">
            <h2 className="text-h6">{t("Unavailable in every selected store")}</h2>
            <ul className="flex flex-col gap-2">
              {missingEverywhere.map(item => {
                const excluded = excludedIds.includes(item.id);
                return <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{itemName(item)}{excluded && <span className="block text-body-sm text-neutral-600">{t("Excluded from comparison")}</span>}</span>
                  <Button variant="secondary" disabled={state === "Disabled" || (!excluded && comparisonSet.items.length <= 1)} onClick={() => toggleExcluded(selected.id, item.id)}>
                    {t(excluded ? "Include {name} again" : "Compare without {name}", { name: itemName(item) })}
                  </Button>
                </li>;
              })}
            </ul>
          </section>}
          {loadingResults ? <Loading label="Comparing prices…" /> : <>
            {!baskets.some(basket => basket.complete) && <p className="flex items-start gap-2 text-body-sm text-status-warning"><CircleAlert className="h-6 w-6 shrink-0" aria-hidden="true" />{t("No store has the full set. Resolve missing items before continuing.")}</p>}
            <div className="flex min-w-0 flex-col gap-3">
              {comparisonSet && baskets.map(basket => {
                const missing = basket.lines.filter(line => line.status === "missing");
                return <article key={basket.storeId} className={`flex min-w-0 flex-col gap-2 rounded-2xl border bg-white p-3 ${basket.bestValue ? "border-secondary-700" : "border-neutral-300"}`} aria-label={t("{store} comparison", { store: basket.storeName })}>
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <div className="flex items-center gap-2"><Store className="h-5 w-5 text-primary-700" aria-hidden="true" /><h2 className="text-h5">{basket.storeName}</h2></div>
                    <div className="flex flex-col items-end"><output aria-label={t(basket.complete ? "{store} basket total" : "{store} subtotal for available items", { store: basket.storeName })} className="break-all text-h3">{money(basket.totalCents)}</output>
                      {!basket.complete && <p className="text-caption text-neutral-600">{t("Available items subtotal")}</p>}
                    </div>
                  </div>
                  {basket.bestValue && <div className="flex flex-wrap items-center gap-2"><StatusBadge status="best-value" />{nextComplete && <p className="text-body-sm text-secondary-700">{t("Save {amount} compared with {store}.", { amount: money(nextComplete.totalCents - basket.totalCents), store: nextComplete.storeName })}</p>}</div>}
                  <p className={`flex items-start gap-2 text-body-sm ${basket.complete ? "text-neutral-600" : "font-semibold text-status-warning"}`}>
                    {!basket.complete && <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />}
                    {t(basket.complete ? "{available} of {count} items available" : "Partial basket · {available} of {count} items", { available: basket.availableCount, count: comparisonSet.items.length })}
                  </p>
                  {!!missing.length && <ul className="flex flex-col gap-2">
                    {missing.map(line => {
                      const action = alternatives(line.item, basket.storeId).length ? "Find a replacement" : "Review unavailable item";
                      return <li key={line.item.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-body-sm">{t("Unavailable: {name}", { name: itemName(line.item) })}</span>
                      <Button variant="secondary" disabled={state === "Disabled" || !!preferences.error}
                        aria-label={`${t(action)}: ${itemName(line.item)}`}
                        onClick={() => setReview({ source: comparisonSet, originalSource, storeId: basket.storeId, focusItemId: line.item.id })}>
                        {t(action)}
                      </Button>
                    </li>;
                    })}
                </ul>}
                {!missing.length && <Button variant={basket.bestValue ? "primary" : "secondary"} className="w-full" disabled={state === "Disabled" || !!preferences.error} aria-label={t("Review basket at {store}", { store: basket.storeName })} onClick={() => setReview({ source: comparisonSet, originalSource, storeId: basket.storeId })}>{t("Review basket")}</Button>}
                <details className="min-w-0"><summary className="min-h-11 cursor-pointer select-none py-3 text-body-sm font-semibold text-primary-700">{t("Item and pack breakdown")}</summary><BasketLines lines={basket.lines} /></details>
              </article>;
              })}
            </div>
          </>}
        </>}
      </>}
      {review && <BasketDialog source={review.source} originalSource={review.originalSource} storeId={review.storeId} focusItemId={review.focusItemId} onClose={() => setReview(null)} />}
    </section>
  );
}
export const ComparePageStates = {
  Default: ComparePage,
  Loading: () => <ComparePage state="Loading" />,
  Error: () => <ComparePage state="Error" />,
  Empty: () => <ComparePage state="Empty" />,
  Disabled: () => <ComparePage state="Disabled" />,
};
