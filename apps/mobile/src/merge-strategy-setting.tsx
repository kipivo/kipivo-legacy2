import { keys } from "@kipivo/client/react";
import { useI18n, type AppStaticMessageKey } from "@kipivo/i18n";
import { actionErrorMessage } from "@kipivo/i18n/errors";
import { mergeStrategy, type RpcOutput } from "@kipivo/protocol";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";
import { useSession } from "./session";
import { Action, Body, Section } from "./ui";

type Project = RpcOutput["projects"]["list"][number];
const strategyLabels = {
  squash: "projectStrategySquash",
  rebase: "projectStrategyRebase",
  merge: "projectStrategyMerge",
} satisfies Record<Project["mergeStrategy"], AppStaticMessageKey>;

export function MergeStrategySetting({ project }: { project: Project }) {
  const { client, workspaceId } = useSession();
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
    <Section title={t("projectMergeStrategy")}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {mergeStrategy.options.map((option) => (
          <Action
            key={option}
            label={t(strategyLabels[option])}
            kind={strategy === option ? "primary" : "secondary"}
            disabled={update.isPending}
            onPress={() => {
              setDraft(option);
              update.reset();
            }}
          />
        ))}
      </View>
      <Action
        label={t("projectSaveMergeStrategy")}
        disabled={strategy === project.mergeStrategy || update.isPending}
        onPress={() => update.mutate()}
      />
      {update.error && <Body tone="danger">{actionErrorMessage(update.error, locale)}</Body>}
      {update.isSuccess && <Body>{t("projectMergeStrategySaved")}</Body>}
    </Section>
  );
}
