import { defineConfig, devices } from "@playwright/test";

const port = 4173;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // "list" logs every test as it starts and ends.
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30_000,
  globalTimeout: 10 * 60_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://localhost:${port}/neon-pounce/`,
    actionTimeout: 5_000,
    navigationTimeout: 10_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], hasTouch: true } },
    { name: "mobile-webkit", use: { ...devices["iPhone 13"] }, grep: /@webkit/ },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] }, grep: /@desktop/ },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/neon-pounce/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
