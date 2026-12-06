import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import { useProjects } from "@kipivo/client/react";
import { useQuery } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import {
  AiBrain01Icon,
  BotIcon,
  Clock01Icon,
  LaptopIcon,
  PencilEdit02Icon,
  PuzzleIcon,
  SentIcon,
  SlidersHorizontalIcon,
} from "@kipivo/icons";
import type { MobileIconData } from "../../icons";
import { useSession } from "../../session";
import { GroupedCard, GroupedRow, LoadError, Pending, Screen, Section } from "../../ui";
import { ComputerSettings } from "./computer";
import { GeneralSettings } from "./general";
import { MemorySettings } from "./memory";
import { RuntimeSettings } from "./runtime";
import { RoutineSettings } from "./routines";
import { SkillSettings } from "./skills";
import { TelegramSettings } from "./telegram";

const sections = [
  "general",
  "runtime",
  "routines",
  "computer",
  "memory",
  "skills",
  "telegram",
] as const;
type SettingsSection = (typeof sections)[number];
const sectionCopy = {
  general: { label: "botEdit", hint: "botDefaultProject", icon: PencilEdit02Icon },
  runtime: {
    label: "botSettingsRuntime",
    hint: "botSettingsRuntimeHint",
    icon: SlidersHorizontalIcon,
  },
  routines: { label: "botSettingsRoutines", hint: "botSettingsRoutinesHint", icon: Clock01Icon },
  computer: { label: "botSettingsComputer", hint: "botSettingsComputerHint", icon: LaptopIcon },
  memory: { label: "botSettingsMemory", hint: "botSettingsMemoryHint", icon: AiBrain01Icon },
  skills: { label: "botSettingsSkills", hint: "botSettingsSkillsHint", icon: PuzzleIcon },
  telegram: { label: "botSettingsTelegram", hint: "botSettingsTelegramHint", icon: SentIcon },
} satisfies Record<
  SettingsSection,
  {
    label: AppStaticMessageKey;
    hint: AppStaticMessageKey;
    icon: MobileIconData;
  }
>;

export function isSettingsSection(input: unknown): input is SettingsSection {
  return sections.some((section) => section === input);
}

export function BotSettings({ botId, section }: { botId: string; section?: SettingsSection }) {
  const { client, workspaceId } = useSession();
  const bot = useQuery(client.queries.bot(workspaceId, botId));
  const projects = useProjects(client, workspaceId);
  const router = useRouter();
  const t = useTranslations("app");
  const props = { botId, workspaceId, client };
  const projectName = projects.data?.find(({ id }) => id === bot.data?.defaultProjectId)?.name;

  return (
    <Screen adjustForKeyboard>
      <Stack.Screen
        options={{
          title: t(section ? sectionCopy[section].label : "botSettingsTitle"),
        }}
      />
      {bot.isPending ? (
        <Pending />
      ) : !bot.data ? (
        <LoadError retry={bot.refetch} />
      ) : bot.data.workspaceId !== workspaceId ? (
        <LoadError />
      ) : section === "general" ? (
        <GeneralSettings key={`${workspaceId}:${botId}`} {...props} bot={bot.data} />
      ) : section === "runtime" ? (
        <RuntimeSettings key={`${workspaceId}:${botId}`} {...props} bot={bot.data} />
      ) : section === "routines" ? (
        <RoutineSettings
          key={`${workspaceId}:${botId}`}
          {...props}
          canEnable={!!bot.data.defaultProjectId}
        />
      ) : section === "computer" ? (
        <ComputerSettings key={`${workspaceId}:${botId}`} {...props} bot={bot.data} />
      ) : section === "memory" ? (
        <MemorySettings key={`${workspaceId}:${botId}`} {...props} />
      ) : section === "skills" ? (
        <SkillSettings key={workspaceId} {...props} />
      ) : section === "telegram" ? (
        <TelegramSettings key={`${workspaceId}:${botId}`} {...props} />
      ) : (
        <Section>
          <GroupedCard>
            <GroupedRow
              icon={BotIcon}
              title={bot.data.name}
              detail={[
                projectName ?? t("botNoDefaultProject"),
                bot.data.runtimeMode === "cloud_pi"
                  ? t("botRuntimeCloud")
                  : bot.data.defaultModel || bot.data.defaultExecutor,
              ].join(" · ")}
              detailLines={2}
              last
            />
          </GroupedCard>
          <GroupedCard title={t("botSettingsTitle")}>
            {sections.map((item, index) => (
              <GroupedRow
                key={item}
                icon={sectionCopy[item].icon}
                title={t(sectionCopy[item].label)}
                detail={
                  item === "general"
                    ? [t("botName"), t("botInstructions"), t("botDefaultProject")].join(" · ")
                    : t(sectionCopy[item].hint)
                }
                detailLines={2}
                last={index === sections.length - 1}
                onPress={() =>
                  router.push({
                    pathname: "/bots/[botId]/settings/[section]",
                    params: { workspaceId, botId, section: item },
                  })
                }
              />
            ))}
          </GroupedCard>
        </Section>
      )}
    </Screen>
  );
}
