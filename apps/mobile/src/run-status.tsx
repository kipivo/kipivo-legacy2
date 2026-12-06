import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import type { DeliveryMode, RunStatus as Status } from "@kipivo/protocol";
import { Badge } from "./ui";

export const statusLabels = {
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
} satisfies Record<Status, AppStaticMessageKey>;

export function RunStatus({
  status,
  deliveryMode,
}: {
  status: Status;
  deliveryMode?: DeliveryMode;
}) {
  const t = useTranslations("app");
  const tone =
    status === "failed"
      ? "danger"
      : status === "merged" || status === "completed"
        ? "positive"
        : status === "awaiting_review"
          ? "warning"
          : status === "running" || status === "dispatching" || status === "merging"
            ? "info"
            : "muted";
  const label =
    status === "completed"
      ? deliveryMode === "keep_branch"
        ? "reviewBranchKept"
        : "reviewNoChangesCompleted"
      : statusLabels[status];
  return <Badge label={t(label)} tone={tone} />;
}
