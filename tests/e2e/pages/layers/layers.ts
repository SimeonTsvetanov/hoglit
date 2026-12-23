// What the specs of this folder do with the test page, and what they look at.
import type { WindowShape } from "@app/platform/window";
import type { Locator, Page } from "@playwright/test";
import { expect } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

/** The home screen of the test page. */
const HOME = "main.shelf";

/** One screen, by its name: `main.a`. */
export const screenOf = (page: Page, name: string): Locator =>
  page.locator(`[data-screen="${name}"]`);

/** The screens that nothing covers. */
export const seenScreens = (page: Page): Locator => page.locator("[data-screen]:not([inert])");

/** The heading of a screen. While the screen loads, it is hidden for a second and then says that it opens. */
export const headingOf = (page: Page, name: string): Locator => screenOf(page, name).locator("h1");

/** Reads from where to where an element reaches, in CSS pixels from the left. */
export async function reachOf(element: Locator): Promise<readonly [number, number]> {
  return element.evaluate((one) => {
    const { left, right } = one.getBoundingClientRect();
    return [left, right] as const;
  });
}

/** Opens the test page in this window. `at` is what stands after its path, such as `#main.a`. */
export async function openPage(
  page: Page,
  { at = "", shape = PHONE }: { readonly at?: string; readonly shape?: WindowShape } = {},
): Promise<void> {
  await setWindow(page, shape);
  await page.goto(`/layers/${at}`);
  await expect(page.locator("[data-screen] h1").last()).toBeVisible();
}

/** Holds these files back on their way until the returned function is called. */
export async function holdBack(page: Page, files: string): Promise<() => void> {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  await page.route(files, async (route) => {
    await promise;
    await route.continue();
  });
  return () => {
    resolve(undefined);
  };
}

/** Presses a button on the top screen, or on the one given, with the keyboard: so the button has the focus. */
export async function press(page: Page, button: string, on?: string): Promise<void> {
  const screen = on === undefined ? seenScreens(page).last() : screenOf(page, on);
  await screen.getByRole("button", { name: button, exact: true }).focus();
  await page.keyboard.press("Enter");
}

/** Writes another address over the one that is there, as a hand or a link does. */
export async function writeAddress(page: Page, hash: string): Promise<void> {
  await page.evaluate((next) => {
    location.hash = next;
  }, hash);
}

/** Waits until the browser's history has caught up with the screens: `history.go` acts a moment after the press. */
export async function settle(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate((home) => {
        const drawn = [...document.querySelectorAll("[data-screen]")].map((screen) =>
          screen.getAttribute("data-screen"),
        );
        // At the bottom it is not in the address. Opened over another screen, it is.
        const open = drawn[0] === home ? drawn.slice(1) : drawn;
        return location.hash === (open.length === 0 ? "" : `#${open.join("/")}`);
      }, HOME),
    )
    .toBe(true);
}

/** Expects the reader to see these screens and no other, from bottom to top, and the address to be this. */
export async function expectSeen(
  page: Page,
  names: readonly string[],
  address: string,
): Promise<void> {
  await expect
    .poll(() =>
      seenScreens(page).evaluateAll((all) => all.map((one) => one.getAttribute("data-screen"))),
    )
    .toEqual(names);
  await expect.poll(() => new URL(page.url()).hash).toBe(address);
}
