import { i18n, useSetLocale } from "@kipivo/i18n";
import { detectClientLocale } from "@voidmix/intl";
import { useEffect } from "react";

export const desktopLocaleStorageKey = "kipivo.locale";

export function useInitializeLocale() {
  const setLocale = useSetLocale();
  useEffect(() => {
    void setLocale(
      detectClientLocale(i18n, {
        storageKey: desktopLocaleStorageKey,
        storage: "localStorage",
      }),
    );
  }, [setLocale]);
}
