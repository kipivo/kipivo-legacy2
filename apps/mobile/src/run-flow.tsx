import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import { runFlowMode, type RunFlowMode } from "@kipivo/protocol";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Action, Section } from "./ui";

const flowLabels = {
  run: "runFlowRun",
  analyze_then_do: "runFlowAnalyzeThenDo",
  wait_for_go: "runFlowWaitForGo",
} satisfies Record<RunFlowMode, AppStaticMessageKey>;

const key = "kipivo.runFlowMode";
export function useRunFlowPreference(modes: readonly RunFlowMode[]) {
  const [saved, setSaved] = useState<RunFlowMode>("run");
  useEffect(() => {
    let active = true;
    void SecureStore.getItemAsync(key)
      .then((value) => {
        if (active) setSaved(runFlowMode.safeParse(value).data ?? "run");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return {
    value: modes.includes(saved) ? saved : ("run" as const),
    select: (mode: RunFlowMode) => {
      setSaved(mode);
      void SecureStore.setItemAsync(key, mode).catch(() => undefined);
    },
  };
}

export function RunFlowChoices({
  modes,
  value,
  select,
  disabled,
}: {
  modes: readonly RunFlowMode[];
  value: RunFlowMode;
  select: (mode: RunFlowMode) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("app");
  if (modes.length < 2) return null;
  return (
    <Section title={t("runFlowLabel")}>
      {modes.map((mode) => (
        <Action
          key={mode}
          label={t(flowLabels[mode])}
          kind={value === mode ? "primary" : "secondary"}
          disabled={disabled}
          onPress={() => select(mode)}
        />
      ))}
    </Section>
  );
}
