// Settings in the running app: its sections come and go with their modules. Which ones it lists, and in what order, is
// tested without a browser in app/src/features/settings/list-sections.test.ts.
import type { Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

const settings = (page: Page) => page.locator('[data-screen="main.settings"]');
const title = (page: Page) => page.getByRole("heading", { level: 1 });

/** Opens Settings from the shelf, as a reader who has finished the first run does. */
async function openSettings(page: Page, search = ""): Promise<void> {
  await page.goto(`/prepared-app/${search}#main.shelf`);
  await openFromMenu(page, "Settings");
  await expect(settings(page).locator("h1")).toBeFocused();
}

test("the language is chosen in its own section, in every open screen, and is kept", async ({
  page,
}) => {
  await openSettings(page);
  const section = settings(page).getByRole("region", { name: "Language" });
  await expect(section.getByRole("heading", { level: 2, name: "Language" })).toBeVisible();
  await section.getByRole("button", { name: "Български" }).click();
  await expect(settings(page).locator("h1")).toHaveText("Настройки");
  await expect(page.locator('[data-screen="main.shelf"] h1')).toHaveText("Начало");

  await page.reload();
  await expect(settings(page).locator("h1")).toHaveText("Настройки");
  await expect(page.getByRole("button", { name: "Български" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

const look = (page: Page, name: RegExp) =>
  settings(page).getByRole("region", { name: "Look" }).getByRole("button", { name });

/** Reads which looks were recorded, in the storage of the tab. */
const looksRecorded = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() =>
    Object.entries(sessionStorage)
      .map(([, text]) => String(text))
      .filter((text) => text.includes('"look.changed"'))
      .map((text) => /"look":\s*"(\w+)"/.exec(text)?.[1] ?? text)
      .sort(),
  );

test("each other look is recorded once, and the same one again is not", async ({ page }) => {
  await openSettings(page);
  await look(page, /^Dusk/).press("Enter");
  await expect(look(page, /^Dusk/)).toHaveAttribute("aria-pressed", "true");
  await look(page, /^Dusk/).press("Enter");
  await look(page, /^Glass/).press("Enter");
  await expect.poll(() => looksRecorded(page)).toEqual(["dusk", "glass"]);
});

test("a look that cannot be kept stays chosen all the same, and the reader hears what to do", async ({
  page,
}) => {
  await openSettings(page, "?storage=unwritable");
  await look(page, /^Dusk/).press("Enter");
  await expect(look(page, /^Dusk/)).toHaveAttribute("aria-pressed", "true");
  await expect(settings(page).getByRole("alert")).toBeVisible();
});

test("a section that does not load says so in its place, and can be tried again", async ({
  page,
}) => {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  const file = /assets\/language-section-.*\.js/;
  await page.route(file, (route) => route.abort());
  await openSettings(page);
  await expect(settings(page).getByRole("alert")).toContainText("did not open");
  await expect(settings(page).getByRole("button", { name: "Close" })).toBeVisible();
  await page.unroute(file);
  await settings(page).getByRole("button", { name: "Try again" }).click();
  await expect(settings(page).getByRole("region", { name: "Language" })).toBeVisible();
  await expect(settings(page).getByRole("alert")).toHaveCount(0);
});

test("the menu has a row for each screen of the build, in its order, and none for a missing one", async ({
  page,
}) => {
  await setWindow(page, PHONE); // with two pages the hedgehog stands on the left one and has no row
  await page.goto("/prepared-app/#main.shelf");
  const menu = page.locator('[data-screen="sheet.menu"]');
  // The rows of the hedgehog and of the numbers are left out here: their modules may go, and have specs of their own.
  const rows = menu.getByRole("button", { name: /^(Home|Settings|Help|About Hoglit)$/ });
  await page.getByRole("button", { name: "Menu" }).press("Enter");
  // The shelf lies below the menu and has no row: the X, Back and a pull down lead there.
  await expect(rows).toHaveText(["Settings", "Help", "About Hoglit"]);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(title(page)).toHaveText("Home");
  await openFromMenu(page, "Help");
  await expect(title(page).last()).toHaveText("Help");
  await page.goBack();
  await expect(title(page)).toHaveText("Home");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();

  await page.goto("/prepared-app/?without=feature.settings#main.shelf");
  await page.getByRole("button", { name: "Menu" }).press("Enter");
  await expect(rows).toHaveText(["Help", "About Hoglit"]);
});

// On the test page `app`, the only one that can use the release switch: here a module can only be missing from the
// build.
test("with onboarding switched off the app opens on the shelf, and Settings has no gap", async ({
  page,
}) => {
  await page.goto("/app/?off=feature.onboarding");
  await expect(page.locator('[data-screen="main.shelf"] h1')).toHaveText("Home");
  await openFromMenu(page, "Settings");
  // First the section, which loads after the screen: a count that looks earlier would miss one too many.
  await expect(settings(page).getByRole("region", { name: "Privacy" })).toBeVisible();
  await expect(settings(page).locator("[data-part]")).toHaveCount(10); // the screen itself, Profile, Look, Goal, Reading, Dictionaries, Installing, Backup, Space and Privacy
});

test("the app takes the whole screen at a touch, and gives it back", async ({ page }) => {
  await openSettings(page);
  const choice = settings(page).getByRole("group", { name: "Full screen" });
  const hasScreen = () => page.evaluate(() => document.fullscreenElement !== null);
  await choice.getByRole("button", { name: "Yes" }).click();
  await expect.poll(hasScreen).toBe(true);
  await expect(choice.getByRole("button", { name: "Yes" })).toHaveAttribute("aria-pressed", "true");
  await choice.getByRole("button", { name: "No" }).click();
  await expect.poll(hasScreen).toBe(false);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("Back takes the whole screen away, and the next touch brings it back", async ({ page }) => {
    await openSettings(page);
    const choice = settings(page).getByRole("group", { name: "Full screen" });
    await choice.getByRole("button", { name: "Yes" }).tap();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);

    // Only now has the page heard of it: the event comes a moment after the element is there, and would stand in the log.
    await expect(choice.getByRole("button", { name: "Yes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // The page keeps the times itself: whatever a test asks a page counts there as a touch.
    await page.evaluate(() => {
      const [root, begun] = [document.documentElement, performance.now()];
      const write = (name: string) => () => {
        root.dataset["log"] =
          `${root.dataset["log"] ?? ""}${name}:${String(performance.now() - begun)} `;
      };
      document.addEventListener("fullscreenchange", () => {
        write(document.fullscreenElement ? "on" : "off")();
      });
      document.addEventListener("pointerup", write("touch"));
      return document.exitFullscreen(); // what Chrome on Android does with the first Back
    });
    // Soon after the last touch: for the browser that one still counts, and may not be taken for a new one.
    await page.waitForTimeout(1500);
    await page.touchscreen.tap(195, 300);
    await page.waitForTimeout(1000);
    const log = (await page.locator("html").getAttribute("data-log")) ?? "";
    const steps = log
      .trim()
      .split(" ")
      .map((step) => step.split(":"));
    expect(steps.map(([name]) => name)).toEqual(["off", "touch", "on"]);
    await expect(choice.getByRole("button", { name: "Yes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
