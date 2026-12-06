import { useI18n } from "@kipivo/i18n";
import { isLocale } from "@kipivo/i18n/runtime";
import { LanguageFooter } from "@kipivo/ui";
import { useSyncExternalStore } from "react";

const options = [
  { value: "en", label: "English", lang: "en" },
  { value: "zh", label: "简体中文", lang: "zh" },
];
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function WebLanguageFooter() {
  const { locale, setLocale, t } = useI18n("public");
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  return (
    <LanguageFooter
      label={t("language")}
      value={locale}
      options={options}
      disabled={!ready}
      onChange={(value) => {
        if (isLocale(value)) setLocale(value);
      }}
    />
  );
}
