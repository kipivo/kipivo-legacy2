import { useTranslations, type AppStaticMessageKey } from "@kipivo/i18n";
import { Select } from "@kipivo/ui";
import { useTheme } from "@voidmix/themes";

export const appearanceThemes = ["system", "light", "dark"] as const;
export type AppearanceTheme = (typeof appearanceThemes)[number];

export const appearanceLabels = {
  system: "appearanceSystem",
  light: "appearanceLight",
  dark: "appearanceDark",
} satisfies Record<AppearanceTheme, AppStaticMessageKey>;

function isAppearanceTheme(value: string | undefined): value is AppearanceTheme {
  return value === "system" || value === "light" || value === "dark";
}

export function useAppearanceTheme(): {
  theme: AppearanceTheme;
  setTheme: (theme: AppearanceTheme) => void;
} {
  const { theme, setTheme } = useTheme();
  return {
    theme: isAppearanceTheme(theme) ? theme : "system",
    setTheme,
  };
}

export function AppearanceSelect() {
  const { theme, setTheme } = useAppearanceTheme();
  const t = useTranslations("app");
  return (
    <div className="w-40 max-w-full">
      <Select
        label={t("appearance")}
        value={theme}
        items={appearanceThemes.map((value) => ({
          value,
          label: t(appearanceLabels[value]),
        }))}
        onValueChange={setTheme}
      />
    </div>
  );
}
