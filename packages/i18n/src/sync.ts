import { createElement, type ReactNode } from "react";
import type { LocaleStorageAdapter, LocaleStorageMode } from "@voidmix/intl";
import { I18nProvider, i18n } from "./i18n";
import { appMessages as enAppMessages } from "./messages/en/app";
import { publicMessages as enPublicMessages } from "./messages/en/public";
import { appMessages as zhAppMessages } from "./messages/zh/app";
import { publicMessages as zhPublicMessages } from "./messages/zh/public";
import { baseLocale, type Locale } from "./runtime";

const syncCatalogs = {
  en: { public: enPublicMessages, app: enAppMessages },
  zh: { public: zhPublicMessages, app: zhAppMessages },
} as const;

let primed = false;

function ensureSyncCatalogsPrimed() {
  if (primed) return;
  primed = true;
  i18n.prime("en", syncCatalogs.en);
  i18n.prime("zh", syncCatalogs.zh);
}

/**
 * Synchronous typed translator for the full `app` catalog (including `public` keys).
 * Intended for API server code (`apps/api`), synchronous domain helpers, Desktop, and Mobile.
 */
export function getAppTranslator(locale: Locale = baseLocale) {
  ensureSyncCatalogsPrimed();
  return i18n.createTranslator(locale, "app", syncCatalogs[locale]);
}

/**
 * Synchronous `LocaleProvider` for Desktop, Mobile, and unit tests.
 * Primes both `public` and `app` catalogs synchronously so initial render & `renderToStaticMarkup`
 * resolve every message immediately with zero async loading state.
 */
export function LocaleProvider({
  initialLocale = baseLocale,
  storageKey = "kipivo_locale",
  storage = "none",
  storageAdapter,
  syncDocument = false,
  syncTabs = false,
  onLocaleChange,
  children,
}: {
  initialLocale?: Locale;
  storageKey?: string;
  storage?: LocaleStorageMode;
  storageAdapter?: LocaleStorageAdapter;
  syncDocument?: boolean;
  syncTabs?: boolean;
  onLocaleChange?: (locale: Locale) => unknown;
  children: ReactNode;
}) {
  ensureSyncCatalogsPrimed();
  return createElement(I18nProvider, {
    i18n,
    initialLocale,
    initialMessages: syncCatalogs[initialLocale],
    storageKey,
    storage,
    storageAdapter,
    syncDocument,
    syncTabs,
    onLocaleChange,
    children,
  });
}
