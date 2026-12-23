import { defineConfig, devices } from "@playwright/test";

/** Checks of the built Showcase, its Studio, and the Reference App, served by `next start`. */
const app = (name: string, port: number) => ({
  command: `pnpm --filter @prism-system/${name} exec next start --hostname 127.0.0.1 --port ${port}`,
  url: `http://127.0.0.1:${port}/`,
  timeout: 60_000,
  reuseExistingServer: false,
  gracefulShutdown: { signal: "SIGTERM" as const, timeout: 5_000 },
});

export default defineConfig({
  testDir: "./tests",
  testMatch: /(apps|studio|studio-failures|studio-probe)\.spec\.ts/,
  outputDir: "./report/results-apps",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "./report/html-apps", open: "never" }],
    ["json", { outputFile: "./report/apps.json" }],
  ],
  use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: [app("showcase", 4311), app("reference-app", 4312)],
});
