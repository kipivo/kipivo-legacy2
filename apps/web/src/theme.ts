import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { parseThemeCookie } from "tsr-themes/server";

export const themeStorageKey = "kipivo_theme";

const cacheableLocalizedPath = /^\/(en|zh)(?:\/(?:docs|privacy|terms))?\/?$/;

export const requestTheme = createServerFn().handler(() => {
  if (cacheableLocalizedPath.test(new URL(getRequest().url).pathname)) return undefined;
  return parseThemeCookie(getRequest().headers.get("cookie"), { storageKey: themeStorageKey });
});
