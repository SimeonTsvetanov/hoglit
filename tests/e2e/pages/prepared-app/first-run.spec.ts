// The first run, as a new reader meets it, and the language that is chosen there. When it comes at all is decided in
// app/src/features/onboarding/choose-opening.ts, whose test needs no browser.
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";

const screen = (page: Page, name: string) => page.locator(`[data-screen="${name}"]`);
const firstRun = (page: Page) => screen(page, "main.first-run");
const shelfTitle = (page: Page) => screen(page, "main.shelf").locator("h1");
const button = (page: Page, name: string) => page.getByRole("button", { name });
/** What the storage keeps about the language, or `null`. */
const keptLanguage = (page: Page) =>
  page.evaluate((key) => sessionStorage.getItem(key), `${INTERNAL_ID}:language:app`);

/** Opens the app without a screen in the address, as a reader does. */
async function openApp(page: Page, address = "/prepared-app/"): Promise<void> {
  await page.goto(address);
  await expect(shelfTitle(page)).toBeAttached();
}

for (const reader of [
  {
    locale: "en-GB",
    title: "Welcome",
    privacy: "What the app keeps, and what reaches us",
    start: "Start",
    shelf: "Shelf",
  },
  {
    locale: "bg-BG",
    title: "Добре дошли",
    privacy: "Какво се пази и какво стига до нас",
    start: "Старт",
    shelf: "Рафт",
  },
]) {
  test.describe(`a new reader whose phone speaks ${reader.locale}`, () => {
    test.use({ locale: reader.locale });

    test("goes through the first run with the keyboard only, and never meets it again", async ({
      page,
    }) => {
      await openApp(page);
      await expect(page.getByRole("heading", { name: reader.title })).toBeFocused();
      for (const name of ["English", "Български", reader.privacy, reader.start]) {
        await page.keyboard.press("Tab");
        await expect(page.locator(":focus")).toHaveText(name);
      }
      await page.keyboard.press("Enter");
      await expect(firstRun(page)).toHaveCount(0);
      await expect(shelfTitle(page)).toHaveText(reader.shelf);
      // The keyboard goes on from the shelf and not from the top of the window.
      await expect(shelfTitle(page)).toBeFocused();

      await openApp(page);
      await expect(firstRun(page)).toHaveCount(0);
    });
  });
}

test("a press on a language changes every open screen at once, also after a new start", async ({
  page,
}) => {
  await openApp(page);
  await expect(button(page, "English")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Български").press("Enter");
  await expect(firstRun(page).locator("h1")).toHaveText("Добре дошли");
  await expect(shelfTitle(page)).toHaveText("Рафт");
  await expect(button(page, "Български")).toBeFocused();
  await expect(button(page, "Български")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "English")).toHaveAttribute("aria-pressed", "false");

  await page.reload();
  await expect(firstRun(page).locator("h1")).toHaveText("Добре дошли");
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
});

test("the chosen language has a tick, so that nobody has to tell it by the colour", async ({
  page,
}) => {
  await openApp(page);
  await expect(button(page, "English").locator("svg")).toBeVisible();
  await expect(button(page, "Български").locator("svg")).toHaveCount(0);
});

test("each language is named in its own, so that a screen reader says it right", async ({
  page,
}) => {
  await openApp(page);
  await expect(button(page, "English")).toHaveAttribute("lang", "en");
  await expect(button(page, "Български")).toHaveAttribute("lang", "bg");
});

test("a press on the language that is chosen already keeps it", async ({ page }) => {
  await openApp(page);
  expect(await keptLanguage(page)).toBeNull(); // so far the phone has only suggested it
  await button(page, "English").click();
  await expect.poll(() => keptLanguage(page)).toContain('"en"');
});

test("Start is the only way out: no Close, and Escape does nothing", async ({ page }) => {
  await openApp(page);
  await expect(firstRun(page).locator("h1")).toBeFocused();
  await expect(button(page, "Close")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(firstRun(page)).toBeVisible();
  await expect(page).toHaveURL(/#main\.first-run$/);
});

test("without Settings the first run does not send anybody there", async ({ page }) => {
  await openApp(page, "/prepared-app/?without=feature.settings");
  await expect(firstRun(page)).toContainText("Choose a language.");
  await expect(firstRun(page)).not.toContainText("Settings");
});

test("two quick presses on Start finish the first run once and for all", async ({ page }) => {
  await openApp(page);
  await button(page, "Start").dblclick();
  await expect(firstRun(page)).toHaveCount(0);
  await openApp(page);
  await expect(firstRun(page)).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  // TODO(T-15): the second tap opens Settings, whose button lies on the shelf where Start was. The shell has to keep a
  // double tap on the screen where it began. This test then turns red: write `test` for `test.fail`.
  test.fail(
    "the second of two quick taps on Start presses nothing on the shelf",
    async ({ page }) => {
      await openApp(page);
      const box = await button(page, "Start").boundingBox();
      if (box === null) throw new Error("Start is not on the screen: repair the first run.");
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      await expect(firstRun(page)).toHaveCount(0);
      await expect(screen(page, "main.settings")).toHaveCount(0, { timeout: 500 });
    },
  );
});

test("Back leaves the app and not the question: the first run waits for the next start", async ({
  page,
}) => {
  await openApp(page);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
  await openApp(page);
  await expect(firstRun(page)).toBeVisible();
});

test.describe("a storage", () => {
  test("that cannot be read opens the shelf, not the first run at every start", async ({
    page,
  }) => {
    await openApp(page, "/prepared-app/?storage=unreadable");
    await expect(firstRun(page)).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(1); // the start says once that nothing can be kept
  });

  test("that cannot be written says so under the languages, and lets the reader in at every start", async ({
    page,
  }) => {
    await openApp(page, "/prepared-app/?storage=unwritable");
    await button(page, "Български").click();
    // The language is there for now, and the note is already in it.
    await expect(firstRun(page).getByRole("alert")).toContainText("не може да запази");
    await expect(firstRun(page).getByRole("alert")).toContainText("отворете отново");
    const warned = page.waitForEvent("console", (message) => message.type() === "warning");
    await button(page, "Старт").click();
    await expect(firstRun(page)).toHaveCount(0);
    await expect(shelfTitle(page)).toHaveText("Рафт");
    expect((await warned).text()).toContain("did not keep that the first run is done");

    // Nothing could be kept, so the next start knows nothing of this one.
    await openApp(page, "/prepared-app/?storage=unwritable");
    await expect(firstRun(page).locator("h1")).toHaveText("Welcome");
  });

  test("that never answers holds nobody in the first run", async ({ page }) => {
    await openApp(page, "/prepared-app/?storage=stuck");
    await button(page, "Start").click();
    await expect(firstRun(page)).toHaveCount(0);
  });

  test("that refuses late does not speak of a choice that a newer one has replaced", async ({
    page,
  }) => {
    await openApp(page, "/prepared-app/?storage=late-refusal");
    await button(page, "Български").click();
    await expect(shelfTitle(page)).toHaveText("Рафт");
    await button(page, "English").click();
    await expect.poll(() => keptLanguage(page)).toContain('"en"');
    await expect(shelfTitle(page)).toHaveText("Shelf");
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
});

test("a language that does not load is told under the languages, and a new try takes the note away", async ({
  page,
}) => {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  await openApp(page);
  const files = /assets\/bg-.*\.js/;
  await page.route(files, (route) => route.abort());
  await button(page, "Български").click();
  const note = firstRun(page).getByRole("alert");
  await expect(note).toContainText("Some texts did not load.");
  await expect(note).toContainText("try again");
  await expect(button(page, "English")).toHaveAttribute("aria-pressed", "true");

  await page.unroute(files);
  await button(page, "Български").click();
  await expect(button(page, "Български")).toHaveAttribute("aria-pressed", "true");
  await expect(note).toHaveCount(0);
});

test("a damaged language is told at the start, and choosing one again repairs it", async ({
  page,
}) => {
  await page.goto("/prepared-app/");
  await page.evaluate((key) => {
    sessionStorage.setItem(key, "{");
  }, `${INTERNAL_ID}:language:app`);
  await openApp(page);
  await expect(page.getByRole("alert")).toHaveCount(1);
  await firstRun(page).getByRole("button", { name: "Български" }).click();
  await expect(firstRun(page).locator("h1")).toHaveText("Добре дошли");
  await expect(firstRun(page).getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(shelfTitle(page)).toHaveText("Рафт");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
