"use client";

import { useEffect, useRef, useState } from "react";

const WRITE_DELAY_MS = 550;
const READ_DELAY_MS = 300;

/** Delay a local write to show request feedback. Leaving the screen cancels it. */
export function useSimulatedRequest() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function run(action: string, commit: () => void) {
    if (timer.current !== null) return;
    setPending(action);
    timer.current = setTimeout(() => {
      try {
        commit();
      } finally {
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
