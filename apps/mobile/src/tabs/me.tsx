import {
  Analytics01Icon,
  ArrowUpRight01Icon,
  Bookmark01Icon,
  ContrastIcon,
  Globe02Icon,
  HelpCircleIcon,
  InformationCircleIcon,
  LaptopPhoneSyncIcon,
  Layers01Icon,
  Logout01Icon,
  Notification01Icon,
  Shield01Icon,
  SquareLock02Icon,
  VibrateIcon,
} from "@kipivo/icons";
import { MobileDiagnosticsSetting } from "../diagnostics";
import { keys, useRunners } from "@kipivo/client/react";
import { useI18n } from "@kipivo/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, Switch, Text, View } from "react-native";
import { apiUrl, signOutSession } from "../auth";
import { useMobileAuth } from "../auth-session";
import { disablePush, enablePush, hasRegisteredPush, unregisterPush } from "../notifications";
import { useReplayOnboarding } from "../onboarding";
import { usePreferences } from "../preferences";
import { useSession } from "../session";
import { useAccountUsage } from "../settings-usage";
import { useTheme } from "../theme";
import { Body, GroupedCard, GroupedRow } from "../ui";
import { TabPage } from "./page";

const appearanceLabels = {
  system: "appearanceSystem",
  dark: "appearanceDark",
  light: "appearanceLight",
} as const;

export function MeScreen() {
  const { client, workspaceId, account, workspaces, selectWorkspace } = useSession();
  const { signedOut } = useMobileAuth();
  const { preferences, saveFailed, loaded, update } = usePreferences();
  const replay = useReplayOnboarding();
  const router = useRouter();
  const { locale, t } = useI18n("app");
  const theme = useTheme();
  const usage = useAccountUsage();
  const runners = useRunners(client, workspaceId);
  const rules = useQuery(client.queries.approvalRules(workspaceId));
  const [expanded, setExpanded] = useState<"workspace" | "theme" | "language">();
  const [linkFailed, setLinkFailed] = useState(false);
  const cache = useQueryClient();
  const pushKey = [...keys.workspace(workspaceId), "local-push"] as const;
  const registered = useQuery({
    queryKey: pushKey,
    queryFn: hasRegisteredPush,
    staleTime: Infinity,
  });
  const notifications = useMutation({
    mutationFn: async (on: boolean) => {
      if (on) return enablePush(client.rpc, locale);
      await disablePush(client.rpc);
      return "off" as const;
    },
    onSuccess: (result) => cache.setQueryData(pushKey, result === "enabled"),
  });
  const logout = useMutation({
    mutationFn: async () => {
      const pushRemoved = await unregisterPush(client.rpc).then(
        () => true,
        () => false,
      );
      const revoked = await signOutSession();
      signedOut(!pushRemoved || !revoked);
    },
  });
  const languageLabels = { system: t("appearanceSystem"), en: "English", zh: "中文" };
  const displayName = account.name || account.email || t("consoleAccount");
  const spent = usage.data
    ? t("settingsToday", {
        amount: new Intl.NumberFormat(locale, { currency: "USD", style: "currency" }).format(
          usage.data.todayCents / 100,
        ),
      })
    : undefined;
  const online = runners.data?.filter(({ online }) => online).length;
  function openPublicPage(path: string) {
    if (!apiUrl) return;
    setLinkFailed(false);
    void Linking.openURL(new URL(`/${locale}/${path}`, apiUrl).href).catch(() =>
      setLinkFailed(true),
    );
  }
  return (
    <TabPage title={t("mobileMe")} scroll>
      <GroupedCard>
        <View style={styles.profile}>
          <View style={[styles.avatar, { backgroundColor: theme.sunken }]}>
            <Text style={{ color: theme.accent, fontSize: 24, fontWeight: "700" }}>
              {Array.from(displayName)[0]?.toLocaleUpperCase(locale)}
            </Text>
          </View>
          <View style={styles.identity}>
            <Text style={{ color: theme.ink, fontSize: 18, fontWeight: "700" }}>{displayName}</Text>
            {account.email && account.email !== displayName && (
              <Body tone="muted">{account.email}</Body>
            )}
          </View>
        </View>
        <GroupedRow
          title={t("settingsUsage")}
          detail={spent}
          icon={Analytics01Icon}
          onPress={() => router.push("/settings/usage")}
        />
      </GroupedCard>

      {workspaces.length > 1 && (
        <GroupedCard title={t("consoleWorkspace")}>
          <GroupedRow
            title={workspaces.find(({ id }) => id === workspaceId)?.name ?? t("consoleWorkspace")}
            icon={Layers01Icon}
            onPress={() => setExpanded(expanded === "workspace" ? undefined : "workspace")}
          />
          {expanded === "workspace" &&
            workspaces
              .filter(({ id }) => id !== workspaceId)
              .map(({ id, name }) => (
                <GroupedRow
                  key={id}
                  title={name}
                  onPress={() => {
                    selectWorkspace(id);
                    setExpanded(undefined);
                  }}
                />
              ))}
        </GroupedCard>
      )}

      <GroupedCard>
        <MobileDiagnosticsSetting />
      </GroupedCard>

      <GroupedCard title={t("mobileBotDevices")}>
        <GroupedRow
          title={t("mobilePermissions")}
          detail={rules.data && t("mobileRuleCount", { count: rules.data.length })}
          icon={Shield01Icon}
          onPress={() => router.push("/settings/approvals")}
        />
        <GroupedRow
          title={t("mobileManageDevices")}
          detail={online === undefined ? undefined : t("consoleOnline", { count: online })}
          icon={LaptopPhoneSyncIcon}
          onPress={() => router.push("/settings/runners")}
        />
        <GroupedRow
          title={t("mobileMemoryLibrary")}
          icon={Bookmark01Icon}
          onPress={() => router.push("/settings/memory")}
        />
      </GroupedCard>

      <GroupedCard title={t("mobilePreferences")}>
        <GroupedRow
          title={t("inboxQuiet")}
          icon={Notification01Icon}
          onPress={() => router.push("/settings/quiet-hours")}
        />
        <GroupedRow
          title={t("mobilePushNotifications")}
          icon={Notification01Icon}
          accessory={
            <Switch
              accessibilityLabel={t("mobilePushNotifications")}
              disabled={notifications.isPending || registered.isPending || logout.isPending}
              hitSlop={8}
              value={registered.data ?? false}
              onValueChange={notifications.mutate}
            />
          }
        />
        {notifications.isError && (
          <View style={styles.error}>
            <Body tone="danger">
              {t(notifications.variables ? "mobileNotifyError" : "mobilePushDisableError")}
            </Body>
          </View>
        )}
        {(notifications.data === "denied" || notifications.data === "unavailable") && (
          <View style={styles.error}>
            <Body tone="muted">
              {t(
                notifications.data === "denied"
                  ? "mobileNotifyDisabled"
                  : "mobileNotifyUnavailable",
              )}
            </Body>
          </View>
        )}
        <GroupedRow
          title={t("appearance")}
          value={t(appearanceLabels[preferences.theme])}
          icon={ContrastIcon}
          onPress={() => setExpanded(expanded === "theme" ? undefined : "theme")}
        />
        {expanded === "theme" &&
          loaded &&
          (["system", "dark", "light"] as const).map((mode) => (
            <GroupedRow
              key={mode}
              title={t(appearanceLabels[mode])}
              selected={preferences.theme === mode}
              onPress={() => {
                update({ theme: mode });
                setExpanded(undefined);
              }}
            />
          ))}
        <GroupedRow
          title={t("language")}
          value={languageLabels[preferences.language]}
          icon={Globe02Icon}
          onPress={() => setExpanded(expanded === "language" ? undefined : "language")}
        />
        {expanded === "language" &&
          loaded &&
          (["system", "zh", "en"] as const).map((language) => (
            <GroupedRow
              key={language}
              title={languageLabels[language]}
              selected={preferences.language === language}
              onPress={() => {
                update({ language });
                setExpanded(undefined);
              }}
            />
          ))}
        <GroupedRow
          title={t("mobileHaptics")}
          icon={VibrateIcon}
          accessory={
            <Switch
              accessibilityLabel={t("mobileHaptics")}
              disabled={!loaded}
              hitSlop={8}
              value={preferences.haptics}
              onValueChange={(haptics) => update({ haptics })}
            />
          }
        />
        {saveFailed && (
          <View style={styles.error}>
            <Body tone="danger">{t("mobilePreferenceSaveFailed")}</Body>
          </View>
        )}
      </GroupedCard>

      <GroupedCard>
        <GroupedRow
          title={t("mobileAccountSecurity")}
          icon={SquareLock02Icon}
          onPress={() => router.push("/settings/account")}
        />
      </GroupedCard>

      <GroupedCard title={t("mobileAbout")}>
        <GroupedRow title={t("mobileOnboardingReplay")} icon={HelpCircleIcon} onPress={replay} />
        <GroupedRow
          title={t("publicDocsTitle")}
          icon={ArrowUpRight01Icon}
          onPress={() => openPublicPage("docs")}
        />
        <GroupedRow
          title={t("publicPrivacyTitle")}
          icon={ArrowUpRight01Icon}
          onPress={() => openPublicPage("privacy")}
        />
        <GroupedRow
          title={t("publicTermsTitle")}
          icon={ArrowUpRight01Icon}
          onPress={() => openPublicPage("terms")}
        />
        {linkFailed && (
          <View style={styles.error}>
            <Body tone="danger">{t("mobileLoadError")}</Body>
          </View>
        )}
        <GroupedRow
          title={t("mobileVersion")}
          value={Constants.expoConfig?.version ?? "—"}
          icon={InformationCircleIcon}
        />
        <GroupedRow
          title={t("mobileLogout")}
          icon={Logout01Icon}
          onPress={logout.isPending || notifications.isPending ? undefined : () => logout.mutate()}
        />
        {logout.isError && (
          <View style={styles.error}>
            <Body tone="danger">{t("mobileLogoutError")}</Body>
          </View>
        )}
      </GroupedCard>
    </TabPage>
  );
}
const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  identity: { flex: 1 },
  error: { padding: 12 },
});
