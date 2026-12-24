// A browser with a profile, a folder on the disk, as every reader has one. The other tests run in a private window, whose
// storage never reaches the disk.
import type {
  BrowserContext,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
} from "@playwright/test";
import { test as base } from "./test.ts";

/** What a test receives and hands on to {@link openWithProfile}. */
type BrowserFixtures = Pick<PlaywrightWorkerArgs, "playwright"> &
  Pick<PlaywrightWorkerOptions, "browserName" | "launchOptions"> &
  Pick<PlaywrightTestArgs & PlaywrightTestOptions, "baseURL">;

/**
 * Opens the browser of this test with a profile. Closed and opened again with the same one, it is the same reader the next day.
 *
 * @param profile - The folder of the profile, below `testInfo.outputPath`. Two open browsers cannot share one.
 * @example
 * const profile = testInfo.outputPath("profile");
 * const today = await openWithProfile({ playwright, browserName, launchOptions, baseURL }, profile);
 */
export function openWithProfile(
  { playwright, browserName, launchOptions, baseURL }: BrowserFixtures,
  profile: string,
): Promise<BrowserContext> {
  return playwright[browserName].launchPersistentContext(profile, {
    ...launchOptions,
    ...(baseURL === undefined ? {} : { baseURL }),
  });
}

/**
 * Our `test` for the private folder. WebKit has none in a private window: "The operation failed for an unknown transient
 * reason", in Playwright 1.66 (its issue 18235). So there each test gets a profile of its own.
 */
export const test = base.extend({
  context: async ({ context, playwright, browserName, launchOptions, baseURL }, use, testInfo) => {
    if (browserName !== "webkit") {
      await use(context);
      return;
    }
    const withProfile = await openWithProfile(
      { playwright, browserName, launchOptions, baseURL },
      testInfo.outputPath("window-profile"),
    );
    await use(withProfile);
    await withProfile.close();
  },
});
