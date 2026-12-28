// The `test` and `expect` of every browser test. Import them from here and not from Playwright.
import { expect, type Page, test as base } from "@playwright/test";
import { findException, isHarmless } from "./exceptions.ts";
import { watchAnimations } from "./refused-animations.ts";
import { SMOOTH } from "./run-settings.ts";

/** The window in which the hedgehog brings a book that takes a moment. How long that is depends on the computer. */
export const BRINGING = '[data-screen="alert.bringing"] .bringing-card';

/** Puts that window away as soon as it is in the way of a test, as a reader does who wants to go on. */
const putBringingAway = (page: Page): Promise<void> =>
  page.addLocatorHandler(page.locator(BRINGING), async (card) => {
    // Without waiting until it stands still, which takes long on a busy machine. It can also leave by itself in the same moment.
    await card
      .getByRole("button")
      .dispatchEvent("click", {}, { timeout: 1000 })
      .catch(() => undefined);
  });

/**
 * What may move on the main thread, because it lies inside the drawing of its wall, shaded with it and between its layers: a
 * thing that is hung trembles there for a moment, and the layers of a porthole follow their wall when it turns to the reader
 * (docs/DECISIONS.md, 2026-12-28).
 */
const MOVES_IN_ITS_DRAWING = ["room-put", "porthole-"];

/**
 * Playwright's `test`, which also fails when the page itself complains: an error in the console, an error that nobody
 * caught, a file that did not load, or something that the security policy refused. An error on the list
 * `HARMLESS_COMPLAINTS` of ./exceptions.ts does not count. A page that a test opens by itself, with `context.newPage()`, is
 * not watched.
 *
 * The window with a book on its way ({@link BRINGING}) closes when it is in the way. A test about it calls
 * `page.removeLocatorHandler(page.locator(BRINGING))` first.
 *
 * A test on the list of ./exceptions.ts has to fail in the browsers named there, or is left out where it hangs.
 *
 * In the project `smooth` a test also fails when the page showed an animation that Chromium would not run on the compositor.
 */
export const test = base.extend<{ exceptions: undefined; failOnErrors: undefined }>({
  exceptions: [
    async ({ browserName }, use, testInfo) => {
      const exception = findException(testInfo.titlePath, browserName);
      // eslint-disable-next-line no-restricted-properties -- the one place where it is allowed: the list gives the reason
      testInfo.skip(exception?.hangs === true, exception?.reason);
      testInfo.fail(exception !== undefined, exception?.reason);
      await use(undefined);
    },
    { auto: true },
  ],
  failOnErrors: [
    async ({ page, browserName }, use, testInfo) => {
      const refused =
        testInfo.project.name === SMOOTH
          ? await watchAnimations(page, MOVES_IN_ITS_DRAWING)
          : undefined;
      await putBringingAway(page);
      const errors: string[] = [];
      // A broken policy is written into the console too, and in Chromium and WebKit also a missing file. Firefox says
      // nothing about that one, so the answers of the server are heard as well.
      page.on("console", (message) => {
        const { url } = message.location();
        if (message.type() === "error" && !isHarmless(message.text(), url, browserName)) {
          errors.push(`${message.text()} (${url})`);
        }
      });
      page.on("response", (response) => {
        if (response.status() >= 400) {
          errors.push(`The server answered ${String(response.status())} (${response.url()})`);
        }
      });
      page.on("pageerror", ({ message, stack }) => {
        if (isHarmless(message, page.url(), browserName)) return;
        errors.push(`${message}\n${stack ?? ""}`); // both, because in WebKit an error of the browser itself has an empty stack
      });
      await use(undefined);
      expect(errors, "The page wrote errors. Open it with pnpm e2e --debug to see where.").toEqual(
        [],
      );
      // Asked last: the answer takes a moment, in which a page that the test has left goes on, and may complain about what
      // nobody waited for.
      expect(
        (await refused?.()) ?? [],
        "These animations would stutter on a phone. tests/e2e/README.md says what to do.",
      ).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
