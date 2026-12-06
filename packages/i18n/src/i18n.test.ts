import { expect, test } from "bun:test";
import { botLimitCode, errorCode } from "@kipivo/protocol";
import { assertCatalogsMatch } from "@voidmix/intl/audit";
import { actionErrorMessage, botLimitMessage, errorMessage } from "./errors";
import { i18n } from "./i18n";
import { appMessages as enApp } from "./messages/en/app";
import { appMessages as zhApp } from "./messages/zh/app";
import { localeForLanguageTag } from "./runtime";
import { getAppTranslator } from "./sync";

test("English and Chinese catalogs pass ICU AST parity audit and have no empty strings", async () => {
  const report = await assertCatalogsMatch(i18n);
  expect(report.ok).toBe(true);
  expect(Object.keys(enApp).sort()).toEqual(Object.keys(zhApp).sort());
  for (const key of Object.keys(enApp) as (keyof typeof enApp)[]) {
    expect(enApp[key].trim()).not.toBe("");
    expect(zhApp[key].trim()).not.toBe("");
  }
});

test("each protocol error has a readable English and Chinese message", () => {
  for (const code of errorCode.options) {
    const source = errorMessage(code, "en");
    const translated = errorMessage(code, "zh");
    expect(source).not.toContain(code);
    expect(translated).not.toBe(source);
    expect(actionErrorMessage({ code: "RPC_ERROR", data: { code } }, "zh")).toBe(translated);
  }
  expect(actionErrorMessage(new Error("Internal exception"), "en")).not.toContain(
    "Internal exception",
  );
});

test("uses the platform language and interpolates the Bot name cleanly", () => {
  expect(localeForLanguageTag("zh-CN")).toBe("zh");
  expect(localeForLanguageTag("ZH-Hans")).toBe("zh");
  expect(localeForLanguageTag("en-US")).toBe("en");
  expect(localeForLanguageTag("fr")).toBe("en");
  expect(localeForLanguageTag()).toBe("en");

  const tEn = getAppTranslator("en");
  const tZh = getAppTranslator("zh");
  const name = "助手 {A}";
  expect(tEn("approvalNotificationBody")).toBe("A Bot is waiting for your approval.");
  expect(tZh("approvalNotificationBody")).toBe("有一个 Bot 正在等待你的审批。");
  expect(tEn("botMessageTo", { name })).toBe(`Message ${name}`);
  expect(tEn("botMessageToPlaceholder", { name })).toBe(`Message ${name}…`);
  expect(tZh("botMessageTo", { name })).toBe(`给 ${name} 发消息`);
  expect(tZh("botMessageToPlaceholder", { name })).toBe(`给 ${name} 发消息…`);
  expect(tEn("webhookGenericSigning")).toContain("sha256=<hex>");
  expect(tZh("webhookGenericSigning")).toContain("sha256=<hex>");
});

test("Bot spending and loop stops are readable in both languages", () => {
  for (const code of botLimitCode.options) {
    expect(botLimitMessage(code, "en")).not.toContain(code);
    expect(botLimitMessage(code, "zh")).not.toBe(botLimitMessage(code, "en"));
  }
});
