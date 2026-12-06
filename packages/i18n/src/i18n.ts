import {
  createI18n,
  createReactI18n,
  type LookupMessage,
  type MessageKey,
  type MessageParams,
  type MessageTree,
} from "@voidmix/intl";
import { publicMessages as enPublicMessages } from "./messages/en/public";
import { publicMessages as zhPublicMessages } from "./messages/zh/public";
import { baseLocale, locales, type Locale } from "./runtime";

export const i18n = createI18n({
  locales,
  defaultLocale: baseLocale,
  namespaces: {
    public: {
      en: enPublicMessages,
      zh: zhPublicMessages,
    },
    app: {
      en: () => import("./messages/en/app").then((m) => m.appMessages),
      zh: () => import("./messages/zh/app").then((m) => m.appMessages),
    },
  },
});

type StaticMessageKey<T extends MessageTree> = {
  [K in MessageKey<T>]: [MessageParams<LookupMessage<T, K>>] extends [never] ? K : never;
}[MessageKey<T>];

export type PublicMessageKey = MessageKey<typeof enPublicMessages>;
export type PublicStaticMessageKey = StaticMessageKey<typeof enPublicMessages>;
export type AppMessageKey = MessageKey<typeof import("./messages/en/app").appMessages>;
export type AppStaticMessageKey = StaticMessageKey<typeof import("./messages/en/app").appMessages>;

export const { I18nProvider, NamespaceProvider, useLocale, useTranslations, useI18n } =
  createReactI18n(i18n);

export function useSetLocale() {
  return useLocale().setLocale;
}

const publicCatalogs = {
  en: enPublicMessages,
  zh: zhPublicMessages,
} as const;

export function getPublicTranslator(locale: Locale = baseLocale) {
  return i18n.createTranslator(locale, "public", { public: publicCatalogs[locale] });
}
