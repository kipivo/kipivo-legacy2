import { useTranslations } from "@kipivo/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Modal, Switch, View } from "react-native";
import { clearLocalSession } from "./auth";
import { useMobileAuth } from "./auth-session";
import { clearLocalPushToken } from "./notifications";
import { useSession } from "./session";
import { Action, Body, Field, Screen, Section } from "./ui";

const securityKey = ["account-security"] as const;
export function AccountSecurity() {
  const { client } = useSession();
  const { signedOut } = useMobileAuth();
  const t = useTranslations("app");
  const cache = useQueryClient();
  const [mode, setMode] = useState<"password" | "delete">();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [revokeOthers, setRevokeOthers] = useState(false);
  const account = useQuery({
    queryKey: [...securityKey, "status"],
    queryFn: () => client.rpc.account.security({}),
  });
  const sessions = useQuery({
    queryKey: [...securityKey, "sessions"],
    queryFn: () => client.rpc.account.listSessions({}),
  });
  const refresh = () => cache.invalidateQueries({ queryKey: securityKey });
  const revoke = useMutation({
    mutationFn: (sessionId?: string) =>
      sessionId
        ? client.rpc.account.revokeSession({ sessionId })
        : client.rpc.account.revokeOtherSessions({}),
    onSuccess: refresh,
  });
  const change = useMutation({
    mutationFn: () =>
      client.rpc.account.changePassword({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: revokeOthers,
      }),
    onSuccess: () => {
      close();
      void refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () =>
      client.rpc.account.delete({
        confirm: "DELETE",
        password: account.data?.hasPassword ? current : undefined,
      }),
    onSuccess: async () => {
      close();
      const cleanup = await Promise.allSettled([clearLocalSession(), clearLocalPushToken()]);
      signedOut(cleanup.some((result) => result.status === "rejected"));
    },
  });
  function close() {
    setMode(undefined);
    setCurrent("");
    setNext("");
    setConfirm("");
    setRevokeOthers(false);
  }
  function open(value: "password" | "delete") {
    change.reset();
    remove.reset();
    setMode(value);
  }
  const deleting = mode === "delete";
  const busy = remove.isPending || change.isPending;
  return (
    <Section title={t("accountTitle")}>
      <Body>{t("accountSessions")}</Body>
      {sessions.data?.map((session) => (
        <View key={session.id} style={{ gap: 6 }}>
          <Body>
            {session.current ? t("accountCurrent") : session.userAgent || t("accountUnknownDevice")}
          </Body>
          <Body tone="muted">
            {[new Date(session.createdAt).toLocaleString(), session.ipAddress]
              .filter(Boolean)
              .join(" · ")}
          </Body>
          {!session.current && (
            <Action
              kind="secondary"
              label={t("accountRevoke")}
              disabled={revoke.isPending}
              onPress={() => revoke.mutate(session.id)}
            />
          )}
        </View>
      ))}
      {sessions.data?.some((session) => !session.current) && (
        <Action
          kind="secondary"
          label={t("accountRevokeOthers")}
          onPress={() => revoke.mutate(undefined)}
          disabled={revoke.isPending}
        />
      )}
      {account.data?.hasPassword && (
        <Action
          kind="secondary"
          label={t("accountChangePassword")}
          onPress={() => open("password")}
        />
      )}
      <Action
        kind="secondary"
        label={t("accountDelete")}
        disabled={!account.data}
        onPress={() => open("delete")}
      />
      {(account.isError || sessions.isError || revoke.isError) && (
        <Body tone="danger">{t("accountFailed")}</Body>
      )}
      {change.isSuccess && <Body>{t("accountUpdated")}</Body>}
      <Modal
        visible={!!mode}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          if (!busy) close();
        }}
      >
        <Screen adjustForKeyboard includeTopInset>
          <Section title={t(deleting ? "accountDelete" : "accountChangePassword")}>
            {deleting && <Body tone="danger">{t("accountDeleteNotice")}</Body>}
            {account.data?.hasPassword && (
              <Field
                label={t("accountCurrentPassword")}
                secureTextEntry
                autoComplete="current-password"
                maxLength={128}
                value={current}
                onChangeText={setCurrent}
              />
            )}
            {deleting ? (
              <Field
                label={t("accountDeleteConfirm")}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                value={confirm}
                onChangeText={setConfirm}
              />
            ) : (
              <>
                <Field
                  label={t("accountNewPassword")}
                  secureTextEntry
                  autoComplete="new-password"
                  maxLength={128}
                  value={next}
                  onChangeText={setNext}
                />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Switch
                    accessibilityLabel={t("accountRevokeOthers")}
                    value={revokeOthers}
                    onValueChange={setRevokeOthers}
                  />
                  <Body>{t("accountRevokeOthers")}</Body>
                </View>
              </>
            )}
            {(remove.isError || change.isError) && <Body tone="danger">{t("accountFailed")}</Body>}
            <Action kind="secondary" label={t("accountCancel")} disabled={busy} onPress={close} />
            <Action
              label={t(deleting ? "accountDelete" : "accountChangePassword")}
              disabled={
                busy ||
                (!!account.data?.hasPassword && !current) ||
                (deleting ? confirm !== "DELETE" : next.length < 12)
              }
              onPress={() => (deleting ? remove.mutate() : change.mutate())}
            />
          </Section>
        </Screen>
      </Modal>
    </Section>
  );
}
