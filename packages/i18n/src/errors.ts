import { errorCode, type BotLimitCode, type ErrorCode } from "@kipivo/protocol";
import { readErrorDetails } from "@voidmix/intl/core";
import type { AppMessageKey } from "./i18n";
import { baseLocale, type Locale } from "./runtime";
import { getAppTranslator } from "./sync";

const errorKeys = {
  executor_failed: "errorExecutorFailed",
  timeout: "errorTimeout",
  runner_lost: "errorRunnerLost",
  binding_invalid: "errorBindingInvalid",
  checkpoint_invalid: "errorCheckpointInvalid",
  checkpoint_failed: "errorCheckpointFailed",
  merge_strategy_unsupported: "errorMergeStrategyUnsupported",
  merge_conflict: "errorMergeConflict",
  checkout_dirty: "errorCheckoutDirty",
  not_on_default_branch: "errorNotOnDefaultBranch",
  protocol_incompatible: "errorProtocolIncompatible",
  stale_head: "errorStaleHead",
  truncated_diff_unconfirmed: "errorTruncatedDiffUnconfirmed",
  invalid_run_transition: "errorInvalidRunTransition",
} as const satisfies Record<ErrorCode, AppMessageKey>;

const skillImportErrors = {
  skill_source_invalid: "errorSkillSourceInvalid",
  skill_fetch_failed: "errorSkillFetchFailed",
  skill_too_large: "errorSkillTooLarge",
  skill_name_conflict: "errorSkillNameConflict",
} as const satisfies Record<string, AppMessageKey>;

export function errorMessage(code: ErrorCode, locale: Locale = baseLocale) {
  return getAppTranslator(locale)(errorKeys[code]);
}

export function actionErrorMessage(error: unknown, locale: Locale = baseLocale) {
  const details = readErrorDetails(error);
  const code = details?.code;
  const t = getAppTranslator(locale);
  if (code) {
    if (Object.hasOwn(skillImportErrors, code)) {
      return t(skillImportErrors[code as keyof typeof skillImportErrors]);
    }
    const result = errorCode.safeParse(code);
    if (result.success) return t(errorKeys[result.data]);
  }
  return t("errorUnknown");
}

export function botLimitMessage(code: BotLimitCode, locale: Locale = baseLocale) {
  const t = getAppTranslator(locale);
  return code === "spending_limit_reached" ? t("errorSpendingLimit") : t("errorLoopLimit");
}
