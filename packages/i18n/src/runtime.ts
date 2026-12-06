import { matchLocale } from "@voidmix/intl/core";

export const locales = ["en", "zh"] as const;
export type Locale = (typeof locales)[number];
export const baseLocale: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "zh";
}

export function localeForLanguageTag(languageTag?: string): Locale {
  return matchLocale(languageTag, locales) ?? baseLocale;
}
