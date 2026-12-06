import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import { runFlowMode, type RunFlowMode } from "@kipivo/protocol";
import { Select } from "@kipivo/ui";
import { useId } from "react";
import { useConsolePrefs, useHydrateConsolePrefs } from "./store/console-prefs";

const flowLabels = {
  run: "runFlowRun",
  analyze_then_do: "runFlowAnalyzeThenDo",
  wait_for_go: "runFlowWaitForGo",
} satisfies Record<RunFlowMode, AppStaticMessageKey>;

export function useRunFlowPreference(modes: readonly RunFlowMode[]) {
  useHydrateConsolePrefs();
  const saved = useConsolePrefs((state) => state.runFlowMode);
  const select = useConsolePrefs((state) => state.setRunFlowMode);
  return { value: modes.includes(saved) ? saved : ("run" as const), select };
}

export function RunFlowSelect({
  modes,
  value,
  select,
  disabled,
  compact = false,
}: {
  modes: readonly RunFlowMode[];
  value: RunFlowMode;
  select: (mode: RunFlowMode) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const id = useId();
  const t = useTranslations("app");
  if (modes.length < 2) return null;
  return (
    <Select
      id={id}
      label={compact ? undefined : t("runFlowLabel")}
      aria-label={compact ? t("runFlowLabel") : undefined}
      size={compact ? "sm" : undefined}
      className={compact ? "w-auto" : undefined}
      disabled={disabled}
      value={value}
      items={modes.map((mode) => ({ value: mode, label: t(flowLabels[mode]) }))}
      onValueChange={(mode) => {
        const parsed = runFlowMode.safeParse(mode);
        if (parsed.success && modes.includes(parsed.data)) select(parsed.data);
      }}
    />
  );
}
