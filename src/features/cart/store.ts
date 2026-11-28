"use client";

import { toast } from "../notifications/store";
import { createLocalStore } from "@/src/lib/local-store";
import { CART_KEY, parseCart, type DemoCart } from "./model";

const store = createLocalStore<DemoCart | null>(CART_KEY, null, parseCart);
export const useCart = store.useStore;
export function updateCart(updater: Parameters<typeof store.update>[0]) {
  const saved = store.update(updater);
  if (saved) toast.success("Quantity updated.", { id: "cart-quantity" });
  return saved;
}
export function saveCart(value: DemoCart, expected: DemoCart | null) {
  let changed = false;
  const saved = store.update(current => {
    changed = JSON.stringify(current) !== JSON.stringify(expected);
    return changed ? current : value;
  });
  if (!saved) return "error";
  if (changed) return "changed";
  toast.success("Basket saved on this device.", { id: "cart-saved" });
  return "saved";
}
export const retryCart = store.retry;
