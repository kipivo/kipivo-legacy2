import { MoreHorizontalCircle01Icon, Settings02Icon } from "@kipivo/icons";
import { MobileIcon } from "../icons";
import { keys } from "@kipivo/client/react";
import { useI18n } from "@kipivo/i18n";
import { actionErrorMessage } from "@kipivo/i18n/errors";
import type { RpcInput, RpcOutput } from "@kipivo/protocol";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { useSession } from "../session";
import { useTheme } from "../theme";
import { LoadError, Pending, Screen } from "../ui";
import { Conversation } from "./conversation-thread";

type Bot = RpcOutput["bots"]["get"];

export function BotConversation({ botId, approvalId }: { botId: string; approvalId?: string }) {
  const { client, workspaceId } = useSession();
  const router = useRouter();
  const { locale, t } = useI18n("app");
  const theme = useTheme();
  const cache = useQueryClient();
  const bot = useQuery(client.queries.bot(workspaceId, botId));
  const [now] = useState(Date.now);

  const organize = useMutation({
    mutationFn: (input: RpcInput["bots"]["organize"]) => client.rpc.bots.organize(input),
    onSuccess: (updated) => {
      cache.setQueryData(client.queries.bot(workspaceId, updated.id).queryKey, updated);
      void cache.invalidateQueries({ queryKey: client.queries.bots(workspaceId).queryKey });
    },
    onError: (error) => Alert.alert(t("botOrganizeFailed"), actionErrorMessage(error, locale)),
  });

  const duplicate = useMutation({
    mutationFn: (source: Bot) => {
      const suffix = ` (${t("botCopySuffix")})`;
      const name = `${source.name
        .trim()
        .slice(0, Math.max(1, 200 - suffix.length))
        .trimEnd()}${suffix}`;
      return client.rpc.bots.create({
        workspaceId,
        name,
        rolePrompt: source.rolePrompt,
        defaultProjectId: source.defaultProjectId,
        defaultExecutor: source.defaultExecutor,
        defaultModel: source.defaultModel,
        approvalMode: source.approvalMode,
        runtimeMode: source.runtimeMode,
        preferredRunnerId: source.preferredRunnerId,
        ...(source.requiredLabels?.length ? { requiredLabels: source.requiredLabels } : {}),
      });
    },
    onSuccess: (created) => {
      void cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      router.replace({ pathname: "/bots/[botId]", params: { botId: created.id, workspaceId } });
    },
    onError: (error) => Alert.alert(t("botDuplicateFailed"), actionErrorMessage(error, locale)),
  });

  const remove = useMutation({
    mutationFn: () => client.rpc.bots.delete({ botId }),
    onSuccess: () => {
      cache.removeQueries({ queryKey: client.queries.bot(workspaceId, botId).queryKey });
      void cache.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      router.back();
    },
    onError: (error) => Alert.alert(t("botDeleteFailed"), actionErrorMessage(error, locale)),
  });

  if (bot.isPending)
    return (
      <Screen>
        <Pending />
      </Screen>
    );
  if (!bot.data)
    return (
      <Screen>
        <LoadError retry={bot.refetch} />
      </Screen>
    );
  if (bot.data.workspaceId !== workspaceId)
    return (
      <Screen>
        <LoadError />
      </Screen>
    );

  const currentBot = bot.data;
  const snoozed = !!currentBot.snoozedUntil && Date.parse(currentBot.snoozedUntil) > now;

  function openSessionActions() {
    Alert.alert(currentBot.name, undefined, [
      {
        text: t("botEdit"),
        onPress: () =>
          router.push({
            pathname: "/bots/[botId]/settings/[section]",
            params: { botId, workspaceId, section: "general" },
          }),
      },
      {
        text: t(currentBot.pinnedAt ? "botUnpin" : "botPin"),
        onPress: () => organize.mutate({ botId, pinned: !currentBot.pinnedAt }),
      },
      {
        text: t(snoozed ? "botUnsnooze" : "botSnooze"),
        onPress: () =>
          organize.mutate({
            botId,
            snoozedUntil: snoozed ? null : new Date(Date.now() + 3_600_000).toISOString(),
          }),
      },
      {
        text: t("botDuplicate"),
        onPress: () => duplicate.mutate(currentBot),
      },
      {
        text: t("botDelete"),
        style: "destructive",
        onPress: () =>
          Alert.alert(t("botDelete"), t("botDeleteConfirm", { name: currentBot.name }), [
            { text: t("botSettingsCancel"), style: "cancel" },
            {
              text: t("botDelete"),
              style: "destructive",
              onPress: () => remove.mutate(),
            },
          ]),
      },
      { text: t("botSettingsCancel"), style: "cancel" },
    ]);
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: currentBot.name,
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("botThreadActions", { name: currentBot.name })}
                onPress={openSessionActions}
                style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <MobileIcon icon={MoreHorizontalCircle01Icon} size={21} color={theme.ink} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("botSettingsTitle")}
                onPress={() =>
                  router.push({
                    pathname: "/bots/[botId]/settings",
                    params: { botId, workspaceId },
                  })
                }
                style={({ pressed }) => [styles.headerButton, { opacity: pressed ? 0.6 : 1 }]}
              >
                <MobileIcon icon={Settings02Icon} size={20} color={theme.ink} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Conversation bot={currentBot} approvalId={approvalId} />
    </>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
});
