import { useTranslations } from "@kipivo/i18n";
import { Button, Notice } from "@kipivo/ui";
import { Icon, LaptopIcon, SmartPhone01Icon } from "@kipivo/ui/icons";
import { z } from "zod";
import { AuthHeading } from "../../layouts/auth-layout";
import { useBrowserSession } from "./auth";
import { BrowserAuth } from "./browser-auth";

const nonce = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const authorization = z.object({
  code_challenge: nonce.optional().catch(undefined),
  state: nonce.optional().catch(undefined),
});
type NativeClient = "desktop" | "mobile";

function NativeClientIcon({ client }: { client: NativeClient }) {
  return <Icon icon={client === "desktop" ? LaptopIcon : SmartPhone01Icon} size={20} aria-hidden />;
}

function NativeSignInError({ client }: { client: NativeClient }) {
  const t = useTranslations("public");
  const message = client === "desktop" ? "publicStartDesktopSignIn" : "publicStartMobileSignIn";
  return (
    <>
      <AuthHeading icon={<NativeClientIcon client={client} />}>{t("publicSignIn")}</AuthHeading>
      <Notice>{t(message)}</Notice>
    </>
  );
}

export function NativeSignIn({
  client,
  search,
}: {
  client: NativeClient;
  search: z.infer<typeof authorization>;
}) {
  const t = useTranslations("public");
  const session = useBrowserSession();
  if (!search.code_challenge || !search.state) return <NativeSignInError client={client} />;
  if (session !== "signed-in") {
    const params = new URLSearchParams({
      code_challenge: search.code_challenge,
      state: search.state,
    });
    return <BrowserAuth search={{ returnTo: `/${client}-sign-in?${params}` }} />;
  }
  const title = client === "desktop" ? "publicConnectDesktop" : "publicConnectMobile";
  const instructions =
    client === "desktop" ? "publicDesktopInstructions" : "publicMobileInstructions";
  const action = client === "desktop" ? "publicOpenDesktop" : "publicOpenMobile";
  return (
    <>
      <AuthHeading icon={<NativeClientIcon client={client} />}>{t(title)}</AuthHeading>
      <p className="text-sm leading-relaxed text-muted-foreground">{t(instructions)}</p>
      <form method="post" action={`/api/${client}/authorize`}>
        <input type="hidden" name="code_challenge" value={search.code_challenge} />
        <input type="hidden" name="state" value={search.state} />
        <Button className="w-full" type="submit" variant="primary">
          {t(action)}
        </Button>
      </form>
    </>
  );
}
