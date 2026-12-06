import { expect, test } from "bun:test";
import { act } from "react";
import { create, type ReactTestRenderer } from "react-test-renderer";
import { useLocale, useSetLocale, useTranslations } from "./i18n";
import type { Locale } from "./runtime";
import { LocaleProvider } from "./sync";

test("locale updates only the owning tree", async () => {
  const changes: Locale[] = [];
  let setFirst: ((locale: Locale) => Promise<void>) | undefined;
  function Setter() {
    setFirst = useSetLocale();
    return null;
  }
  function Reader() {
    const { locale } = useLocale();
    return <span>{locale}</span>;
  }
  let tree: ReactTestRenderer | undefined;
  const read = () => tree!.root.findAllByType("span").map((node) => node.children.join(""));
  const actEnv = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  actEnv.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    await act(async () => {
      tree = create(
        <>
          <LocaleProvider onLocaleChange={(locale) => changes.push(locale)}>
            <Setter />
            <Reader />
          </LocaleProvider>
          <LocaleProvider>
            <Reader />
          </LocaleProvider>
        </>,
      );
    });
    expect(read()).toEqual(["en", "en"]);
    expect(changes).toEqual([]);
    await act(async () => {
      await setFirst!("zh");
    });
    expect(read()).toEqual(["zh", "en"]);
    expect(changes).toEqual(["zh"]);
    await act(async () => {
      await setFirst!("zh");
    });
    expect(changes).toEqual(["zh"]);
  } finally {
    await act(async () => {
      tree?.unmount();
    });
    delete actEnv.IS_REACT_ACT_ENVIRONMENT;
  }
});

test("useTranslations binds the active locale for static and parameterized messages", async () => {
  let setLocale: ((locale: Locale) => Promise<void>) | undefined;
  function View() {
    const { setLocale: set } = useLocale();
    const t = useTranslations("app");
    setLocale = set;
    return (
      <>
        <span>{t("botSend")}</span>
        <span>{t("botMessageTo", { name: "Kipivo" })}</span>
      </>
    );
  }
  let tree: ReactTestRenderer | undefined;
  const read = () => tree!.root.findAllByType("span").map((node) => node.children.join(""));
  const actEnv = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  actEnv.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    await act(async () => {
      tree = create(
        <LocaleProvider>
          <View />
        </LocaleProvider>,
      );
    });
    expect(read()).toEqual(["Send", "Message Kipivo"]);
    await act(async () => {
      await setLocale!("zh");
    });
    expect(read()).toEqual(["发送", "给 Kipivo 发消息"]);
  } finally {
    await act(async () => {
      tree?.unmount();
    });
    delete actEnv.IS_REACT_ACT_ENVIRONMENT;
  }
});
