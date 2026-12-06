import { useLocale } from "@kipivo/i18n";
import * as m from "@kipivo/i18n/messages";
import { Select } from "@kipivo/ui";
import { useTheme } from "tsr-themes";

export const appearanceThemes = ["system", "light", "dark"] as const;
export type AppearanceTheme = (typeof appearanceThemes)[number];

export const appearanceLabels = {
  system: m.appearanceSystem,
  light: m.appearanceLight,
  dark: m.appearanceDark,
} satisfies Record<AppearanceTheme, typeof m.appearanceSystem>;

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
  const { t } = useLocale();
  return (
    <div className="w-40 max-w-full">
      <Select
        label={t(m.appearance)}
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
