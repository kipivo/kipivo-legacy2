import { keys } from "@kipivo/client/react";
import { useTranslations, useI18n, type AppStaticMessageKey } from "@kipivo/i18n";
import { actionErrorMessage } from "@kipivo/i18n/errors";
import { mergeStrategy, type RpcOutput } from "@kipivo/protocol";
import { Button, EmptyState, Select, Tabs } from "@kipivo/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { consolePaths } from "../console-paths";
import { Notice } from "../notice";
import { useConsole } from "./context";
import { Dispatch } from "./dispatch";
import { row, Title } from "./presentation";
import { ProjectDefaults } from "./project-defaults";
import { ProjectPathRules } from "./project-path-rules";
import { ProjectReviewerSetting } from "./project-reviewer-setting";

type Project = RpcOutput["projects"]["list"][number];

export function Tasks({ workspaceId, projectId }: { workspaceId: string; projectId: string }) {
  const {
    client,
    navigation: { Link },
  } = useConsole();
  const t = useTranslations("app");
  const project = useQuery({
    ...client.queries.projects(workspaceId),
    select: (data) => data.find((item) => item.id === projectId) ?? null,
  });
  const tasks = useQuery(client.queries.tasks(workspaceId, projectId));
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
      <section className="grid min-w-0 gap-3 wrap-anywhere">
        <Title>{project.data?.name ?? t("commandProject")}</Title>
        <Tabs.Root key={projectId} defaultValue="tasks" className="grid min-w-0 gap-3">
          <Tabs.List aria-label={t("commandProject")}>
            <Tabs.Tab value="tasks">{t("projectTasks")}</Tabs.Tab>
            {project.data && <Tabs.Tab value="settings">{t("projectSettings")}</Tabs.Tab>}
            <Tabs.Indicator />
          </Tabs.List>
          <Tabs.Panel value="tasks">
            {tasks.isPending ? (
              <Notice>{t("projectTasksLoading")}</Notice>
            ) : tasks.isError ? (
              <Notice retry={() => void tasks.refetch()} retryLabel={t("commonTryAgain")}>
                {t("projectTasksFailed")}
              </Notice>
            ) : tasks.data.length ? (
              <ul className="grid gap-2">
                {tasks.data.map((task) => (
                  <li key={task.id}>
                    <Link href={consolePaths.task(workspaceId, projectId, task.id)} className={row}>
                      {task.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t("projectTasksEmpty")} />
            )}
          </Tabs.Panel>
          {project.data && (
            <Tabs.Panel value="settings" keepMounted className="space-y-3">
              {project.data.kind === "directory" ? (
                <p className="rounded-panel border border-border bg-card p-4 text-sm text-muted-foreground sm:p-5">
                  {t("projectDirectorySettingsHint")}
                </p>
              ) : (
                <MergeStrategySetting workspaceId={workspaceId} project={project.data} />
              )}
              <ProjectReviewerSetting workspaceId={workspaceId} project={project.data} />
              <ProjectDefaults project={project.data} />
              <ProjectPathRules projectId={projectId} workspaceId={workspaceId} />
            </Tabs.Panel>
          )}
        </Tabs.Root>
      </section>
      <Dispatch key={projectId} workspaceId={workspaceId} only={projectId} />
    </div>
  );
}

const strategyLabels = {
  squash: "projectStrategySquash",
  rebase: "projectStrategyRebase",
  merge: "projectStrategyMerge",
} satisfies Record<Project["mergeStrategy"], AppStaticMessageKey>;

function MergeStrategySetting({ workspaceId, project }: { workspaceId: string; project: Project }) {
  const { client } = useConsole();
  const { locale, t } = useI18n("app");
  const cache = useQueryClient();
  const [draft, setDraft] = useState<Project["mergeStrategy"]>();
  const strategy = draft ?? project.mergeStrategy;
  const update = useMutation({
    mutationFn: () =>
      client.rpc.projects.update({ projectId: project.id, mergeStrategy: strategy }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      setDraft(undefined);
    },
  });
  return (
    <form
      className="grid gap-3 rounded-panel border border-border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (strategy !== project.mergeStrategy && !update.isPending) update.mutate();
      }}
    >
      <Select
        label={t("projectMergeStrategy")}
        value={strategy}
        disabled={update.isPending}
        items={mergeStrategy.options.map((value) => ({
          value,
          label: t(strategyLabels[value]),
        }))}
        onValueChange={(value) => {
          setDraft(value);
          update.reset();
        }}
      />
      <Button
        size="sm"
        className="justify-self-start"
        type="submit"
        disabled={update.isPending || strategy === project.mergeStrategy}
      >
        {t("projectSaveMergeStrategy")}
      </Button>
      {update.error && (
        <p role="alert" className="text-sm text-destructive">
          {actionErrorMessage(update.error, locale)}
        </p>
      )}
      {update.isSuccess && (
        <p role="status" className="text-sm text-success">
          {t("projectMergeStrategySaved")}
        </p>
      )}
    </form>
  );
}
