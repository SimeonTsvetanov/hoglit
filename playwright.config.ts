// Tests that need a real browser: `pnpm e2e`. tests/e2e/README.md says how to run, read and extend them.
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/** The browser of a cloud session, which may not download one. */
const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";

/** Where the test pages of tests/e2e/pages are served. */
const TEST_PAGES = "http://localhost:4190";
/** Where the app is served as it ships, from app/dist. */
const SHIPPED_APP = "http://localhost:4191";

const isCi = process.env["CI"] !== undefined;
const gracefulShutdown = { signal: "SIGTERM", timeout: 5_000 } as const;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // A `test.only` left behind would skip all the others without a word.
  forbidOnly: isCi,
  // No second try: a test that passes only sometimes is wrong, or the app is.
  retries: 0,
  reporter: isCi ? [["list"], ["github"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // The channel is the whole browser. By itself Playwright takes its small one, which has no back/forward cache.
    launchOptions: existsSync(CLOUD_CHROMIUM)
      ? { executablePath: CLOUD_CHROMIUM }
      : { channel: "chromium" },
  },
  projects: [
    { name: "pages", testDir: "tests/e2e/pages", use: { baseURL: TEST_PAGES } },
    { name: "matrix", testDir: "tests/e2e/matrix", use: { baseURL: TEST_PAGES } },
    { name: "shipped", testDir: "tests/e2e/shipped", use: { baseURL: SHIPPED_APP } },
  ],
  // Playwright starts both, whichever tests it runs.
  webServer: [
    {
      command:
        "vite build tests/e2e/pages && vite preview tests/e2e/pages --port 4190 --strictPort",
      url: `${TEST_PAGES}/window/`,
      gracefulShutdown,
    },
    {
      command:
        "pnpm -F @app/app build && pnpm -F @app/app exec vite preview --port 4191 --strictPort",
      url: SHIPPED_APP,
      gracefulShutdown,
    },
  ],
});
