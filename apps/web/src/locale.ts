import { baseLocale, i18n, isLocale, locales, type Locale } from "@kipivo/i18n";
import { resolveRequestLocale } from "@kipivo/i18n/server";
import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";

export const localeCookie = "kipivo_locale";

const cacheableLocalizedPath = /^\/(en|zh)(?:\/(?:docs|privacy|terms))?\/?$/;

function extractLocalizedPathLocale(pathname: string): Locale | undefined {
  const match = cacheableLocalizedPath.exec(pathname);
  return isLocale(match?.[1]) ? match[1] : undefined;
}

export const requestLocale = createServerFn().handler(() => {
  const resolved = resolveRequestLocale(getRequest(), {
    locales,
    defaultLocale: baseLocale,
    storageKey: localeCookie,
    extractPathLocale: extractLocalizedPathLocale,
  });
  if (resolved.vary) {
    setResponseHeader("Vary", resolved.vary);
  }
  return resolved.locale;
});

export async function preloadAppMessages(locale?: Locale): Promise<void> {
  const target =
    locale ??
    (import.meta.env.SSR
      ? await requestLocale()
      : typeof document !== "undefined" && isLocale(document.documentElement.lang)
        ? document.documentElement.lang
        : baseLocale);
  await i18n.load(target, ["app"]);
}
