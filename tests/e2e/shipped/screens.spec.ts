// The screens of the built app together, as a reader goes through them. The rules of the layers themselves are in
// tests/e2e/pages/layers, with made-up screens.
import type { WindowShape } from "@app/platform/window";
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test.ts";
import { setWindow } from "../support/windows.ts";

const PHONE: WindowShape = { width: 390, height: 844, hinge: undefined, posture: "flat" };
const OPEN_FOLD: WindowShape = {
  width: 841,
  height: 673,
  hinge: { runs: "down", start: 410, size: 20 },
  posture: "flat",
};

const screens = (page: Page) => page.locator("[data-screen]");
const screen = (page: Page, name: string) => page.locator(`[data-screen="${name}"]`);

test("a new reader chooses a language, starts, and finds the shelf and the settings", async ({
  page,
}) => {
  await setWindow(page, PHONE);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome" })).toBeFocused();
  await expect(screen(page, "main.shelf")).toHaveAttribute("inert");

  await page.getByRole("button", { name: "Български" }).click();
  await page.getByRole("button", { name: "Старт" }).click();
  await expect(screens(page)).toHaveCount(1);

  // With a key: a click at once would count as a double tap on Start, which has lain in the same place.
  await page.getByRole("button", { name: "Настройки" }).press("Enter");
  await expect(screen(page, "main.settings").getByText("English")).toBeVisible();
  await page.goBack();
  await expect(screens(page)).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Настройки" })).toBeFocused();
});

test("unfolding keeps the screen, its scrolling and the focus, and asks for no frame", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const counted = { frames: 0 };
    Object.assign(window, { counted });
    const ask = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (draw) => {
      counted.frames += 1;
      return ask(draw);
    };
  });
  // So low, and with so large a text, that the settings have to scroll.
  await setWindow(page, { ...PHONE, height: 200 });
  await page.goto("/#main.settings");
  await page.locator("html").evaluate((html) => {
    html.style.fontSize = "250%";
  });
  const settings = screen(page, "main.settings").locator(".screen-content");
  const english = page.getByRole("button", { name: "English" });
  await english.focus();
  const before = await settings.evaluate((element) => {
    element.scrollTop = 20;
    element.dataset["same"] = "yes";
    return element.scrollTop;
  });
  expect(before).toBeGreaterThan(0);

  await setWindow(page, { ...OPEN_FOLD, height: 200 });
  await expect(page.locator("main")).toHaveAttribute("data-pages", "2");
  await expect(english).toBeFocused();
  await expect(settings).toHaveAttribute("data-same", "yes");
  expect(await settings.evaluate((element) => element.scrollTop)).toBe(before);
  const counted = page.evaluate(
    () => (window as unknown as { counted: { frames: number } }).counted.frames,
  );
  expect(await counted).toBe(0);
});

test.describe("a part that does not load", () => {
  test.use({ serviceWorkers: "block" }); // or the worker has the file that is missing here

  test("says so in its place and can be tried again", async ({ page }) => {
    page.removeAllListeners("console"); // the browser writes there that a file is missing
    const file = /settings-screen-.*\.js/;
    await page.route(file, (route) => route.abort());
    await page.goto("/#main.settings");
    await expect(page.getByRole("alert")).toContainText("This part of the app did not open.");
    await page.unroute(file);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  });
});

test("an address with an unknown screen opens the shelf, and tells the developer why", async ({
  page,
}) => {
  page.removeAllListeners("console");
  const told = page.waitForEvent("console", (message) => message.text().includes("main.nothing"));
  await page.goto("/#main.nothing");
  await expect(screen(page, "main.shelf").locator("h1")).toBeVisible();
  expect((await told).type()).toBe("error");
});
