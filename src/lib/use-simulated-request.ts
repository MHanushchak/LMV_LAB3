"use client";

import { useEffect, useId, useRef, useState } from "react";
import { toast } from "@/src/features/notifications/store";

const WRITE_DELAY_MS = 650;
const READ_DELAY_MS = 450;

/** Prototype request feedback; persistence remains behind the existing stores. */
export function useSimulatedRequest(message = "Saving changes…") {
  const id = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
    toast.dismiss(id);
  }, [id]);

  function run(action: string, commit: () => void) {
    if (timer.current !== null) return;
    setPending(action);
    toast.loading(action === "copy" ? "Copying set…" : action === "delete" || action.startsWith("item:") ? "Deleting…" : message, { id });
    timer.current = setTimeout(() => {
      try {
        commit();
      } catch {
        toast.error("Could not complete the action. Please try again.");
      } finally {
        toast.dismiss(id);
        timer.current = null;
        setPending(null);
      }
    }, WRITE_DELAY_MS);
  }

  return { pending, run };
}

/** The latest query wins when filters change before results are ready. */
export function useSimulatedRead(key: string) {
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setResolvedKey(key), READ_DELAY_MS);
    return () => clearTimeout(timer);
  }, [key]);

  return resolvedKey !== key;
}
