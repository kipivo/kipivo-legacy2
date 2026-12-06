import { useTranslations } from "@kipivo/i18n";
import { keys } from "@kipivo/client/react";
import { Badge, Button } from "@kipivo/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useAction } from "@kipivo/diff/shared";
import { useConsole } from "@kipivo/blocks";
import {
  SettingsError,
  SettingsListStatus,
  SettingsSection,
  type Bot,
} from "@kipivo/blocks/chat-support";

const scopes = ["local", "team", "private"] as const;
type Scope = (typeof scopes)[number];
const scopeCopy = {
  local: { label: "computerLocal", hint: "computerLocalHint" },
  team: { label: "computerTeam", hint: "computerTeamHint" },
  private: { label: "computerPrivate", hint: "computerPrivateHint" },
} as const;
const stateLabels = {
  suspended: "computerStateSuspended",
  starting: "computerStateStarting",
  running: "computerStateRunning",
  failed: "computerStateFailed",
} as const;

export function BotComputerSettings({ bot }: { bot: Bot }) {
  const { client } = useConsole();
  const t = useTranslations("app");
  const cache = useQueryClient();
  const action = useAction();
  const formId = useId();
  const [draft, setDraft] = useState<Scope>();
  const computers = useQuery({
    queryKey: [...keys.workspace(bot.workspaceId), "sandbox-computers"],
    queryFn: ({ signal }) => client.rpc.sandbox.list({ workspaceId: bot.workspaceId }, { signal }),
  });
  const computer = computers.data?.find(({ id }) => id === bot.sandboxComputerId);
  const current = bot.sandboxComputerId ? computer?.scope : "local";
  const selected = draft ?? current;

  function configure() {
    if (!selected || selected === current) return;
    void action.perform(async () => {
      const updated = await client.rpc.sandbox.configure({ botId: bot.id, scope: selected });
      cache.setQueryData(client.queries.bot(bot.workspaceId, bot.id).queryKey, {
        ...bot,
        sandboxComputerId: updated?.id ?? null,
      });
      await cache.invalidateQueries({ queryKey: keys.workspace(bot.workspaceId) });
      setDraft(undefined);
    });
  }

  return (
    <SettingsSection title={t("botSettingsComputer")} description={t("botSettingsComputerHint")}>
      <SettingsListStatus
        pending={computers.isPending}
        error={computers.error}
        retry={() => void computers.refetch()}
      />
      {computers.isSuccess && bot.sandboxComputerId && !computer && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("computerUnavailable")}
        </p>
      )}
      {computers.isSuccess && (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            configure();
          }}
        >
          <fieldset className="grid gap-2" disabled={action.pending}>
            <legend className="sr-only">{t("botSettingsComputer")}</legend>
            {scopes.map((scope) => (
              <div
                key={scope}
                className="grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-3 rounded-control border border-border px-3 py-2.5 has-checked:bg-muted/50"
              >
                <input
                  type="radio"
                  id={`${formId}-${scope}`}
                  name="scope"
                  value={scope}
                  checked={scope === selected}
                  onChange={() => setDraft(scope)}
                  aria-describedby={`${formId}-${scope}-hint`}
                  className="mt-1 size-4 accent-primary"
                />
                <div className="grid gap-1">
                  <label
                    htmlFor={`${formId}-${scope}`}
                    className="flex flex-wrap items-center gap-2 text-sm font-medium"
                  >
                    {t(scopeCopy[scope].label)}
                    {scope === current && <Badge tone="info">{t("computerSelected")}</Badge>}
                  </label>
                  <p id={`${formId}-${scope}-hint`} className="text-sm text-muted-foreground">
                    {t(scopeCopy[scope].hint)}
                  </p>
                  {scope === current && computer && (
                    <p className="text-sm text-muted-foreground">
                      {computer.name} · {t(stateLabels[computer.state])}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </fieldset>
          <SettingsError error={action.error} />
          <Button
            type="submit"
            variant="primary"
            className="justify-self-end"
            disabled={!selected || selected === current || action.pending}
          >
            {t(action.pending ? "botSettingsSaving" : "botSettingsSave")}
          </Button>
        </form>
      )}
    </SettingsSection>
  );
}
