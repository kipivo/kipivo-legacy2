import { runFlowMode, type RunFlowMode } from "@kipivo/protocol";
import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

const storageKey = "kipivo.console.prefs";

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

function browserStorage(): StateStorage {
  if (typeof window === "undefined") return noopStorage;
  try {
    return window.localStorage;
  } catch {
    return noopStorage;
  }
}

function readLegacyPrefs(): Partial<Pick<ConsolePrefsState, "runFlowMode" | "diagnosticsEnabled">> {
  if (typeof window === "undefined") return {};
  try {
    const out: Partial<Pick<ConsolePrefsState, "runFlowMode" | "diagnosticsEnabled">> = {};
    const flow = runFlowMode.safeParse(window.localStorage.getItem("kipivo.runFlowMode"));
    if (flow.success) out.runFlowMode = flow.data;
    if (window.localStorage.getItem("kipivo:detailed-diagnostics") === "1")
      out.diagnosticsEnabled = true;
    return out;
  } catch {
    return {};
  }
}

export interface ConsolePrefsState {
  sidebarCompact: boolean;
  contextInspectorOpen: boolean;
  runFlowMode: RunFlowMode;
  diagnosticsEnabled: boolean;
  setSidebarCompact: (compact: boolean) => void;
  toggleSidebarCompact: () => void;
  setContextInspectorOpen: (open: boolean) => void;
  setRunFlowMode: (mode: RunFlowMode) => void;
  setDiagnosticsEnabled: (enabled: boolean) => void;
}

export const useConsolePrefs = create<ConsolePrefsState>()(
  persist(
    (set) => ({
      sidebarCompact: false,
      contextInspectorOpen: true,
      runFlowMode: "run",
      diagnosticsEnabled: false,
      setSidebarCompact: (sidebarCompact) => set({ sidebarCompact }),
      toggleSidebarCompact: () => set((state) => ({ sidebarCompact: !state.sidebarCompact })),
      setContextInspectorOpen: (contextInspectorOpen) => set({ contextInspectorOpen }),
      setRunFlowMode: (mode) => set({ runFlowMode: mode }),
      setDiagnosticsEnabled: (diagnosticsEnabled) => set({ diagnosticsEnabled }),
    }),
    {
      name: storageKey,
      storage: createJSONStorage(browserStorage),
      partialize: (state) => ({
        sidebarCompact: state.sidebarCompact,
        contextInspectorOpen: state.contextInspectorOpen,
        runFlowMode: state.runFlowMode,
        diagnosticsEnabled: state.diagnosticsEnabled,
      }),
      merge(persisted, current) {
        if (persisted && typeof persisted === "object") {
          const data = persisted as Partial<ConsolePrefsState>;
          const flow = runFlowMode.safeParse(data.runFlowMode);
          return {
            ...current,
            sidebarCompact:
              typeof data.sidebarCompact === "boolean"
                ? data.sidebarCompact
                : current.sidebarCompact,
            contextInspectorOpen:
              typeof data.contextInspectorOpen === "boolean"
                ? data.contextInspectorOpen
                : current.contextInspectorOpen,
            runFlowMode: flow.success ? flow.data : current.runFlowMode,
            diagnosticsEnabled:
              typeof data.diagnosticsEnabled === "boolean"
                ? data.diagnosticsEnabled
                : current.diagnosticsEnabled,
          };
        }
        return { ...current, ...readLegacyPrefs() };
      },
      skipHydration: true,
    },
  ),
);

let storageListenerAttached = false;

function hydrateConsolePrefs() {
  if (typeof window === "undefined") return;
  if (!useConsolePrefs.persist.hasHydrated()) {
    void useConsolePrefs.persist.rehydrate();
  }
  if (!storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener("storage", (event) => {
      if (event.key === storageKey || event.key === null) {
        void useConsolePrefs.persist.rehydrate();
      }
    });
  }
}

export function useHydrateConsolePrefs() {
  useEffect(() => {
    hydrateConsolePrefs();
  }, []);
}
