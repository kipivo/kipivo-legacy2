import {
  BotIcon,
  CreditCardIcon,
  Database01Icon,
  Icon,
  Settings02Icon,
  Shield01Icon,
  UserGroupIcon,
} from "@kipivo/ui/icons";
import { useTranslations, useI18n, type AppStaticMessageKey } from "@kipivo/i18n";
import { approvalMode, thinkingLevel, type RpcOutput } from "@kipivo/protocol";
import { Button, Card, Input, Notice, Select, Tabs } from "@kipivo/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore } from "react";
import { saveDownloadedFile } from "@kipivo/diff/attachments";
import { consolePaths } from "../console-paths";
import { AccountSecurity } from "./account-security";
import { AppearanceSelect } from "./appearance";
import { BillingSettings } from "./billing-settings";
import { useConsole } from "./context";
import { DiagnosticsSetting } from "./diagnostics";
import { ProjectPathRules } from "./project-path-rules";
import { FocusedMemory, focusId } from "./search-focus";
import { ModelCredentials } from "./settings-credentials";
import { SettingsField } from "./settings-field";
import { WorkspaceRules } from "./settings-rules";
import { SnippetSettings } from "./snippets";
import { UsageSettings } from "./usage-settings";
import { WorkspaceMembers } from "./workspace-members";

type Preferences = RpcOutput["settings"]["get"];
type Credential = RpcOutput["settings"]["listCredentials"][number];
const settingsKey = ["settings"] as const;

const sections = ["general", "team", "billing", "security", "models", "data"] as const;
type Section = (typeof sections)[number];
const sectionIcons = {
  general: Settings02Icon,
  team: UserGroupIcon,
  billing: CreditCardIcon,
  security: Shield01Icon,
  models: BotIcon,
  data: Database01Icon,
} as const;
const sectionLabels = {
  general: "settingsSectionGeneral",
  team: "settingsSectionTeam",
  billing: "settingsSectionBilling",
  security: "settingsSectionSecurity",
  models: "settingsSectionModels",
  data: "settingsSectionData",
} satisfies Record<Section, AppStaticMessageKey>;
const thinkingLabels = {
  off: "settingsOff",
  low: "settingsLow",
  medium: "settingsMedium",
  high: "settingsHigh",
} satisfies Record<(typeof thinkingLevel.options)[number], AppStaticMessageKey>;
const approvalLabels = {
  ask: "settingsAsk",
  auto: "settingsAuto",
  never: "settingsNever",
} satisfies Record<(typeof approvalMode.options)[number], AppStaticMessageKey>;
const media = "(min-width: 64rem)";
const subscribe = (update: () => void) => {
  const query = window.matchMedia(media);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
};
const activeOrientation = () => (window.matchMedia(media).matches ? "vertical" : "horizontal");
const serverOrientation = () => "horizontal" as const;
const panel = "min-w-0 space-y-4 sm:space-y-5";

export function AccountSettings({ workspaceId, focus }: { workspaceId: string; focus?: string }) {
  const { client } = useConsole();
  const t = useTranslations("app");
  const scope = useQuery(client.queries.workspaces()).data?.find(({ id }) => id === workspaceId);
  const canManage = scope?.role === "owner";
  const isTeam = scope?.isPersonal === false;
  const memoryId = focusId(focus, "memory");
  const [section, setSection] = useState<Section>(memoryId ? "data" : "general");
  const orientation = useSyncExternalStore(subscribe, activeOrientation, serverOrientation);
  const cache = useQueryClient();
  const preferences = useQuery({
    queryKey: [...settingsKey, workspaceId],
    queryFn: ({ signal }) => client.rpc.settings.get({ workspaceId }, { signal }),
  });
  const credentials = useQuery({
    queryKey: [...settingsKey, "credentials"],
    queryFn: ({ signal }) => client.rpc.settings.listCredentials({}, { signal }),
  });
  const refresh = () => cache.invalidateQueries({ queryKey: settingsKey });

  return (
    <section className="mx-auto grid w-full min-w-0 max-w-7xl gap-6">
      <h1 className="border-b border-border pb-4 text-3xl font-semibold tracking-tight">
        {t("settingsTitle")}
      </h1>
      <Tabs.Root
        value={isTeam || section !== "team" ? section : "general"}
        onValueChange={setSection}
        orientation={orientation}
        className="grid min-w-0 items-start gap-4 data-vertical:grid-cols-[13rem_minmax(0,1fr)] data-vertical:gap-7"
      >
        <Tabs.List
          aria-label={t("settingsTitle")}
          className="max-w-full overflow-x-auto rounded-panel border border-sidebar-border bg-sidebar p-1.5 no-scrollbar data-vertical:sticky data-vertical:top-4"
        >
          {sections
            .filter((key) => key !== "team" || isTeam)
            .map((key) => (
              <Tabs.Tab
                key={key}
                value={key}
                className="gap-2.5 text-start data-active:bg-sidebar-accent data-active:text-sidebar-primary data-vertical:h-auto data-vertical:min-h-10 data-vertical:w-full data-vertical:py-2 data-vertical:wrap-anywhere data-vertical:whitespace-normal"
              >
                <Icon icon={sectionIcons[key]} size={17} aria-hidden className="shrink-0" />
                <span>{t(sectionLabels[key])}</span>
              </Tabs.Tab>
            ))}
          <Tabs.Indicator className="data-vertical:bg-sidebar-primary" />
        </Tabs.List>
        <Tabs.Panel value="general" className={panel}>
          <Card className="grid gap-4 p-4 shadow-none sm:p-5">
            <h2 className="font-semibold">{t("settingsSectionGeneral")}</h2>
            <div className="flex flex-wrap items-end gap-4">
              <AppearanceSelect />
              <SettingsLanguage />
              <DiagnosticsSetting />
            </div>
          </Card>
          {(preferences.isError || credentials.isError) && <Notice>{t("settingsFailed")}</Notice>}
          {preferences.data && credentials.data && (
            <>
              <PreferencesForm
                key={"account:" + JSON.stringify(preferences.data.account)}
                account
                workspaceId={workspaceId}
                defaults={preferences.data.account}
                credentials={credentials.data}
                refresh={refresh}
              />
              {canManage && (
                <PreferencesForm
                  key={"workspace:" + JSON.stringify(preferences.data.workspace)}
                  workspaceId={workspaceId}
                  defaults={preferences.data.workspace}
                  credentials={scope.isPrimaryOwner ? credentials.data : []}
                  refresh={refresh}
                />
              )}
            </>
          )}
        </Tabs.Panel>
        {isTeam && (
          <Tabs.Panel value="team" className={panel}>
            <WorkspaceMembers workspaceId={workspaceId} />
          </Tabs.Panel>
        )}
        <Tabs.Panel value="billing" className={panel}>
          <BillingSettings workspaceId={workspaceId} />
          <UsageSettings workspaceId={workspaceId} />
        </Tabs.Panel>
        <Tabs.Panel value="security" className={panel}>
          <AccountSecurity workspaceId={workspaceId} />
        </Tabs.Panel>
        <Tabs.Panel value="models" className={panel}>
          {credentials.isError && <Notice>{t("settingsFailed")}</Notice>}
          {credentials.data && (
            <ModelCredentials credentials={credentials.data} refresh={refresh} />
          )}
          <WorkspaceRules workspaceId={workspaceId} />
          <SettingsProjectRules workspaceId={workspaceId} />
          <SnippetSettings workspaceId={workspaceId} />
        </Tabs.Panel>
        <Tabs.Panel value="data" className={panel}>
          {memoryId && <FocusedMemory workspaceId={workspaceId} memoryId={memoryId} />}
          <WorkspaceBackup workspaceId={workspaceId} canExport={canManage} />
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  );
}

function SettingsLanguage() {
  const { locale, setLocale, t } = useI18n("app");
  return (
    <Select
      label={t("language")}
      value={locale}
      items={[
        { value: "en", label: "English", lang: "en" },
        { value: "zh", label: "简体中文", lang: "zh" },
      ]}
      onValueChange={setLocale}
    />
  );
}

function SettingsProjectRules({ workspaceId }: { workspaceId: string }) {
  const {
    client,
    navigation: { Link },
  } = useConsole();
  const t = useTranslations("app");
  const { data: projects = [] } = useQuery(client.queries.projects(workspaceId));
  const [projectId, setProjectId] = useState<string>();
  const project = projects.find(({ id }) => id === projectId) ?? projects[0];
  return (
    <>
      <Card className="grid gap-3 p-4 shadow-none sm:p-5">
        <Link
          href={consolePaths.integrations(workspaceId)}
          className="w-fit font-semibold text-accent-foreground underline-offset-4 hover:underline"
        >
          {t("connectorsCatalog")}
        </Link>
        {project && (
          <Select
            label={t("commandProject")}
            value={project.id}
            items={projects.map(({ id, name }) => ({ value: id, label: name }))}
            onValueChange={setProjectId}
          />
        )}
      </Card>
      {project && (
        <ProjectPathRules key={project.id} workspaceId={workspaceId} projectId={project.id} />
      )}
    </>
  );
}

function WorkspaceBackup({ workspaceId, canExport }: { workspaceId: string; canExport: boolean }) {
  const { client } = useConsole();
  const t = useTranslations("app");
  const backup = useMutation({
    mutationFn: async () => {
      const file = await client.exportWorkspace(workspaceId);
      saveDownloadedFile(await file.blob(), "kipivo-" + workspaceId + ".json");
    },
  });
  return (
    <Card className="grid gap-3 p-4 shadow-none sm:p-5">
      <h2 className="font-semibold">{t("backupTitle")}</h2>
      <p className="text-sm text-muted-foreground">{t("backupDisclosure")}</p>
      {canExport ? (
        <Button
          className="justify-self-start"
          disabled={backup.isPending}
          onClick={() => backup.mutate()}
        >
          {t("backupDownload")}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{t("settingsOwnerExport")}</p>
      )}
      {backup.isError && <Notice>{t("settingsFailed")}</Notice>}
    </Card>
  );
}

function PreferencesForm({
  account,
  workspaceId,
  defaults,
  credentials,
  refresh,
}: {
  account?: boolean;
  workspaceId: string;
  defaults: Preferences["workspace"] | Preferences["account"];
  credentials: Credential[];
  refresh: () => Promise<void>;
}) {
  const { client } = useConsole();
  const t = useTranslations("app");
  const save = useMutation({
    mutationFn: (form: FormData) => {
      const value = (key: string) => String(form.get(key) ?? "").trim() || null;
      const cents = (key: string) => (value(key) === null ? null : Number(value(key)));
      const fields = {
        credentialId: value("credential"),
        defaultModel: value("model"),
        defaultThinkingLevel: thinkingLevel.safeParse(value("thinking")).data ?? null,
        defaultApprovalMode: approvalMode.safeParse(value("approval")).data ?? null,
        dailySpendLimitCents: cents("daily"),
      };
      return account
        ? client.rpc.settings.saveAccount({ ...fields, monthlySpendLimitCents: cents("monthly") })
        : client.rpc.settings.saveWorkspace({ ...fields, workspaceId });
    },
    onSuccess: refresh,
  });
  return (
    <form
      className="grid min-w-0 gap-4 rounded-panel border border-border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(new FormData(event.currentTarget));
      }}
    >
      <h2 className="font-semibold">{t(account ? "settingsAccount" : "settingsWorkspace")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={t("settingsCredential")}
          name="credential"
          defaultValue={credentials.find(({ id }) => id === defaults.credentialId)?.id ?? ""}
          items={[
            { value: "", label: t("settingsInherit") },
            ...credentials.map(({ id, label, keyHint }) => ({
              value: id,
              label: `${label} ${keyHint}`,
            })),
          ]}
        />
        <SettingsField label={t("settingsModel")}>
          {(id) => <Input id={id} name="model" defaultValue={defaults.defaultModel ?? ""} />}
        </SettingsField>
        <Select
          label={t("settingsThinking")}
          name="thinking"
          defaultValue={defaults.defaultThinkingLevel ?? ""}
          items={[
            { value: "", label: t("settingsInherit") },
            ...thinkingLevel.options.map((value) => ({
              value,
              label: t(thinkingLabels[value]),
            })),
          ]}
        />
        <Select
          label={t("settingsApproval")}
          name="approval"
          defaultValue={defaults.defaultApprovalMode ?? ""}
          items={[
            { value: "", label: t("settingsInherit") },
            ...approvalMode.options.map((value) => ({
              value,
              label: t(approvalLabels[value]),
            })),
          ]}
        />
        <SettingsField label={t("settingsDaily")}>
          {(id) => (
            <Input
              type="number"
              min="0"
              max="10000000"
              id={id}
              name="daily"
              defaultValue={defaults.dailySpendLimitCents ?? ""}
            />
          )}
        </SettingsField>
        {"monthlySpendLimitCents" in defaults && (
          <SettingsField label={t("settingsMonthly")}>
            {(id) => (
              <Input
                type="number"
                min="0"
                max="10000000"
                id={id}
                name="monthly"
                defaultValue={defaults.monthlySpendLimitCents ?? ""}
              />
            )}
          </SettingsField>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{t("settingsBudgetHint")}</p>
      {save.isError && <Notice>{t("settingsFailed")}</Notice>}
      <Button type="submit" className="justify-self-start" disabled={save.isPending}>
        {t("settingsSave")}
      </Button>
    </form>
  );
}
