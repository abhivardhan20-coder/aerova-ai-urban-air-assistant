import { defineConfig } from "@playwright/test";

const verifyWorker = process.env.AEROVA_TEST_WORKER === "1";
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
    launchOptions: process.env.AEROVA_BROWSER
      ? { executablePath: process.env.AEROVA_BROWSER }
      : {},
    trace: "retain-on-failure",
  },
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
