"use client";

import { useLocale } from "@/src/i18n/locale";

import { CircleAlert } from "lucide-react";
import { useErrorToast } from "@/src/features/notifications/store";
import { Button } from "./button";
import { panelStyles, type UIState } from "./styles";

export type ErrorStateProps = { title?: string; description: string; onRetry: () => void; state?: UIState };
export function ErrorState({ title = "Something went wrong", description, onRetry, state = "Error" }: ErrorStateProps) {
  const { t } = useLocale();
  const retry = useErrorToast(description, onRetry);
  return (
    <section className={`${panelStyles} border-status-error/40`} role="alert" aria-label={t(title)}>
      <div className="flex items-start gap-3">
        <CircleAlert className="h-6 w-6 shrink-0 text-status-error" strokeWidth={2} aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-h6">{t(title)}</h2>
          <p className="break-words text-body-sm text-neutral-600">{t(description)}</p>
        </div>
      </div>
      <Button variant="secondary" aria-label={t("Retry: {title}", { title: t(title) })} onClick={retry} loading={state === "Loading"} disabled={state === "Disabled"}>{t("Retry")}</Button>
    </section>
  );
}
export const ErrorStateStates = {
  Default: ErrorState,
  Error: ErrorState,
  Loading: (props: ErrorStateProps) => <ErrorState {...props} state="Loading" />,
  Disabled: (props: ErrorStateProps) => <ErrorState {...props} state="Disabled" />,
  Empty: (props: ErrorStateProps) => <ErrorState {...props} description="No error details available." />,
};
