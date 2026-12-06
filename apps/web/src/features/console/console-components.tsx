import { lazy, type ComponentType } from "react";
import { preloadAppMessages } from "../../locale";

function preloadForSsr<Props extends object>(
  load: () => Promise<{ default: ComponentType<Props> }>,
) {
  let serverComponent: ComponentType<Props> | undefined;
  const Lazy = lazy(load);
  return {
    async preload() {
      serverComponent ??= (await load()).default;
    },
    Component(props: Props) {
      // SSR preloads the view before streaming. The browser retains React.lazy's hydration behavior.
      const View = (import.meta.env.SSR && serverComponent) || Lazy;
      return <View {...props} />;
    },
  };
}

export const { Component: SignedInConsole, preload: preloadConsole } = preloadForSsr(async () => {
  const [module] = await Promise.all([import("./signed-in-console"), preloadAppMessages()]);
  return module;
});
export const { Component: WorkspaceIndex, preload: preloadWorkspaceIndex } = preloadForSsr(
  async () => {
    const [blocks] = await Promise.all([import("@kipivo/blocks"), preloadAppMessages()]);
    return { default: blocks.WorkspaceIndex };
  },
);
