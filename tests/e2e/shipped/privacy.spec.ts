// The privacy page beside the app: a reader finds it, can read it without a script and without a connection, and comes
// back. What it says is tested without a browser in scripts/public/privacy-page.test.ts.
import { APP_LANGUAGES, type AppLanguage, privacyPath, textPagePath } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import { setTextSize, SMALLEST_WINDOW } from "../matrix/open-screen.ts";
import { runChecks } from "../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks, SCREEN_CHECKS } from "../matrix/screen-checks.ts";
import { readLookValue } from "../support/look-values.ts";
import { RUN } from "../support/run-settings.ts";
import { expect, test } from "../support/test.ts";
import { OPEN_FOLD, setWindow, TEST_WINDOWS } from "../support/windows.ts";
import { type Look, LOOKS } from "../../../app/src/shell/look/index.ts";
import { waitUntilKept } from "./versions.ts";

/** What each language calls the things that these tests press and look for. */
const WORDS: Readonly<
  Record<
    AppLanguage,
    Readonly<Record<"title" | "back" | "link" | "first" | "start" | "settings" | "missing", string>>
  >
> = {
  en: {
    title: "What Hoglit keeps, and what reaches us",
    back: "Back to Hoglit",
    link: "What the app keeps, and what reaches us",
    first: "Privacy",
    start: "Go on without a profile",
    settings: "Settings",
    missing: "This page is not on this device yet. Check the connection and load the page again.",
  },
  bg: {
    title: "Какво пази Hoglit и какво стига до нас",
    back: "Обратно към Hoglit",
    link: "Какво се пази и какво стига до нас",
    first: "Поверителност",
    start: "Продължи без профил",
    settings: "Настройки",
    missing:
      "Тази страница още не е на устройството ти. Провери връзката с интернет и зареди страницата отново.",
  },
};

const title = (page: Page) => page.getByRole("heading", { level: 1 });
/** Opens the app and waits until it is kept for use without a connection. */
async function visitApp(page: Page): Promise<void> {
  await page.goto("/");
  await waitUntilKept(page);
}
const screen = (page: Page, name: string) => page.locator(`[data-screen="${name}"]`);

for (const language of APP_LANGUAGES) {
  const words = WORDS[language];

  test.describe(language, () => {
    test.use({ locale: language });

    test.describe("with scripts switched off", () => {
      test.use({ javaScriptEnabled: false });

      test("the page can be read, and leads to the other languages", async ({ page }) => {
        await page.goto(privacyPath(language));
        await expect(title(page)).toHaveText(words.title);
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        await expect(page.getByRole("link", { name: words.back })).toHaveCount(2);
        for (const other of APP_LANGUAGES.filter((one) => one !== language)) {
          await page.locator(`header a[lang="${other}"]`).click();
          await expect(title(page)).toHaveText(WORDS[other].title);
          await page.goBack();
        }
      });
    });

    test("the first run leads there, and from there back to the first run", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: words.first }).click();
      await expect(page).toHaveURL(privacyPath(language));
      await expect(title(page)).toHaveText(words.title);
      await page.getByRole("link", { name: words.back }).first().click();
      await expect(page.getByRole("button", { name: words.start })).toBeVisible();
    });

    test("Settings lead there, and Back opens Settings again", async ({ page }) => {
      await page.goto("/#main.settings");
      await screen(page, "main.settings").getByRole("link", { name: words.link }).click();
      await expect(title(page)).toHaveText(words.title);
      await page.goBack();
      await expect(screen(page, "main.settings").locator("h1")).toHaveText(words.settings);
    });

    test("without a connection it opens once it was read, also without its last slash", async ({
      page,
      context,
    }) => {
      await visitApp(page);
      await page.goto(privacyPath(language));
      await context.setOffline(true);
      for (const address of [privacyPath(language), privacyPath(language).slice(0, -1)]) {
        await page.goto(address);
        await expect(title(page)).toHaveText(words.title);
      }
      // The styles and the letters are there too, and the app is still the app.
      await expect(page.locator("header a").first()).toHaveCSS("display", "flex");
      await expect
        .poll(() =>
          page.evaluate(() => [...document.fonts].some(({ status }) => status === "loaded")),
        )
        .toBe(true);
      await page.getByRole("link", { name: words.back }).last().click();
      await expect(page.getByRole("button", { name: words.start })).toBeVisible();
    });

    test("without a connection, never read before: a note says so, tries again and leads back", async ({
      page,
      context,
    }) => {
      page.removeAllListeners("console"); // the browser writes there that a file is missing
      await visitApp(page);
      await context.setOffline(true);
      await page.getByRole("link", { name: words.first }).click();
      const note = page.locator(`p[lang="${language}"]`);
      await expect(note).toHaveText(words.missing);
      await expect(page).toHaveURL(privacyPath(language));
      await note.getByRole("link").click();
      await expect(note).toBeVisible();
      await page.getByRole("link", { name: "Hoglit" }).click();
      await expect(page.getByRole("button", { name: words.start })).toBeVisible();

      await page.goBack();
      await context.setOffline(false);
      await note.getByRole("link").click();
      await expect(title(page)).toHaveText(words.title);
    });
  });
}

test("the link follows a language that is chosen in the first run", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Български" }).click();
  await page.getByRole("link", { name: WORDS.bg.first }).click();
  await expect(page).toHaveURL(privacyPath("bg"));
});

// The checks of the screen matrix, on a page that is no screen. `keyboard` stays out: it asks for a heading with the focus
// and for Escape, which belong to the app. What it would find, a control that Tab does not reach, is the last test.
// The page is one column that no script changes, so nothing but room changes from window to window: what is slow to look at runs
// only where there is the least.
test.describe("looks right", () => {
  // The longest text we have, in letters twice as large: 16 seconds on a computer of GitHub, and twice that when it is busy.
  test.describe.configure({ timeout: 90_000 });
  test.use({ serviceWorkers: "block" }); // or the worker answers for the script of the checks

  const { cut, covered, contrast, targets, axe, rest, focusRing, textSize } = SCREEN_CHECKS;

  /** Opens the page with the checks, which the test pages have and the app does not. */
  async function openWithChecks(page: Page, address: string, look: Look): Promise<void> {
    // The only script of the page itself is that of the look, which these checks do without: they choose the look themselves.
    // Every other one belongs to the checks. The test pages have them.
    await page.route("**/*.js", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname.includes("/first-look-")) {
        await route.fulfill({ contentType: "text/javascript", body: "" });
        return;
      }
      await route.fulfill({ response: await page.request.get(RUN.testPages.address + pathname) });
    });
    await page.goto(address);
    await page.locator("html").evaluate((html, one) => {
      html.dataset["look"] = one;
    }, look);
    await loadBrowserChecks(page);
  }

  /** Each look on the device that contradicts it: the choice of the reader counts, and not that of the device. */
  for (const [colorScheme, look] of [
    ["dark", "glass"],
    ["light", "dusk"],
  ] as const) {
    test.describe(`on a ${colorScheme} device`, () => {
      test.use({ colorScheme });
      test(`it has the values of ${look} when the reader has chosen that in the app`, async ({
        page,
      }) => {
        await page.goto("/#main.settings");
        const name = look === "glass" ? /^Glass/ : /^Dusk/;
        await screen(page, "main.settings").getByRole("button", { name }).press("Enter");
        await page.goto("/privacy/");
        const valueOf = (name: string) =>
          page
            .locator("body")
            .evaluate((body, one) => getComputedStyle(body).getPropertyValue(one).trim(), name);
        for (const name of ["--look-ink", "--look-soft"]) {
          expect(await valueOf(name)).toBe(readLookValue(look, name));
        }
      });
    });
  }

  for (const language of APP_LANGUAGES) {
    for (const look of LOOKS) {
      test.describe(`${language}, ${look}`, () => {
        for (const window of TEST_WINDOWS) {
          test(window.name, async ({ page }) => {
            await setWindow(page, window.shape);
            await openWithChecks(page, privacyPath(language), look);
            const body = page.locator("body");
            await runChecks({ cut, covered, contrast, targets }, body, "text at 100 %");
            if (window !== SMALLEST_WINDOW) return;
            await runChecks({ axe, rest, focusRing, textSize }, body, "in use");
          });
        }
        test(`${SMALLEST_WINDOW.name}, with large text`, async ({ page }) => {
          await setWindow(page, SMALLEST_WINDOW.shape);
          await openWithChecks(page, privacyPath(language), look);
          await setTextSize(page, 200);
          await runChecks(DRAWING_CHECKS, page.locator("body"), "text at 200 %");
        });
      });
    }
  }

  // Their own addresses: textPagePath, and NOT_KEPT_NOTE and NOT_FOUND_PAGE in app/build/addresses.ts.
  for (const [name, address] of [
    ...APP_LANGUAGES.flatMap((language) => [
      [`the terms in ${language}`, textPagePath("terms", language)] as const,
      [
        `how to delete the profile, in ${language}`,
        textPagePath("delete-profile", language),
      ] as const,
    ]),
    ["the note in its place", "/not-kept/"],
    ["the page for a wrong address", "/404.html"],
  ] as const) {
    for (const look of LOOKS) {
      test(`${name}, ${look}, in the smallest window, also with large text`, async ({ page }) => {
        await setWindow(page, SMALLEST_WINDOW.shape);
        await openWithChecks(page, address, look);
        const body = page.locator("body");
        await runChecks({ cut, covered, contrast, targets, axe, rest, focusRing }, body, "in use");
        await setTextSize(page, 200);
        await runChecks(DRAWING_CHECKS, body, "text at 200 %");
      });
    }
  }
});

test("Tab goes through every link, from top to bottom", async ({ page }) => {
  await setWindow(page, OPEN_FOLD);
  await page.goto("/privacy/");
  for (const link of await page.getByRole("link").all()) {
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
  }
});

test("the page for an address that we do not have leads into the app", async ({ page }) => {
  await page.goto("/404.html"); // the server sends this file for such an address, which this one here does not
  await expect(title(page)).toHaveText("This page is not here");
  await page.getByRole("link", { name: "Open Hoglit" }).click();
  await expect(page.getByRole("button", { name: WORDS.en.start })).toBeVisible();
});
