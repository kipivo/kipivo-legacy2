import { useTranslations } from "@kipivo/i18n";
import { runnerLabels } from "@kipivo/protocol";
import { Input } from "@kipivo/ui";

export const parseLabelInput = (text: string) =>
  runnerLabels.safeParse([
    ...new Set(
      text
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean),
    ),
  ]);

export function RunnerLabelsInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("app");
  const valid = parseLabelInput(value).success;
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-xs font-semibold text-muted-foreground">
        {t("routingRequiredLabels")}
      </span>
      <Input
        value={value}
        placeholder={t("routingLabelsHint")}
        maxLength={1568}
        disabled={disabled}
        aria-invalid={!valid}
        onChange={(event) => onChange(event.target.value)}
      />
      {!valid && (
        <span role="alert" className="text-xs text-destructive">
          {t("routingInvalidLabels")}
        </span>
      )}
    </label>
  );
}
