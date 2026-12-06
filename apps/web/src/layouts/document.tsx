import { useLocale } from "@kipivo/i18n";
import { publicSkip } from "@kipivo/i18n/messages";
import { isLocale } from "@kipivo/i18n/runtime";
import { SkipLink } from "@kipivo/ui";
import { HeadContent, Scripts, useMatches } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeProvider } from "tsr-themes";
import { getHtmlThemeProps } from "tsr-themes/server";
import { themeStorageKey } from "../theme";

export function WebDocument({
  initialTheme,
  children,
}: {
  initialTheme?: string;
  children: ReactNode;
}) {
  const { locale: preference } = useLocale();
  const publicLanguage = useMatches({
    select: (matches) => {
      if (matches.some((match) => match._notFound)) return undefined;
      const params = matches.at(-1)?.params;
      return params && "lang" in params && isLocale(params.lang) ? params.lang : undefined;
    },
  });
  const locale = publicLanguage ?? preference;
  const htmlThemeProps = getHtmlThemeProps(initialTheme, { attribute: "data-theme" });
  return (
    <html lang={locale} {...htmlThemeProps} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          storageKey={themeStorageKey}
          storage="both"
          defaultTheme="system"
          initialTheme={initialTheme}
          disableTransitionOnChange
        >
          <SkipLink href="#main" label={publicSkip({}, { locale })} />
          {children}
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
