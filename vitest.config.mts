import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/domain/**/*.ts",
        "src/environment/**/*.ts",
        "src/assistant/**/*.ts",
        "src/dashboard/forecast-model.ts",
        "src/features/impact/impact-report.ts",
        "src/server/**/*.ts",
        "scripts/worker.ts",
      ],
      exclude: [
        "src/environment/browser.ts",
        "src/environment/useAirQuality.ts",
        "src/environment/useCitySearch.ts",
        "src/assistant/client.ts",
      ],
      reporter: ["text", "json-summary"],
      thresholds: { statements: 90, branches: 80, functions: 90, lines: 93 },
    },
  },
});
