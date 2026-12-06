import type { useArtifacts } from "@kipivo/client/react";
import { useTranslations } from "@kipivo/i18n";
import { parseChecks, type RpcOutput, type UnifiedDiffFile } from "@kipivo/protocol";
import type { ReactNode } from "react";
import { AnswerMarkdown } from "../../answer-markdown";
import { AttachmentList } from "../../attachments";
import { CopyTextAction } from "../../copy-text-action";
import { Diff } from "../../diff";
import { RunDelivery } from "../../run-delivery";
import { NativeAiReview, NativeVisualPreview } from "../../run-evidence";
import { Badge, Body, LoadError, Pending, Row, Section } from "../../ui";

export function RunDetailEvidence({
  run,
  online,
  artifacts,
  diff,
  onComment,
  children,
}: {
  run: RpcOutput["runs"]["get"];
  online: boolean;
  artifacts: Pick<ReturnType<typeof useArtifacts>, "data" | "isPending" | "isError" | "refetch">;
  diff?: RpcOutput["runs"]["listArtifacts"][number];
  onComment?: (file: UnifiedDiffFile) => void;
  children: ReactNode;
}) {
  const t = useTranslations("app");
  const checks = artifacts.data?.find(({ kind }) => kind === "checks");
  const preview = artifacts.data?.find(
    ({ kind, truncated }) => kind === "visual_preview" && !truncated,
  );
  const preReview = artifacts.data?.find(
    ({ kind, truncated }) => kind === "ai_review" && !truncated,
  );
  const hasDiffContent = !!diff?.content.trim();
  return (
    <>
      <RunDelivery run={run} />
      {!!run.summary &&
        (run.status === "completed" ? (
          <Section title={t("reviewAnswer")}>
            <AnswerMarkdown content={run.summary} />
            <CopyTextAction label={t("copyMessage")} text={run.summary} />
          </Section>
        ) : (
          <Section title={t("mobileSummary")}>
            <Body>{run.summary}</Body>
          </Section>
        ))}
      {artifacts.isPending && !diff && online ? (
        <Pending />
      ) : artifacts.isError && !diff ? (
        <LoadError retry={artifacts.refetch} />
      ) : (
        <>
          <NativeAiReview content={preReview?.content} />
          {preview && <NativeVisualPreview content={preview.content} />}
          <Checks content={checks?.content} />
          <AttachmentList
            ids={(artifacts.data ?? []).flatMap((artifact) =>
              artifact.fileId ? [artifact.fileId] : [],
            )}
          />
          {hasDiffContent && diff ? (
            <>
              {diff.truncated && <Body>{t("reviewTruncatedBody")}</Body>}
              <Diff
                key={run.headSha ?? run.id}
                content={diff.content}
                truncated={diff.truncated}
                onComment={onComment}
              />
            </>
          ) : run.status === "completed" && run.summary ? null : (
            <Body tone="muted">{t("reviewEmpty")}</Body>
          )}
          {children}
        </>
      )}
    </>
  );
}

function Checks({ content }: { content?: string }) {
  const t = useTranslations("app");
  const checks = content === undefined ? undefined : parseChecks(content);
  const messages = {
    passed: "mobileCheckPassed",
    failed: "mobileCheckFailed",
    timeout: "mobileCheckTimeout",
  } as const;
  return (
    <Section title={t("reviewChecks")}>
      {checks?.length ? (
        checks.map((check, index) => (
          <Row
            key={`${index}-${check.name}`}
            title={check.name}
            detail={check.message}
            badge={
              <Badge
                label={t(messages[check.status])}
                tone={
                  check.status === "passed"
                    ? "positive"
                    : check.status === "timeout"
                      ? "warning"
                      : "danger"
                }
              />
            }
          />
        ))
      ) : (
        <Body tone="muted">
          {t(
            checks
              ? "reviewNoChecks"
              : content === undefined
                ? "reviewPendingChecks"
                : "reviewInvalidChecks",
          )}
        </Body>
      )}
    </Section>
  );
}
