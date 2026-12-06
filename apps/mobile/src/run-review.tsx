import { useConnectionAvailable, useOfflineDraft } from "./offline-store";
import { keys, useApproveRun, useRejectRun } from "@kipivo/client/react";
import { useTranslations, useI18n } from "@kipivo/i18n";
import { actionErrorMessage } from "@kipivo/i18n/errors";
import { prompt, type DeliveryMode, type RpcOutput } from "@kipivo/protocol";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { BotApprovalCard } from "./bots/approval-card";
import { NativeApprove } from "./native-approve";
import type { CommentDraft } from "./review-comments";
import { useSession } from "./session";
import { Action, Body, Field, LoadError, Pending, Section } from "./ui";

export function ResolveConflict({ runId }: { runId: string }) {
  const { client, workspaceId } = useSession();
  const { locale, t } = useI18n("app");
  const router = useRouter();
  const cache = useQueryClient();
  const resolve = useMutation({
    mutationFn: () => client.rpc.runs.resolveConflict({ runId }),
    onSuccess: (run) => {
      void cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      router.replace({ pathname: "/runs/[runId]", params: { runId: run.id, taskId: run.taskId } });
    },
  });
  return (
    <View style={{ gap: 8 }}>
      <Action
        label={t("reviewResolveConflict")}
        disabled={resolve.isPending}
        onPress={() => resolve.mutate()}
      />
      {resolve.error && <Body tone="danger">{actionErrorMessage(resolve.error, locale)}</Body>}
    </View>
  );
}

export function BotRunReview({
  botId,
  runId,
  headSha,
  comments,
}: {
  comments: readonly CommentDraft[];
  botId: string;
  runId: string;
  headSha: string;
}) {
  const { client, workspaceId } = useSession();
  const approvals = useQuery(client.queries.botApprovals(workspaceId, botId));
  const online = useConnectionAvailable();
  if (!online) return <OfflineFeedback key={runId} runId={runId} />;
  if (approvals.isPending) return <Pending />;
  if (!approvals.data) return <LoadError retry={approvals.refetch} />;
  const approval = approvals.data.find(
    (item) =>
      item.runId === runId &&
      item.kind === "merge_diff" &&
      item.status === "pending" &&
      item.payload.headSha === headSha,
  );
  return (
    approval && (
      <BotApprovalCard
        botId={botId}
        approvalId={approval.id}
        hideRunLink
        inlineComments={comments.map(({ key: _key, ...comment }) => comment)}
      />
    )
  );
}

export function RunReview({
  run,
  headSha,
  truncated,
  comments,
}: {
  comments: readonly CommentDraft[];
  run: RpcOutput["runs"]["get"];
  headSha: string;
  truncated: boolean;
}) {
  const { client, workspaceId } = useSession();
  const { locale, t } = useI18n("app");
  const router = useRouter();
  const approve = useApproveRun(client, workspaceId);
  const reject = useRejectRun(client, workspaceId);
  const online = useConnectionAvailable();
  const draft = useOfflineDraft("feedback:" + run.id);
  const [revising, setRevising] = useState(draft.persisted || !online);
  const feedback = draft.draft.text;
  const busy = approve.isPending || reject.isPending;
  const error = approve.error ?? reject.error;
  function confirm(deliveryMode: DeliveryMode) {
    const input = { runId: run.id, headSha, deliveryMode };
    if (!truncated) {
      approve.mutate(input);
      return;
    }
    Alert.alert(t("reviewTruncatedTitle"), t("reviewTruncatedBody"), [
      { text: t("reviewCancel"), style: "cancel" },
      {
        text: t(deliveryMode === "keep_branch" ? "reviewKeepBranch" : "reviewConfirm"),
        onPress: () => approve.mutate({ ...input, confirmTruncated: true }),
      },
    ]);
  }
  function sendBack() {
    if (!online) return;
    const submitted = draft.draft;
    reject.mutate(
      {
        runId: run.id,
        ...(feedback.trim() && { feedback }),
        inlineComments: comments.map(({ key: _key, ...comment }) => comment),
      },
      {
        onSuccess: (next) => {
          draft.clear(submitted);
          router.replace({
            pathname: "/runs/[runId]",
            params: { taskId: next.taskId, runId: next.id },
          });
        },
      },
    );
  }
  return (
    <Section title={t("reviewTitle")}>
      <Body tone="muted">
        {t("reviewHead")} · {headSha.slice(0, 12)}
      </Body>
      <NativeApprove
        label={t("reviewApprove")}
        disabled={busy || revising || !online}
        onPress={() => confirm("squash")}
      />
      <Action
        label={t("reviewKeepBranch")}
        kind="secondary"
        disabled={busy || revising || !online}
        onPress={() => confirm("keep_branch")}
      />
      {revising ? (
        <View style={{ gap: 8 }}>
          <Field
            label={t("reviewFeedback")}
            value={feedback}
            onChangeText={(text) => draft.save({ title: "", text, runId: run.id })}
            multiline
            autoFocus
            editable={!busy}
          />
          <Action
            disabled={busy || (!comments.length && !prompt.safeParse(feedback).success)}
            label={t(online ? "reviewReject" : "offlineSaveDraft")}
            onPress={online ? sendBack : () => draft.save(draft.draft)}
          />
          <Action
            disabled={busy}
            label={t("reviewCancel")}
            kind="secondary"
            onPress={() => setRevising(false)}
          />
        </View>
      ) : (
        <Action
          disabled={busy}
          label={t("reviewReject")}
          kind="secondary"
          onPress={() => setRevising(true)}
        />
      )}
      {!online && <Body tone="muted">{t("offlineDraft")}</Body>}
      {online && draft.persisted && <Body tone="muted">{t("offlineReady")}</Body>}
      {draft.failed && <Body tone="danger">{t("offlineSaveFailed")}</Body>}
      {!!error && <Body tone="danger">{actionErrorMessage(error, locale)}</Body>}
    </Section>
  );
}

function OfflineFeedback({ runId }: { runId: string }) {
  const t = useTranslations("app");
  const draft = useOfflineDraft("feedback:" + runId);
  return (
    <Section title={t("reviewFeedback")}>
      <Body tone="muted">{t("offlineDraft")}</Body>
      <Field
        label={t("reviewFeedback")}
        multiline
        value={draft.draft.text}
        onChangeText={(text) => draft.save({ title: "", text, runId })}
      />
      <Action
        label={t("offlineSaveDraft")}
        disabled={!draft.draft.text.trim()}
        onPress={() => draft.save(draft.draft)}
      />
      {draft.failed && <Body tone="danger">{t("offlineSaveFailed")}</Body>}
    </Section>
  );
}
