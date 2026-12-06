import { useTranslations } from "@kipivo/i18n";
import { GitBranchIcon } from "@kipivo/icons";
import { keys } from "@kipivo/client/react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { RunStatus } from "../run-status";
import { useSession } from "../session";
import { GroupedCard, GroupedRow } from "../ui";

export function BotRunCard({ runId, title }: { runId: string; title: string }) {
  const { client, workspaceId } = useSession();
  const t = useTranslations("app");
  const router = useRouter();
  const run = useQuery({
    // Run status changes also publish a workspace invalidation. The conversation
    // does not need a separate event stream for every linked run.
    queryKey: [...keys.workspace(workspaceId), "bot-run-card", runId],
    queryFn: ({ signal }) => client.rpc.runs.get({ runId }, { signal }),
  });
  return (
    <GroupedCard>
      <GroupedRow
        icon={GitBranchIcon}
        title={title || t("mobileRun")}
        detail={
          run.data
            ? [run.data.subagentLabel, run.data.executor, run.data.model]
                .filter(Boolean)
                .join(" · ")
            : t("botReviewRun")
        }
        accessory={
          run.data && <RunStatus status={run.data.status} deliveryMode={run.data.deliveryMode} />
        }
        onPress={() => router.push({ pathname: "/runs/[runId]", params: { runId, workspaceId } })}
      />
    </GroupedCard>
  );
}
