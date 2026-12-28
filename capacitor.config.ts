import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "se.institutpatate.app",
  appName: "Institut de la Patate",
  webDir: "dist",
  server: {
    // The local WebView origin provides secure-context APIs such as Web Crypto.
    // No remote URL, navigation allowlist, cleartext or live-reload settings.
    androidScheme: "https",
  },
};
export default config;
