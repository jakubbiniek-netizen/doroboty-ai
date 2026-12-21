import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3106",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm run preview -- --port 3106",
      url: "http://127.0.0.1:3106",
      reuseExistingServer: false,
    },
    {
      // Separate build with a fake PostHog token; analytics.spec.ts intercepts every request to /ph.
      command:
        "npx vite build --outDir artifacts/analytics-dist --emptyOutDir && npx vite preview --outDir artifacts/analytics-dist --host 127.0.0.1 --port 3109 --strictPort",
      url: "http://127.0.0.1:3109",
      reuseExistingServer: false,
      env: {
        VITE_PUBLIC_POSTHOG_TOKEN: "phc_test",
        VITE_PUBLIC_POSTHOG_HOST: "http://127.0.0.1:3109/ph",
      },
    },
  ],
});
