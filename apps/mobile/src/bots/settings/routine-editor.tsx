import { useTranslations } from "@kipivo/i18n";
import { useState } from "react";
import { Switch, View } from "react-native";
import { Action, Body, Field, Section } from "../../ui";
import { SettingsActions, SettingsError, SettingsOptions } from "./controls";
import {
  makeRoutineDraft,
  parseRoutineDraft,
  type Routine,
  type RoutineDraft,
  type RoutineFields,
} from "./routine-draft";

const modes = [
  { value: "in_chat", label: "routineModeInChat", hint: "routineModeInChatHint" },
  { value: "alongside", label: "routineModeAlongside", hint: "routineModeAlongsideHint" },
] as const;

const errors = {
  endsAt: "routineEndsAtInvalid",
  cron: "routineCronHint",
  timezone: "routineTimezoneHint",
  fields: "routineFieldsInvalid",
} as const;
type ValidationError = keyof typeof errors;

export function RoutineEditor({
  routine,
  canEnable,
  busy,
  error,
  onSave,
  onCancel,
}: {
  routine: Routine | null;
  canEnable: boolean;
  busy: boolean;
  error: unknown;
  onSave: (fields: RoutineFields) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("app");
  const [draft, setDraft] = useState(() => makeRoutineDraft(routine, canEnable));
  const [validation, setValidation] = useState<ValidationError>();

  function change<Key extends keyof RoutineDraft>(key: Key, value: RoutineDraft[Key]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setValidation(undefined);
  }

  function save() {
    const parsed = parseRoutineDraft(draft, routine);
    if (parsed.error) setValidation(parsed.error);
    else onSave(parsed.fields);
  }

  return (
    <Section title={t(routine ? "routineEdit" : "routineAdd")}>
      <Field
        label={t("routineName")}
        editable={!busy}
        maxLength={200}
        value={draft.name}
        onChangeText={(value) => change("name", value)}
      />
      <Field
        label={t("routinePrompt")}
        editable={!busy}
        multiline
        maxLength={32_000}
        value={draft.prompt}
        onChangeText={(value) => change("prompt", value)}
      />
      <SettingsOptions
        label={t("routineMode")}
        options={modes.map(({ value, label, hint }) => ({
          value,
          label: t(label),
          hint: t(hint),
        }))}
        value={draft.mode}
        disabled={busy}
        onChange={(value) => change("mode", value)}
      />
      <Field
        label={t("routineCron")}
        placeholder="0 9 * * 1-5"
        autoCorrect={false}
        autoCapitalize="none"
        editable={!busy}
        maxLength={120}
        value={draft.cron}
        onChangeText={(value) => change("cron", value)}
      />
      <Body tone="muted">{t("routineCronHint")}</Body>
      <Field
        label={t("routineTimezone")}
        autoCorrect={false}
        autoCapitalize="none"
        editable={!busy}
        maxLength={100}
        value={draft.timezone}
        onChangeText={(value) => change("timezone", value)}
      />
      <Body tone="muted">{t("routineTimezoneHint")}</Body>
      <Field
        label={t("routineEndsAtUtc")}
        autoCorrect={false}
        editable={!busy}
        placeholder="YYYY-MM-DD HH:mm"
        maxLength={16}
        value={draft.endsAt}
        onChangeText={(value) => change("endsAt", value)}
      />
      <Body tone="muted">{t("routineEndsAtHint")}</Body>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Body>{t("routineOnlyNotify")}</Body>
        <Switch
          accessibilityLabel={t("routineOnlyNotify")}
          value={draft.onlyNotifyOnChange ?? false}
          disabled={busy}
          onValueChange={(value) => change("onlyNotifyOnChange", value)}
        />
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <Body>{t(draft.enabled ? "routineEnabled" : "routineDisabled")}</Body>
        </View>
        <Switch
          accessibilityLabel={t("routineEnabled")}
          value={draft.enabled}
          disabled={busy || (!canEnable && !draft.enabled)}
          onValueChange={(value) => change("enabled", value)}
        />
      </View>
      {!canEnable && <Body tone="muted">{t("routineProjectRequired")}</Body>}
      {validation && (
        <View accessibilityLiveRegion="polite">
          <Body tone="danger">{t(errors[validation])}</Body>
        </View>
      )}
      <SettingsError error={error} />
      <SettingsActions>
        <Action
          label={t(busy ? "botSettingsSaving" : "botSettingsSave")}
          disabled={
            busy ||
            (draft.enabled && !canEnable) ||
            !draft.name.trim() ||
            !draft.prompt.trim() ||
            !draft.cron.trim() ||
            !draft.timezone.trim()
          }
          onPress={save}
        />
        <Action
          label={t("botSettingsCancel")}
          kind="secondary"
          disabled={busy}
          onPress={onCancel}
        />
      </SettingsActions>
    </Section>
  );
}
