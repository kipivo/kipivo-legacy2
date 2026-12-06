import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { resolveRequestTheme } from "@voidmix/themes/server";

export const themeStorageKey = "kipivo_theme";

const cacheableLocalizedPath = /^\/(en|zh)(?:\/(?:docs|privacy|terms))?\/?$/;

export const requestTheme = createServerFn().handler(() => {
  if (cacheableLocalizedPath.test(new URL(getRequest().url).pathname)) return undefined;
  return resolveRequestTheme(getRequest(), { storageKey: themeStorageKey }).theme;
});
