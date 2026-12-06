import { useLocale } from "@kipivo/i18n";
import { language, publicSkip } from "@kipivo/i18n/messages";
import { isLocale } from "@kipivo/i18n/runtime";
import { LanguageFooter, SkipLink } from "@kipivo/ui";
import { HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ThemeProvider } from "tsr-themes";
import { DesktopDispatchWindow } from "../features/desktop/quick-dispatch";
import { DesktopUpdate } from "../features/desktop/desktop-update";
import { useInitializeLocale } from "../locale";
import {
  DesktopSessionProvider,
  DesktopTitlebar,
  useDesktopSession,
} from "../features/desktop/session";

const options = [
  { value: "en", label: "English", lang: "en" },
  { value: "zh", label: "简体中文", lang: "zh" },
];

function DesktopLanguageControl() {
  const { locale, setLocale, t } = useLocale();
  const { host } = useDesktopSession();
  const inConsole = useLocation({
    select: ({ pathname }) => pathname === "/console" || pathname.startsWith("/console/"),
  });
  if (host && inConsole) return null;
  return (
    <LanguageFooter
      label={t(language)}
      value={locale}
      options={options}
      onChange={(value) => {
        if (isLocale(value)) setLocale(value);
      }}
    />
  );
}

export function DesktopDocument({ children }: { children: ReactNode }) {
  const { locale, t } = useLocale();
  useInitializeLocale();
  const [dispatch, setDispatch] = useState(false);
  useEffect(() => {
    void import("@tauri-apps/api/webviewWindow")
      .then(({ getCurrentWebviewWindow }) =>
        setDispatch(getCurrentWebviewWindow().label === "dispatch"),
      )
      .catch(() => undefined);
  }, []);
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          storageKey="kipivo_theme"
          storage="localStorage"
          defaultTheme="system"
          disableTransitionOnChange
        >
          <SkipLink href="#main" label={t(publicSkip)} />
          <DesktopSessionProvider>
            {dispatch ? (
              <DesktopDispatchWindow />
            ) : (
              <>
                <DesktopTitlebar />
                <DesktopUpdate />
                {children}
                <DesktopLanguageControl />
              </>
            )}
          </DesktopSessionProvider>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
