import { useTranslations } from "@kipivo/i18n";
import { useId } from "react";
import { Select } from "@kipivo/ui";

export function AccountProfileSelect({
  profiles,
  value,
  onChange,
  disabled,
}: {
  profiles?: readonly string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const t = useTranslations("app");
  if (!profiles?.length) return null;
  return (
    <Select
      id={id}
      label={t("commandAccountProfile")}
      items={[
        { value: "", label: t("commandDefaultProfile") },
        ...profiles.map((label) => ({ value: label, label })),
      ]}
      value={profiles.includes(value) ? value : ""}
      onValueChange={(item) => onChange(item ?? "")}
      disabled={disabled}
    />
  );
}
