import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { useEffect, useLayoutEffect, useRef } from "react";

interface NativeNavigation {
  addListener(event: "backButton", listener: () => void): Promise<PluginListenerHandle>;
  background(): Promise<void>;
}
const navigation = registerPlugin<NativeNavigation>("PatateNavigation");

/** One native listener for the study shell. Closures follow committed React
 * state; StrictMode cleanup cannot leave a stale active callback. Back keys
 * from the IME are handled by Android before reaching the activity. */
export function useSystemBack(onBack: () => void) {
  const handler = useRef(onBack);
  useLayoutEffect(() => { handler.current = onBack; }, [onBack]);
  useEffect(() => {
    if (!Capacitor.isPluginAvailable("PatateNavigation")) return;
    let active = true;
    const subscription = navigation.addListener("backButton", () => {
      if (active) handler.current();
    });
    // The local native registration is optional only for non-Android/test
    // environments; no error can accidentally advance study state.
    void subscription.catch(() => {});
    return () => {
      active = false;
      void subscription.then(listener => listener.remove()).catch(() => {});
    };
  }, []);
}
export function backgroundTask() {
  if (Capacitor.isPluginAvailable("PatateNavigation")) void navigation.background().catch(() => {});
}
export type ReadingNavigation = { back: () => void };
