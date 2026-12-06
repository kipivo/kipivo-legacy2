import type { Locale } from "@kipivo/i18n";
import { getAppTranslator } from "@kipivo/i18n/sync";

export function runnerStatusLabel(status: string, locale: Locale): string {
  switch (status) {
    case "checking":
      return getAppTranslator(locale)("desktopRunnerChecking");
    case "reused":
      return getAppTranslator(locale)("desktopRunnerReused");
    case "started":
      return getAppTranslator(locale)("desktopRunnerStarted");
    default:
      return status;
  }
}
