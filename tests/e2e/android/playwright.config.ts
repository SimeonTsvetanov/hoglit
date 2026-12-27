// The settings for the app as it is installed on Android: `pnpm e2e:android`, with one device or emulator connected. They stand
// apart from playwright.config.ts, because nothing is served and no browser is started here.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "../../../test-results/android",
  workers: 1, // there is one device
  fullyParallel: true, // so that `--shard` may divide the one file: each test installs the app anew
  retries: 0,
  timeout: 240_000, // the emulator of GitHub is slow, and the test is a whole visit
  expect: { timeout: 60_000 },
  reporter: "list",
});
