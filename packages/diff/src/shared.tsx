import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import type { RunStatus } from "@kipivo/protocol";
import { Badge } from "@kipivo/ui";
import { useRef, useState, type ReactNode } from "react";

const statusLabels = {
  queued: "statusQueued",
  dispatching: "statusDispatching",
  running: "statusRunning",
  cancelling: "statusCancelling",
  awaiting_review: "statusAwaitingReview",
  merging: "statusMerging",
  merged: "statusMerged",
  completed: "statusCompleted",
  rejected: "statusRejected",
  failed: "statusFailed",
  cancelled: "statusCancelled",
} satisfies Record<RunStatus, AppStaticMessageKey>;

export function useAction() {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return {
    pending,
    error,
    clearError: () => setError(null),
    async perform(action: () => void | Promise<void>) {
      if (lock.current) return false;
      lock.current = true;
      setPending(true);
      setError(null);
      try {
        await action();
        return true;
      } catch (failure) {
        setError(failure ?? new Error());
        return false;
      } finally {
        lock.current = false;
        setPending(false);
      }
    },
  };
}

export function Panel({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-panel border border-border bg-card text-foreground">
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function RunBadge({ status }: { status: RunStatus }) {
  const t = useTranslations("app");
  const tone = {
    queued: "neutral",
    dispatching: "info",
    running: "info",
    cancelling: "warning",
    awaiting_review: "warning",
    merging: "info",
    merged: "positive",
    completed: "positive",
    rejected: "neutral",
    failed: "danger",
    cancelled: "neutral",
  } as const;
  return (
    <Badge tone={tone[status]} dot pulse={status === "running" || status === "dispatching"}>
      {t(statusLabels[status])}
    </Badge>
  );
}
