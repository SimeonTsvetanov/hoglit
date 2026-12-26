// "Delete my reading history" as a reader does it (AC-58): Settings, the question, and what is said afterwards. What exactly
// goes is tested without a browser in app/test/deleted-history.test.ts and app/src/shell/recorder/delete-history.test.ts.
import { INTERNAL_ID } from "@app/core/contracts";
import { FACT } from "@app/core/sessions";
import type { Page } from "@playwright/test";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { expect, test } from "../../support/test.ts";

/** A book that was finished: a fact about reading, so it goes. */
const FINISHED = {
  key: `${INTERNAL_ID}:${FACT.name}:f1`,
  record: {
    id: "f1",
    version: FACT.version,
    what: "book.finished",
    at: 1_798_053_360_000,
    day: "2026-12-23",
    timeZone: "Europe/Sofia",
    utcOffsetMinutes: 120,
    details: { bookId: "b1" },
  },
};

const settings = (page: Page) => page.locator('[data-screen="main.settings"]');
/** The section of Settings that has the button, in English. */
const privacy = (page: Page) => settings(page).getByRole("region", { name: "Privacy" });
const question = (page: Page) => page.getByRole("alertdialog");
const isKept = (page: Page) =>
  page.evaluate((key) => sessionStorage.getItem(key) !== null, FINISHED.key);

/** Opens Settings on a device that holds one fact about reading. */
async function openSettings(page: Page, search = ""): Promise<void> {
  await page.goto("/prepared-app/#main.shelf");
  // An app that is still starting writes its own address, and the next one can be lost over it: then the first run is shown.
  await expect(page.locator('[data-screen="main.shelf"]')).toBeAttached();
  await page.evaluate(({ key, record }) => {
    sessionStorage.setItem(key, JSON.stringify(record));
  }, FINISHED);
  await page.goto(`/prepared-app/${search}#main.settings`);
  await page.reload();
}

for (const reader of [
  {
    locale: "en-GB",
    section: "Privacy",
    open: "Delete my reading history",
    title: "Delete your reading history?",
    goes: "Your hours, your days, what you read and when, and everything about books",
    books:
      "The books on your shelf stay, each with its place, when it was last read and whether it is finished.",
    sums: "The hedgehog keeps its level and you keep your rewards",
    stays: "What stays?",
    cancel: "Cancel",
    delete: "Delete",
    done: "Your reading history is deleted.",
  },
  {
    locale: "bg-BG",
    section: "Поверителност",
    open: "Изтрий историята на четенето ми",
    title: "Да се изтрие ли историята на четенето ти?",
    goes: "Изтриват се часовете, дните, какво и кога е четено",
    books: "Книгите на рафта остават, всяка с мястото, до което е стигнато",
    sums: "Таралежът запазва нивото си, а ти – наградите.",
    stays: "Какво остава?",
    cancel: "Отказ",
    delete: "Изтрий",
    done: "Историята на четенето ти е изтрита.",
  },
]) {
  test.describe(`a reader whose phone speaks ${reader.locale}`, () => {
    test.use({ locale: reader.locale });

    test("is asked first, and hears that the history is deleted", async ({ page }) => {
      await openSettings(page);
      const section = settings(page).getByRole("region", { name: reader.section });
      const open = section.getByRole("button", { name: reader.open });

      await open.click();
      await expect(question(page)).toHaveAccessibleName(reader.title);
      await expect(question(page)).toContainText(reader.goes);
      // The first button leaves everything as it is.
      await expect(question(page).getByRole("button", { name: reader.cancel })).toBeFocused();
      // What stays is there for who asks.
      await expect(question(page).getByText(reader.books)).toBeHidden();
      await question(page).getByText(reader.stays).click();
      await expect(question(page).getByText(reader.books)).toBeVisible();
      await expect(question(page)).toContainText(reader.sums);
      await question(page).getByRole("button", { name: reader.cancel }).click();
      await expect(question(page)).toHaveCount(0);
      expect(await isKept(page)).toBe(true);
      await expect(section.getByRole("status")).toBeEmpty();

      await open.click();
      await question(page).getByRole("button", { name: reader.delete }).click();
      await expect(section.getByRole("status")).toHaveText(reader.done);
      await expect(question(page)).toHaveCount(0);
      expect(await isKept(page)).toBe(false);
    });
  });
}

test("what was said is gone when the reader comes back to Settings", async ({ page }) => {
  await openSettings(page);
  await page.getByRole("button", { name: "Delete my reading history" }).click();
  await question(page).getByRole("button", { name: "Delete" }).click();
  await expect(privacy(page).getByRole("status")).toHaveText("Your reading history is deleted.");
  await settings(page).getByRole("button", { name: "Close" }).click();
  await expect(settings(page)).toHaveCount(0);
  await openFromMenu(page, "Settings");
  await expect(privacy(page).getByRole("status")).toBeEmpty();
});

test("a storage that refuses deletes nothing, and the reader hears what to do", async ({
  page,
}) => {
  await openSettings(page, "?storage=unwritable");
  await page.getByRole("button", { name: "Delete my reading history" }).click();
  await question(page).getByRole("button", { name: "Delete" }).click();
  await expect(settings(page).getByRole("alert").locator("p")).toHaveCount(2);
  await expect(privacy(page).getByRole("status")).toBeEmpty();
  expect(await isKept(page)).toBe(true);
});
