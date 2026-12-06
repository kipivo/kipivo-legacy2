import { useTranslations } from "@kipivo/i18n";
import { BotIcon, Folder01Icon, Plug01Icon, PuzzleIcon } from "@kipivo/icons";
import { useProjects } from "@kipivo/client/react";
import { useRouter } from "expo-router";
import { useSession } from "../session";
import { EmptyState, GroupedCard, GroupedRow, LoadError, Pending } from "../ui";
import { TabPage } from "./page";

export function DiscoverScreen() {
  const { client, workspaceId } = useSession();
  const projects = useProjects(client, workspaceId);
  const router = useRouter();
  const t = useTranslations("app");
  return (
    <TabPage title={t("mobileDiscover")} scroll>
      <GroupedCard>
        <GroupedRow
          title={t("mobileBotExperts")}
          icon={BotIcon}
          onPress={() => router.push("/bots")}
        />
        <GroupedRow
          title={t("botSettingsSkills")}
          icon={PuzzleIcon}
          onPress={() => router.push("/skills")}
        />
        <GroupedRow
          title={t("mobileConnectors")}
          icon={Plug01Icon}
          onPress={() => router.push("/connectors")}
        />
        <GroupedRow
          title={t("fileLibraryTitle")}
          icon={Folder01Icon}
          onPress={() => router.push("/files")}
        />
      </GroupedCard>
      <GroupedCard title={t("mobileProjects")}>
        {projects.isPending ? (
          <Pending />
        ) : projects.isError ? (
          <LoadError retry={projects.refetch} />
        ) : projects.data.length ? (
          projects.data.map((project) => (
            <GroupedRow
              key={project.id}
              title={project.name}
              detail={project.defaultBranch ?? t("projectKindDirectory")}
              icon={Folder01Icon}
              onPress={() =>
                router.push({
                  pathname: "/projects/[projectId]",
                  params: { projectId: project.id, workspaceId },
                })
              }
            />
          ))
        ) : (
          <EmptyState title={t("mobileEmptyProjects")} />
        )}
      </GroupedCard>
    </TabPage>
  );
}
