// Tests that need a real browser: `pnpm e2e`. tests/e2e/README.md says how to run, read and extend them.
import { existsSync } from "node:fs";
import { defineConfig, devices, type PlaywrightTestProject } from "@playwright/test";
import {
  type Browser,
  CHROMIUM_ALONE,
  type OtherBrowser,
  RUN,
  type ServedFolder,
  SMOOTH,
  SPECS_FOR_EVERY_BROWSER,
  SPECS_WITH_SCENES,
} from "./tests/e2e/support/run-settings.ts";

/** The browser of a cloud session, which may not download one. */
const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";

const { browsers, testPages, shippedApp, results } = RUN;

const isCi = process.env["CI"] !== undefined;

// The channel is the whole browser. By itself Playwright takes its small one, which has no back/forward cache.
const CHROMIUM = existsSync(CLOUD_CHROMIUM)
  ? { executablePath: CLOUD_CHROMIUM }
  : { channel: "chromium" };

/**
 * A browser that draws as a phone does: three device pixels for one of CSS, in the whole browser. The scale that Playwright
 * sets for a page is not enough: with it Chromium moves a drawing on the compositor that it would not move on a phone.
 */
const AS_A_PHONE = ["--force-device-scale-factor=3", "--window-size=390,844"];

/** A group of tests in a window of a desktop, where one CSS pixel is one pixel, as `takePicture` promises. */
const group = (name: string, baseURL: string): PlaywrightTestProject => ({
  name,
  testDir: `tests/e2e/${name}`,
  use: { baseURL, deviceScaleFactor: 1 },
});

/** Chromium runs everything, in three groups, and the scenes once more as a phone draws them. */
const IN_CHROMIUM: readonly PlaywrightTestProject[] = [
  group("pages", testPages.address),
  group("matrix", testPages.address),
  group("shipped", shippedApp.address),
  {
    name: SMOOTH,
    testDir: "tests/e2e/pages",
    testMatch: [...SPECS_WITH_SCENES],
    // The window of the browser is the window of the page, and its scale the one of the browser.
    use: {
      baseURL: testPages.address,
      viewport: null,
      launchOptions: { ...CHROMIUM, args: AS_A_PHONE },
    },
  },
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
    // Each group says its own: Playwright sets none for a page that takes the window of its browser.
    deviceScaleFactor: undefined,
    launchOptions: CHROMIUM,
  },
  projects: browsers.flatMap((browser) => PROJECTS[browser]),
  // Playwright starts both, whichever tests it runs.
  webServer: [
    { ...serve("tests/e2e/pages", testPages), url: `${testPages.address}/window/` },
    { ...serve("app", shippedApp), url: shippedApp.address },
  ],
});
