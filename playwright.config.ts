import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    ...devices["Pixel 7"],
    browserName: "chromium",
    baseURL: "http://127.0.0.1:4173",
    locale: "sv-SE",
    timezoneId: "Europe/Stockholm",
  },
  webServer: {
    command: "vite preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
  },
});
