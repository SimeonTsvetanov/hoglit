// Tests that need a real browser: `pnpm e2e`. tests/e2e/README.md says how to run, read and extend them.
import { existsSync } from "node:fs";
import { defineConfig, devices, type PlaywrightTestProject } from "@playwright/test";
import {
  type Browser,
  CHROMIUM_ALONE,
  type OtherBrowser,
  RUN,
  type ServedFolder,
  SPECS_FOR_EVERY_BROWSER,
} from "./tests/e2e/support/run-settings.ts";

/** The browser of a cloud session, which may not download one. */
const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";

const { browsers, testPages, shippedApp, results } = RUN;

const isCi = process.env["CI"] !== undefined;

/** Chromium runs everything, in three groups. */
const IN_CHROMIUM: readonly PlaywrightTestProject[] = [
  { name: "pages", testDir: "tests/e2e/pages", use: { baseURL: testPages.address } },
  { name: "matrix", testDir: "tests/e2e/matrix", use: { baseURL: testPages.address } },
  { name: "shipped", testDir: "tests/e2e/shipped", use: { baseURL: shippedApp.address } },
];

const inAnotherBrowser = (
  name: OtherBrowser,
  device: "Desktop Firefox" | "Desktop Safari",
): PlaywrightTestProject => ({
  name,
  testMatch: [...SPECS_FOR_EVERY_BROWSER],
  grepInvert: new RegExp(CHROMIUM_ALONE),
  // Without the options of Chromium below. One CSS pixel is one pixel, as `takePicture` promises.
  use: {
    ...devices[device],
    browserName: name, // so that a wrong device cannot start another browser than the one the project is named after
    deviceScaleFactor: 1,
    launchOptions: {},
    baseURL: testPages.address,
  },
});

/**
 * Builds what lies in `source` into the folder of this run and then serves it. It runs in that folder, as `pnpm
 * build` does: from another one Vite writes the files of the app under other names. Vite lets a project be built or
 * served only once at a time, unless told that this is meant: here no other run has the same folder or port.
 */
function serve(source: string, { port, folder }: ServedFolder) {
  const options = `--outDir "${folder}" --bypass-lock`;
  return {
    command: `vite build ${options} --emptyOutDir && vite preview ${options} --port ${String(port)} --strictPort`,
    cwd: source,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  } as const;
}

const PROJECTS: Readonly<Record<Browser, readonly PlaywrightTestProject[]>> = {
  chromium: IN_CHROMIUM,
  firefox: [inAnotherBrowser("firefox", "Desktop Firefox")],
  webkit: [inAnotherBrowser("webkit", "Desktop Safari")],
};

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: results,
  fullyParallel: true,
  // A `test.only` left behind would skip all the others without a word.
  forbidOnly: isCi,
  // No second try: a test that passes only sometimes is wrong, or the app is.
  retries: 0,
  // By itself Playwright uses half of the processors, and a computer of GitHub has two and nothing else to do.
  ...(isCi && { workers: "100%" }),
  reporter: isCi ? [["list"], ["github"], ["./tests/e2e/support/tell-at-once.ts"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    // The channel is the whole browser. By itself Playwright takes its small one, which has no back/forward cache.
    launchOptions: existsSync(CLOUD_CHROMIUM)
      ? { executablePath: CLOUD_CHROMIUM }
      : { channel: "chromium" },
  },
  projects: browsers.flatMap((browser) => PROJECTS[browser]),
  // Playwright starts both, whichever tests it runs.
  webServer: [
    { ...serve("tests/e2e/pages", testPages), url: `${testPages.address}/window/` },
    { ...serve("app", shippedApp), url: shippedApp.address },
  ],
});
