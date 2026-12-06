import { i18n, I18nProvider, useTranslations } from "@kipivo/i18n";
import { NotFoundNotice } from "@kipivo/ui";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { WebDocument } from "../layouts/document";
import { WebLanguageFooter } from "../components/language-footer";
import { localeCookie, requestLocale } from "../locale";
import { requestTheme } from "../theme";
import appCss from "../app.css?url";

export const Route = createRootRoute({
  loader: async () => {
    const [locale, theme] = await Promise.all([requestLocale(), requestTheme()]);
    return { locale, theme };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "color-scheme", content: "light dark" },
      { name: "referrer", content: "same-origin" },
      { title: "Kipivo" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  component: Outlet,
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  const { locale: initialLocale, theme: initialTheme } = Route.useLoaderData();
  return (
    <I18nProvider
      i18n={i18n}
      initialLocale={initialLocale}
      storageKey={localeCookie}
      storage="cookie"
      syncDocument={false}
    >
      <WebDocument initialTheme={initialTheme}>{children}</WebDocument>
    </I18nProvider>
  );
}

function NotFound() {
  const t = useTranslations("public");
  return (
    <>
      <NotFoundNotice message={t("publicNotFound")} />
      <WebLanguageFooter />
    </>
  );
}
