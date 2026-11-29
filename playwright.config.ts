import { defineConfig } from "@playwright/test";

const verifyWorker = process.env.AEROVA_TEST_WORKER === "1";
const crossBrowser = process.env.AEROVA_CROSS_BROWSER === "1";
const localURL = verifyWorker
  ? "http://127.0.0.1:3107"
  : "http://127.0.0.1:3106";
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 12_000 },
  workers: 2,
  use: {
    baseURL: process.env.AEROVA_TEST_URL || localURL,
    headless: true,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: process.env.AEROVA_BROWSER
          ? { executablePath: process.env.AEROVA_BROWSER }
          : {},
      },
    },
    ...(crossBrowser
      ? ([
          { name: "firefox", use: { browserName: "firefox" } },
          { name: "webkit", use: { browserName: "webkit" } },
        ] as const)
      : []),
  ],
  webServer: process.env.AEROVA_TEST_URL
    ? undefined
    : {
        command: verifyWorker
          ? "node scripts/serve-worker.mjs"
          : "npm run start -- --hostname 127.0.0.1 --port 3106",
        url: localURL,
        reuseExistingServer: !process.env.CI,
        timeout: 90_000,
      },
});
