import { defineConfig, devices } from "@playwright/test";

const port = 4329;

// Runs against the production build: `npm run build` first (the `test:e2e` script does it).
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx astro preview --ignore-lock --port ${port}`,
    cwd: import.meta.dirname,
    url: `http://localhost:${port}/getting-started/`,
    reuseExistingServer: !process.env.CI
  }
});
