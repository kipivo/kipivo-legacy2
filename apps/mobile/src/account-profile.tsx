import { useTranslations } from "@kipivo/i18n";
import { Action, Section } from "./ui";

export function AccountProfileChoices({
  profiles,
  value,
  onChange,
  disabled,
}: {
  profiles: readonly string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("app");
  if (!profiles.length) return null;
  const current = profiles.includes(value) ? value : "";
  return (
    <Section title={t("commandAccountProfile")}>
      {["", ...profiles].map((item) => (
        <Action
          key={item}
          label={item || t("commandDefaultProfile")}
          kind={item === current ? "primary" : "secondary"}
          disabled={disabled}
          onPress={() => onChange(item)}
        />
      ))}
    </Section>
  );
}
