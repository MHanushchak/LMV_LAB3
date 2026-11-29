"use client";

import { toast } from "../notifications/store";
import { createLocalStore } from "@/src/lib/local-store";
import { PREFERENCES_KEY, defaultPreferences, parsePreferences } from "./model";
const store = createLocalStore(PREFERENCES_KEY, defaultPreferences(), parsePreferences, { readError: "Could not load your preferences. Please try again.", writeError: "Could not save your preferences. Please try again." });
export const usePreferences = store.useStore;
export function updatePreferences(updater: Parameters<typeof store.update>[0]) {
  const saved = store.update(updater);
  if (saved) toast.success("Preferences saved.", { id: "preferences-saved" });
  return saved;
}
export const retryPreferences = store.retry;
