import { defineConfig, devices } from "@playwright/test";

/** Every recipe on its own page of the built Showcase, served by `next start`. */
const PORT = 4313;

export default defineConfig({
  testDir: "./tests",
  testMatch: /recipes(-behavior|-visual)?\.spec\.ts/,
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  outputDir: "./report/results-recipes",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 4 : undefined,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "./report/html-recipes", open: "never" }],
    ["json", { outputFile: "./report/recipes.json" }],
  ],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm --filter @prism-system/showcase exec next start --hostname 127.0.0.1 --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/recipes`,
    timeout: 60_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
