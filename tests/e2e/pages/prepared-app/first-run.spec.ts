// The first run, as a new reader meets it, and the language that is chosen there. When it comes at all is decided in
// app/src/features/onboarding/choose-opening.ts, whose test needs no browser.
import { INTERNAL_ID } from "@app/core/contracts";
import type { Page } from "@playwright/test";
import { answersOn, letter, pick, sample } from "../../support/given-files.ts";
import { passFirstRunByHand } from "../../support/open-book.ts";
import { expect, test } from "../../support/test.ts";
import { PHONE, setWindow } from "../../support/windows.ts";

const screen = (page: Page, name: string) => page.locator(`[data-screen="${name}"]`);
const firstRun = (page: Page) => screen(page, "main.first-run");
const shelfTitle = (page: Page) => screen(page, "main.shelf").locator("h1");
const button = (page: Page, name: string) => page.getByRole("button", { name });
const TITLE = { en: "Read and listen.", bg: "Чети и слушай." };
/** What the storage keeps about the language, or `null`. */
const keptLanguage = (page: Page) =>
  page.evaluate((key) => sessionStorage.getItem(key), `${INTERNAL_ID}:language:app`);

/** Opens the app without a screen in the address, as a reader does. */
/** The button that leads on from the first screen without a profile. */
const START = "Go on without a profile";

async function openApp(page: Page, address = "/prepared-app/"): Promise<void> {
  await page.goto(address);
  await expect(shelfTitle(page)).toBeAttached();
}

for (const reader of [
  {
    locale: "en-GB",
    title: TITLE.en,
    signIn: ["Sign in with Google", "Terms", "Privacy"],
    words: [
      "Go on without a profile",
      "Hello! What is my name?",
      "Quill",
      "Next",
      "Which book first?",
      "Later",
    ],
    shelf: "Home",
  },
  {
    locale: "bg-BG",
    title: TITLE.bg,
    signIn: ["Вход с Google", "Условия", "Поверителност"],
    words: [
      "Продължи без профил",
      "Здравей! Как се казвам?",
      "Бодли",
      "Напред",
      "Коя книга първо?",
      "По-късно",
    ],
    shelf: "Начало",
  },
] as const) {
  test.describe(`a new reader whose phone speaks ${reader.locale}`, () => {
    test.use({ locale: reader.locale });

    test("goes through the first run with the keyboard only, and never meets it again", async ({
      page,
    }) => {
      const [start, hello, name, next, book, later] = reader.words;
      const progress = firstRun(page).locator(".screen-progress");
      await openApp(page);
      await expect(page.getByRole("heading", { name: reader.title })).toBeFocused();
      await expect(progress).toHaveText(/1 (of|от) 3$/);
      // The way into the profile is fetched after the screen.
      await expect(button(page, reader.signIn[0])).toBeVisible();
      const [signIn, ...texts] = reader.signIn;
      for (const text of texts) await expect(page.getByRole("link", { name: text })).toBeVisible();
      // The language stands above the heading, so the keyboard goes back to it; the ways on come after the heading.
      for (const [key, text] of [
        ["Shift+Tab", "Български"],
        ["Shift+Tab", "English"],
        ["Tab", "Български"],
        ["Tab", signIn],
        ["Tab", start],
      ] as const) {
        await page.keyboard.press(key);
        await expect(page.locator(":focus")).toHaveText(text);
      }
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: hello })).toBeFocused();
      await expect(progress).toHaveText(/2 (of|от) 3$/);
      await page.keyboard.press("Tab");
      await expect(page.locator("input:focus")).toHaveValue(name);
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveText(next);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: book })).toBeFocused();
      await expect(progress).toHaveText(/3 (of|от) 3$/);
      await button(page, later).press("Enter");
      await expect(firstRun(page)).toHaveCount(0);
      await expect(shelfTitle(page)).toHaveText(reader.shelf);
      // The keyboard goes on from the shelf and not from the top of the window.
      await expect(shelfTitle(page)).toBeFocused();

      await openApp(page);
      await expect(firstRun(page)).toHaveCount(0);
    });
  });
}

/** Counts how often the app has written down that the hedgehog got a name. */
const namesTold = (page: Page) =>
  page.evaluate(
    (prefix) =>
      Object.entries(sessionStorage).filter(
        ([key, text]) => key.startsWith(prefix) && String(text).includes("renamed"),
      ).length,
    `${INTERNAL_ID}:fact:`,
  );

test("the hedgehog gets its name, Back asks again, and the name is told once", async ({ page }) => {
  await setWindow(page, PHONE); // with two pages the hedgehog stands on the left one, and the shelf has no button to it
  await openApp(page);
  await button(page, START).press("Enter");
  const field = firstRun(page).getByLabel("Name of the hedgehog");
  await field.fill("  Bodil  ");
  await field.press("Enter");
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
  await button(page, "Back").press("Enter");
  await expect(field).toHaveValue("Bodil");
  await page.goBack(); // that of the phone
  await expect(firstRun(page).locator("h1")).toHaveText(TITLE.en);
  await button(page, START).press("Enter");
  await button(page, "Next").press("Enter");
  await button(page, "Later").press("Enter");
  await expect(button(page, "Bodil Level 1")).toBeVisible();
  expect(await namesTold(page)).toBe(1);
});

test("the usual name stays when nothing is written", async ({ page }) => {
  await setWindow(page, PHONE);
  await openApp(page);
  await button(page, START).press("Enter");
  await firstRun(page).getByLabel("Name of the hedgehog").fill("  ");
  await button(page, "Next").press("Enter");
  await button(page, "Later").press("Enter");
  await expect(button(page, "Quill Level 1")).toBeVisible();
  expect(await namesTold(page)).toBe(1);
});

test("the first book is added from the first run, and the shelf says what became of it", async ({
  page,
}) => {
  await openApp(page);
  await button(page, START).press("Enter");
  await button(page, "Next").press("Enter");
  await pick(page, [], "Add your first book");
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
  await pick(page, [sample("alice"), letter()], "Add your first book");
  await expect(firstRun(page)).toHaveCount(0);
  // Only of the file that was refused. The book itself is the answer about the other one.
  await expect(answersOn(screen(page, "main.shelf"))).toHaveCount(1);
  await expect(screen(page, "main.shelf").locator("[data-book]")).toHaveCount(1);
});

test("an app that ends in the middle goes on at the same step, and Back still leads back", async ({
  page,
}) => {
  await openApp(page);
  await button(page, START).press("Enter");
  await button(page, "Next").press("Enter");
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
  await page.reload();
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
  await page.goto("about:blank");
  await openApp(page);
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
  await page.goBack();
  await expect(firstRun(page).locator("h1")).toHaveText("Hello! What is my name?");
  await page.goBack();
  await expect(firstRun(page).locator("h1")).toHaveText(TITLE.en);
});

test("without the module of the hedgehog the first run speaks of none", async ({ page }) => {
  await openApp(page, "/prepared-app/?without=feature.companion");
  await expect(firstRun(page).locator("h1")).toHaveText("Read and listen.");
  await expect(firstRun(page).locator(".screen-progress")).toHaveText("Step 1 of 2");
  await button(page, START).press("Enter");
  await expect(firstRun(page).locator("h1")).toHaveText("Which book first?");
});

test("a press on a language changes every open screen at once, also after a new start", async ({
  page,
}) => {
  await openApp(page);
  await expect(button(page, "English")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Български").press("Enter");
  await expect(firstRun(page).locator("h1")).toHaveText(TITLE.bg);
  await expect(shelfTitle(page)).toHaveText("Начало");
  await expect(button(page, "Български")).toBeFocused();
  await expect(button(page, "Български")).toHaveAttribute("aria-pressed", "true");
  await expect(button(page, "English")).toHaveAttribute("aria-pressed", "false");

  await page.reload();
  await expect(firstRun(page).locator("h1")).toHaveText(TITLE.bg);
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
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

test("no Close and no Escape leads past the question", async ({ page }) => {
  await openApp(page);
  await expect(firstRun(page).locator("h1")).toBeFocused();
  await expect(button(page, "Close")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(firstRun(page)).toBeVisible();
  await expect(page).toHaveURL(/#main\.first-run$/);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  // "Next" and "Later" lie where that button was.
  test("the second of two quick taps on the way on presses nothing in the next step", async ({
    page,
  }) => {
    await openApp(page);
    // The way into the profile is fetched after the screen. Its place is kept free, and still: measure when all is there.
    await expect(button(page, "Sign in with Google")).toBeVisible();
    const box = await button(page, START).boundingBox();
    if (box === null) throw new Error("The way on is not on the screen: repair the first run.");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await expect(firstRun(page).locator("h1")).toHaveText("Hello! What is my name?");
    await expect(firstRun(page).locator("h1")).toBeFocused();
  });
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
    await setWindow(page, PHONE); // with two pages the hedgehog on the left one says it too, about its own numbers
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
    await expect(firstRun(page).getByRole("alert")).toContainText("отвори отново");
    const warned = page.waitForEvent("console", (message) =>
      message.text().includes("did not keep that the first run is done"),
    );
    await passFirstRunByHand(page);
    await expect(shelfTitle(page)).toHaveText("Начало");
    expect((await warned).type()).toBe("warning");

    // Nothing could be kept, so the next start knows nothing of this one.
    await openApp(page, "/prepared-app/?storage=unwritable");
    await expect(firstRun(page).locator("h1")).toHaveText(TITLE.en);
  });

  test("that never answers holds nobody in the first run", async ({ page }) => {
    await openApp(page, "/prepared-app/?storage=stuck");
    await passFirstRunByHand(page);
  });

  test("that refuses late does not speak of a choice that a newer one has replaced", async ({
    page,
  }) => {
    await openApp(page, "/prepared-app/?storage=late-refusal");
    await button(page, "Български").click();
    await expect(shelfTitle(page)).toHaveText("Начало");
    await button(page, "English").click();
    await expect.poll(() => keptLanguage(page)).toContain('"en"');
    await expect(shelfTitle(page)).toHaveText("Home");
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
  await expect(firstRun(page).locator("h1")).toHaveText(TITLE.bg);
  await expect(firstRun(page).getByRole("alert")).toHaveCount(0);
  await page.reload();
  await expect(shelfTitle(page)).toHaveText("Начало");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

for (const [width, height] of [
  [320, 568],
  [360, 800],
  [800, 1280],
  [1280, 800],
] as const) {
  test(`every step is whole on a page of ${String(width)} by ${String(height)}, with nothing to scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openApp(page);
    await expect(button(page, "Sign in with Google")).toBeVisible();
    for (const way of [START, "Next", undefined]) {
      const step = firstRun(page).locator(".screen-step");
      await expect
        .poll(() => step.evaluate((box) => box.scrollHeight - box.clientHeight))
        .toBeLessThanOrEqual(1);
      await expect(firstRun(page).locator(".screen-picture svg").first()).toBeInViewport({
        ratio: 0.9,
      });
      if (way !== undefined) await button(page, way).press("Enter");
    }
  });
}
