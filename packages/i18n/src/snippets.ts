import type { Locale } from "./runtime";
import { getAppTranslator } from "./sync";

export function builtInSnippets(
  locale: Locale,
): { slug: string; title: string; template: string }[] {
  const t = getAppTranslator(locale);
  return [
    {
      slug: "fix-ci",
      title: t("snippetsFixCi"),
      template: t("snippetsFixCiPrompt"),
    },
    {
      slug: "add-tests",
      title: t("snippetsAddTests"),
      template: t("snippetsAddTestsPrompt"),
    },
    {
      slug: "review-security",
      title: t("snippetsReviewSecurity"),
      template: t("snippetsReviewSecurityPrompt"),
    },
  ];
}
