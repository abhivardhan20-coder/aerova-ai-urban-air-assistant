import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 12_000 },
  workers: 2,
  use: {
    baseURL: process.env.AEROVA_TEST_URL || "http://127.0.0.1:3106",
    headless: true,
    launchOptions: process.env.AEROVA_BROWSER
      ? { executablePath: process.env.AEROVA_BROWSER }
      : {},
    trace: "retain-on-failure",
  },
  webServer: process.env.AEROVA_TEST_URL
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3106",
        url: "http://127.0.0.1:3106",
        reuseExistingServer: !process.env.CI,
        timeout: 90_000,
      },
});
