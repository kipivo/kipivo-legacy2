import { sha } from "@kipivo/protocol";
import type { Locale } from "./runtime";
import { getAppTranslator } from "./sync";

export function describeCheckpointRestore(content: string, locale: Locale) {
  try {
    const result = JSON.parse(content);
    if (typeof result?.branch === "string" && sha.safeParse(result.sha).success) {
      return getAppTranslator(locale)("reviewRestoreResult", {
        branch: result.branch,
        sha: result.sha,
      });
    }
  } catch {
    // Older or incomplete messages remain readable.
  }
  return content;
}
