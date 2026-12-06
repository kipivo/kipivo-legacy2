import { useTranslations } from "@kipivo/i18n";
import { LocaleProvider } from "@kipivo/i18n/sync";
import { NotFoundNotice } from "@kipivo/ui";
import { MotionRoot } from "@kipivo/ui/motion";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DesktopDocument } from "../layouts/document";
import { desktopLocaleStorageKey } from "../locale";
import appCss from "../app.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "color-scheme", content: "light dark" },
      { title: "Kipivo Desktop" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: Outlet,
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider storageKey={desktopLocaleStorageKey} storage="localStorage" syncDocument>
      <DesktopDocument>
        <MotionRoot>{children}</MotionRoot>
      </DesktopDocument>
    </LocaleProvider>
  );
}

function NotFound() {
  const t = useTranslations("public");
  return <NotFoundNotice message={t("publicNotFound")} />;
}
