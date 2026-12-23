import { defineConfig, devices } from "@playwright/test";

/**
 * Component checks against packed artifacts, one page per system.
 *
 * `chromium` is the pull request gate. `firefox`, `webkit`, and `iphone` run in
 * the heavier scheduled job. `phone` and `iphone` emulate a viewport, touch,
 * and a coarse pointer on a desktop engine; they are not device checks.
 */
const PORT = 4310;

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["apps.spec.ts", "studio*.spec.ts", "recipes*.spec.ts"],
  outputDir: "./report/results",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 4 : undefined,
  // A flaky test is a failing test: no retries hide it.
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "./report/html", open: "never" }],
    ["json", { outputFile: "./report/components.json" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.005, animations: "disabled" } },
  projects: [
    {
      name: "chromium",
      testMatch: /(behavior|accessibility|adaptation|product)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "phone",
      testMatch: /touch\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "visual",
      testMatch: /visual\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      testMatch: /(behavior|adaptation|product)\.spec\.ts/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testMatch: /(behavior|adaptation|product)\.spec\.ts/,
      use: { ...devices["Desktop Safari"] },
    },
    {
      name: "iphone",
      testMatch: /touch\.spec\.ts/,
      use: { ...devices["iPhone 15"] },
    },
  ],
  webServer: {
    command: `node scripts/build-harness.mjs --serve ${PORT}`,
    url: `http://127.0.0.1:${PORT}/ready.txt`,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
