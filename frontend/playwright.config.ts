import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./coverage/playwright",
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    channel: "chrome",
    serviceWorkers: "block",
    // No recordings of confirmation links, cookies or credentials.
    trace: "off", screenshot: "off", video: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    { name: "api", url: "http://127.0.0.1:8000/me" },
    { name: "web", url: "http://127.0.0.1:3000/login" },
  ].map(({ name, url }) => ({
    command: `cd .. && exec .venv/bin/python -m frontend.e2e.local ${name}`,
    url,
    timeout: 180_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM" as const, timeout: 15_000 },
  })),
});
