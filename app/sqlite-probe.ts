import { Capacitor, registerPlugin } from "@capacitor/core";

interface SQLiteProbePlugin {
  probe(): Promise<{ version: string }>;
}
const plugin = registerPlugin<SQLiteProbePlugin>("PatateSQLiteProbe");

export async function probeNativeSQLite(): Promise<string | null> {
  if (Capacitor.getPlatform() !== "android") return null;
  const result = await plugin.probe();
  if (typeof result.version !== "string" || !/^\d+\.\d+\.\d+/.test(result.version)) {
    throw new Error("Missing native SQLite version");
  }
  return result.version;
}
