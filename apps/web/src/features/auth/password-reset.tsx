import { useTranslations } from "@kipivo/i18n";
import { Button, Notice } from "@kipivo/ui";
import { useState, useSyncExternalStore } from "react";
import { AuthFooterBand, AuthHeading, authLink } from "../../layouts/auth-layout";
import { authRequest } from "./auth";
import {
  AuthEmailField,
  AuthError,
  AuthLoadingSkeleton,
  AuthSuccess,
  AuthUnavailable,
  NewPasswordFields,
  useAuthAction,
} from "./auth-form";
import { authHref, type AuthContinuation } from "./auth-navigation";
import { useAuthProviders } from "./auth-providers";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function ForgotPassword({ search }: { search: AuthContinuation }) {
  const providers = useAuthProviders();
  const t = useTranslations("public");
  const [sent, setSent] = useState(false);
  const { pending, error, submit } = useAuthAction("authResetRequestFailed");
  return (
    <>
      <AuthHeading>{t("authReset")}</AuthHeading>
      {providers === "error" ? (
        <AuthUnavailable />
      ) : !providers ? (
        <AuthLoadingSkeleton />
      ) : !providers.passwordReset ? (
        <Notice>{t("authResetUnavailable")}</Notice>
      ) : sent ? (
        <AuthSuccess>{t("authResetSent")}</AuthSuccess>
      ) : (
        <form
          method="post"
          className="grid gap-4"
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
            void submit(async () => {
              await authRequest("request-password-reset", { email });
              setSent(true);
            });
          }}
        >
          <AuthEmailField />
          <AuthError error={error} />
          <Button type="submit" variant="primary" className="w-full" disabled={pending}>
            {t("authSendReset")}
          </Button>
        </form>
      )}
      <BackToSignIn search={search} />
    </>
  );
}

export function ResetPassword({ token }: { token?: string }) {
  const t = useTranslations("public");
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [complete, setComplete] = useState(false);
  const { pending, error, submit } = useAuthAction("authResetFailed");
  return (
    <>
      <AuthHeading>{t("authReset")}</AuthHeading>
      {complete ? (
        <AuthSuccess>{t("authResetSuccess")}</AuthSuccess>
      ) : !token ? (
        <Notice>{t("authResetFailed")}</Notice>
      ) : (
        <form
          method="post"
          className="grid gap-4"
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const newPassword = form.get("password");
            if (newPassword !== form.get("confirmation")) return;
            void submit(async () => {
              await authRequest("reset-password", { token, newPassword });
              window.history.replaceState(window.history.state, "", "/reset-password");
              setComplete(true);
            });
          }}
        >
          <fieldset disabled={pending || !ready} className="grid gap-4">
            <NewPasswordFields label={t("authNewPassword")} />
            <AuthError error={error} />
            <Button type="submit" variant="primary" className="w-full" disabled={pending || !ready}>
              {t("authReset")}
            </Button>
          </fieldset>
        </form>
      )}
      <BackToSignIn />
    </>
  );
}

function BackToSignIn({ search = {} }: { search?: AuthContinuation }) {
  const t = useTranslations("public");
  return (
    <AuthFooterBand>
      <a href={authHref("/sign-in", search)} className={authLink}>
        {t("authBackToSignIn")}
      </a>
    </AuthFooterBand>
  );
}
