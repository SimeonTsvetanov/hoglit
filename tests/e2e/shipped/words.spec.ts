// The language of the built app, whose texts come from files of their own. The rules are tested one by one, without a
// browser, in app/src/shell/words/words-store.test.ts.
import { expect, test } from "../support/test.ts";

declare global {
  interface Window {
    /** What the titles of the open screens said, each time that one of them changed. */
    seenTitles: string[];
  }
}

/** The built word files, whatever module they belong to. */
const WORD_FILES = /assets\/(en|bg)-.*\.js/;

test.use({ serviceWorkers: "block" }); // or the worker answers before the network

for (const [locale, title] of [
  ["bg-BG", "Начало"],
  ["en-GB", "Home"],
  ["de", "Home"],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test("a device decides the first language, before anything is drawn", async ({ page }) => {
      await page.goto("/#main.shelf");
      await expect(page.locator('[data-screen="main.shelf"] h1')).toHaveText(title);
      await expect(page.locator("html")).toHaveAttribute("lang", title === "Начало" ? "bg" : "en");
    });
  });
}

test("a language changes every open screen at once, without a gap", async ({ page }) => {
  await page.goto("/#main.settings");
  const titles = page.locator('[data-screen="main.settings"] h1, [data-screen="main.shelf"] h1');
  await expect(titles).toHaveText(["Home", "Settings"]);
  await titles.evaluateAll((headings) => {
    const read = () => headings.map((one) => (one.isConnected ? one.textContent : "gone")).join();
    window.seenTitles = [read()];
    new MutationObserver(() => {
      const now = read();
      // Much else is drawn meanwhile, such as a section of Settings that comes late: only another title counts.
      if (now !== window.seenTitles.at(-1)) window.seenTitles.push(now);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole("button", { name: "Български" }).click();
  await expect(titles).toHaveText(["Начало", "Настройки"]);
  // One step for both: no title is gone for a moment, and no screen is still in the old language.
  expect(await page.evaluate(() => window.seenTitles)).toEqual([
    "Home,Settings",
    "Начало,Настройки",
  ]);
});

test("of two choices whose files are slow, the last one wins, also on a screen that opens meanwhile", async ({
  page,
}) => {
  await page.goto("/#main.settings");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("Български")).toBeVisible();
  await page.route(WORD_FILES, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    await route.continue();
  });
  await button("Български").click();
  await button("English").click();
  await button("Български").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
  await expect(page.locator('[data-screen="main.settings"] h1')).toHaveText("Настройки");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a language whose files do not come is told in words, and nothing changes", async ({
  page,
}) => {
  page.removeAllListeners("console"); // the browser writes there that a file is missing
  await page.goto("/#main.settings");
  const other = page.getByRole("button", { name: "Български" });
  await expect(other).toBeVisible();
  await page.route(WORD_FILES, (route) => route.abort());
  await other.click();
  await expect(page.getByRole("alert")).toContainText("Some texts did not load.");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.unroute(WORD_FILES);
  await other.click();
  await expect(page.locator('[data-screen="main.settings"] h1')).toHaveText("Настройки");
});
