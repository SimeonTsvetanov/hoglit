// What the specs of this folder do with the test page, and what they look at.
import type { WindowShape } from "@app/platform/window";
import type { Locator, Page } from "@playwright/test";
import type { Look } from "../../../../app/src/shell/look/index.ts";
import { expect } from "../../support/test.ts";
import { PHONE, setWindow, takePicture } from "../../support/windows.ts";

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

/** Shows the test page in this look, whatever the hour. The app asks for the hour again only once a minute. */
export async function putOnLook(page: Page, look: Look): Promise<void> {
  await page.evaluate((name) => {
    document.documentElement.dataset["look"] = name;
  }, look);
}

/** Reads from a picture of the window how bright these places are: 0 is black, 765 is white. */
export async function brightnessOf(
  page: Page,
  places: readonly { readonly x: number; readonly y: number }[],
): Promise<readonly number[]> {
  const picture = (await takePicture(page)).toString("base64");
  return page.evaluate(
    async ([png, asked]) => {
      const bytes = Uint8Array.from(atob(png), (letter) => letter.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes]));
      const paper = new OffscreenCanvas(image.width, image.height).getContext("2d");
      if (paper === null) throw new Error("This browser gives no canvas to read a picture with.");
      paper.drawImage(image, 0, 0);
      return asked.map(({ x, y }) => {
        const [red = 0, green = 0, blue = 0] = paper.getImageData(x, y, 1, 1).data;
        return red + green + blue;
      });
    },
    [picture, places] as const,
  );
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

/** Opens the test page with the book "a1" on its shelf open, and a sheet beside it. No address can do that. */
export async function openBookAndSheet(
  page: Page,
  at: Parameters<typeof openPage>[1] = {},
): Promise<void> {
  await openPage(page, at);
  await press(page, "read a1");
  await press(page, "open sheet.menu");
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
