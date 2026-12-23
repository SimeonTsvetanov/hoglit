// Tests that need a real browser: `pnpm e2e`. They lie in tests/e2e as *.spec.ts; `pnpm verify` runs without them.
// A project is a set of specs with the address they open; `webServer` starts that address. More: docs/STACK.md.
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/** The browser of a cloud session, which may not download one. Elsewhere Playwright takes the one it has installed. */
const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";

/** Where the test pages of tests/e2e/pages are served. */
const TEST_PAGES = "http://localhost:4180";

const isCi = process.env["CI"] !== undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  forbidOnly: isCi,
  // A test that passes only when it is tried again is named in the report, and the run is red all the same. No `trace`: CI
  // keeps no files of a run, so nobody could open one.
  retries: isCi ? 2 : 0,
  failOnFlakyTests: isCi,
  use: {
    ...devices["Desktop Chrome"],
    launchOptions: existsSync(CLOUD_CHROMIUM) ? { executablePath: CLOUD_CHROMIUM } : {},
  },
  projects: [
    {
      name: "pages",
      testDir: "tests/e2e/pages",
      use: { baseURL: TEST_PAGES },
    },
  ],
  webServer: [
    {
      // Built and not served from source, so that the tests see the code as Vite ships it.
      command:
        "vite build tests/e2e/pages && vite preview tests/e2e/pages --port 4180 --strictPort",
      url: `${TEST_PAGES}/storage/`,
      // Asked to end, Vite removes its lock file. Killed, it leaves one that can refuse the next run.
      gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
    },
  ],
});
