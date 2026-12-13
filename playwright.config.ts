import { defineConfig, devices } from "@playwright/test";

const testPort = Number.parseInt(process.env.ZJ_TEST_PORT ?? "5175", 10);
const baseURL = `http://127.0.0.1:${testPort}`;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      ZJ_BROWSER_TEST: "1",
      ZJ_TEST_PORT: String(testPort),
    },
    timeout: 120_000,
  },
});
