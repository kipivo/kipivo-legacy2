import { useTranslations } from "@kipivo/i18n";
import { id } from "@kipivo/protocol";
import { Stack, useLocalSearchParams } from "expo-router";
import { BotApprovalCard } from "../../bots/approval-card";
import { LoadError, Screen } from "../../ui";

export default function ApprovalRoute() {
  const params = useLocalSearchParams();
  const approvalId = id.safeParse(params.approvalId);
  const t = useTranslations("app");
  return (
    <Screen>
      <Stack.Screen options={{ title: t("activityPendingApprovals") }} />
      {approvalId.success ? (
        <BotApprovalCard approvalId={approvalId.data} focused />
      ) : (
        <LoadError />
      )}
    </Screen>
  );
}
