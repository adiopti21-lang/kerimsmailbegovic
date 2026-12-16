import { defineConfig } from "@playwright/test";

/* Every spec starts its own `next start` on its own port (see tests/e2e/_helpers.ts),
   so spec files can run in parallel workers without sharing a server. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  timeout: 60_000,
  fullyParallel: false,
  workers: 4,
  reporter: [["list"], ["json", { outputFile: "report/results.json" }]],
  use: {
    browserName: "chromium",
    headless: true,
    viewport: { width: 1280, height: 800 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
