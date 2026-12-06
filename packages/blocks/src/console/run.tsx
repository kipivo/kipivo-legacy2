import { useTranslations } from "@kipivo/i18n";
import { ApprovalCard } from "../approvals/bot-approval-card";
import { RunControls } from "./run-controls";
import { keys, useRealtime } from "@kipivo/client/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Breadcrumb, BreadcrumbItem, Button, Dialog, Select } from "@kipivo/ui";
import { Add01Icon, Icon } from "@kipivo/ui/icons";
import { useRef, useState } from "react";
import { AgentTimeline } from "@kipivo/diff/timeline";
import { DiffReviewPane } from "@kipivo/diff";
import { Notice } from "../notice";
import { consolePaths } from "../console-paths";
import { useConsole } from "./context";
import { Dispatch } from "./dispatch";
import { Title } from "./presentation";

export function Task({
  workspaceId,
  projectId,
  taskId,
  runId: selection,
}: {
  workspaceId: string;
  projectId: string;
  taskId: string;
  runId?: string;
}) {
  const {
    client,
    navigation: { Link, navigate },
  } = useConsole();
  const t = useTranslations("app");
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const dispatchTrigger = useRef<HTMLButtonElement>(null);
  const task = useQuery({
    ...client.queries.tasks(workspaceId, projectId),
    select: (data) => data.find((item) => item.id === taskId) ?? null,
  });
  const runs = useQuery({
    ...client.queries.runs(workspaceId, taskId),
    enabled: Boolean(task.data),
  });
  const history = [...(runs.data ?? [])].reverse();
  const taskPath = consolePaths.task(workspaceId, projectId, taskId);
  const runId = selection ? history.find((run) => run.id === selection)?.id : history.at(-1)?.id;
  return (
    <section className="grid min-w-0 grid-cols-1 gap-4 pb-24">
      <header className="grid min-w-0 gap-1.5 border-b border-border pb-3">
        <Breadcrumb>
          <BreadcrumbItem>
            <Link
              href={consolePaths.workspace(workspaceId)}
              className="font-medium text-muted-foreground underline-offset-4 hover:underline"
            >
              {t("workspaceProjects")}
            </Link>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <Link
              href={consolePaths.project(workspaceId, projectId)}
              className="font-medium underline-offset-4 hover:underline"
            >
              {t("runBackToTasks")}
            </Link>
          </BreadcrumbItem>
        </Breadcrumb>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <Title>{task.data?.title ?? t("runTaskTitle")}</Title>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {history.length > 1 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="run-history"
                  className="text-xs font-medium text-muted-foreground sm:text-sm"
                >
                  {t("runHistory")}
                </label>
                <Select
                  id="run-history"
                  size="sm"
                  className="w-auto"
                  value={selection ?? ""}
                  items={[
                    { value: "", label: t("runLatest") },
                    ...history.map((run, index) => ({
                      value: run.id,
                      label: t("runHistoryItem", { number: index + 1 }),
                    })),
                  ]}
                  onValueChange={(id) => {
                    void navigate(
                      id ? consolePaths.run(workspaceId, projectId, taskId, id) : taskPath,
                    );
                  }}
                />
              </div>
            )}
            {task.data && (
              <Button
                ref={dispatchTrigger}
                size="sm"
                variant="secondary"
                onClick={() => setDispatchOpen(true)}
              >
                <Icon icon={Add01Icon} size={15} aria-hidden />
                {t("runAnotherTask")}
              </Button>
            )}
          </div>
        </div>
        {task.data && task.data.prompt !== task.data.title && (
          <p className="min-w-0 rounded-control border border-border/80 bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted-foreground">
            {task.data.prompt}
          </p>
        )}
      </header>
      {task.isError ? (
        <Notice retry={() => void task.refetch()}>{t("runTaskFailed")}</Notice>
      ) : task.isPending ? (
        <Notice>{t("runTaskLoading")}</Notice>
      ) : task.data ? (
        <>
          {runs.isError ? (
            <Notice retry={() => void runs.refetch()}>{t("runHistoryFailed")}</Notice>
          ) : runs.isPending ? (
            <Notice>{t("runLoading")}</Notice>
          ) : runId ? (
            <RunDetail
              key={runId}
              workspaceId={workspaceId}
              runId={runId}
              showRun={(id) => void navigate(consolePaths.run(workspaceId, projectId, taskId, id))}
              showLatest={() => {
                if (selection) void navigate(taskPath, { replace: true });
              }}
            />
          ) : (
            <Notice>{t(selection ? "runNotFound" : "runNoneForTask")}</Notice>
          )}
          <Dialog
            title={t("runAnotherTask")}
            open={dispatchOpen}
            onOpenChange={setDispatchOpen}
            returnFocus={dispatchTrigger}
          >
            <Dispatch
              key={taskId}
              workspaceId={workspaceId}
              only={projectId}
              onDispatched={() => setDispatchOpen(false)}
            />
          </Dialog>
        </>
      ) : (
        <Notice>{t("runTaskMissing")}</Notice>
      )}
    </section>
  );
}

function RunDetail({
  workspaceId,
  runId,
  showLatest,
  showRun,
}: {
  workspaceId: string;
  runId: string;
  showLatest: () => void;
  showRun: (runId: string) => void;
}) {
  const { client, onForeground } = useConsole();
  const t = useTranslations("app");
  const cache = useQueryClient();
  const run = useQuery(client.queries.run(workspaceId, runId));
  const events = useQuery(client.queries.events(workspaceId, runId));
  const approvals = useQuery(client.queries.runApprovals(workspaceId, runId));
  const artifacts = useQuery(client.queries.artifacts(workspaceId, runId));
  const reviewComments = useQuery({
    ...client.queries.reviewComments(workspaceId, runId),
    enabled: run.data?.status === "rejected",
  });
  useRealtime(client, { workspaceId, runIds: [runId], onForeground });
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
  };
  if (run.isError || events.isError || artifacts.isError || reviewComments.isError)
    return <Notice retry={refresh}>{t("runDetailsFailed")}</Notice>;
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="grid min-w-0 grid-cols-1 content-start gap-3">
        {approvals.data
          ?.filter((approval) => approval.kind !== "merge_diff" && approval.status === "pending")
          .map((approval) => (
            <ApprovalCard key={approval.id} approval={approval} />
          ))}
        <RunControls workspaceId={workspaceId} run={run.data} />
        <AgentTimeline
          run={run.data}
          events={events.data}
          rawLog={artifacts.data?.find(({ kind }) => kind === "raw_log")}
          files={client.files}
          collapseFinalMessage={run.data?.status === "completed" && Boolean(run.data.summary)}
          onCancel={async (input) => {
            await client.rpc.runs.cancel(input);
            refresh();
          }}
          onRetry={async (input) => {
            await client.rpc.runs.retry(input);
            showLatest();
            refresh();
          }}
        />
      </div>
      <DiffReviewPane
        run={run.data}
        artifacts={artifacts.data}
        files={client.files}
        reviewComments={reviewComments.data}
        onResolveConflict={async (input) => {
          const next = await client.rpc.runs.resolveConflict(input);
          cache.setQueryData(client.queries.runs(workspaceId, next.taskId).queryKey, (items) => [
            next,
            ...(items ?? []).filter((item) => item.id !== next.id),
          ]);
          refresh();
          showRun(next.id);
        }}
        onApprove={async (input) => {
          await client.rpc.runs.approve(input);
          refresh();
        }}
        onReject={async (input) => {
          await client.rpc.runs.reject(input);
          showLatest();
          refresh();
        }}
        onFollowUp={async (input) => {
          await client.rpc.runs.followUp(input);
          showLatest();
          refresh();
        }}
        onRestoreCheckpoint={async (input) => {
          await client.rpc.runs.restoreCheckpoint(input);
          refresh();
        }}
      />
    </div>
  );
}
