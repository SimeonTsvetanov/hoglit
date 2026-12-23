// The `test` and `expect` of every browser test. Import them from here and not from Playwright.
import { expect, test as base } from "@playwright/test";

/**
 * Playwright's `test`, which also fails when the page itself complains: an error in the console, an error that nobody
 * caught, a file that did not load, or something that the security policy refused.
 *
 * Only a page that a test opens by itself, with `context.newPage()`, is not watched.
 */
export const test = base.extend<{ failOnErrors: undefined }>({
  failOnErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      // Chromium writes a missing file and a broken policy into the console, so this hears them too.
      page.on("console", (message) => {
        if (message.type() === "error") {
          errors.push(`${message.text()} (${message.location().url})`);
        }
      });
      page.on("pageerror", (error) => {
        errors.push(error.stack ?? error.message);
      });
      await use(undefined);
      expect(errors, "The page wrote errors. Open it with pnpm e2e --debug to see where.").toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };
