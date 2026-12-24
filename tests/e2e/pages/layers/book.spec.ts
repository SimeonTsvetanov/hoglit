// The book of a screen, which the history keeps and no address says, and a double tap, as a real browser does both. The rules
// are tested in Node, in open-screen.test.ts, history-entries.test.ts, screen-history.books.test.ts and double-tap.test.ts of
// app/src/shell/layers.
import type { Locator, Page } from "@playwright/test";
import { runChecks } from "../../matrix/run-checks.ts";
import { DRAWING_CHECKS, loadBrowserChecks } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD } from "../../support/windows.ts";
import {
  expectSeen,
  headingOf,
  openPage,
  press,
  reachOf,
  screenOf,
  seenScreens,
  writeAddress,
} from "./layers.ts";

const shownBook = (page: Page) => screenOf(page, "full.reader").getByRole("textbox");
/** The first of the two quiet notes; the other one tells of a new version. */
const note = (page: Page) => page.getByRole("status").first();
const SENTENCE = "This book is not on your shelf; add its file again to read it.";

test("Back, Forward and a reload show the same book, and no address, title or line of the console has its id", async ({
  page,
}) => {
  const told: string[] = [];
  page.on("console", (message) => told.push(message.text()));
  // Also those that stand there for a moment only: a browser remembers them too.
  page.on("framenavigated", (frame) => told.push(frame.url()));
  const expectBook = async (id: string, address: string): Promise<void> => {
    await expect(shownBook(page)).toHaveAttribute("placeholder", `book ${id}`);
    await expect.poll(() => new URL(page.url()).hash).toBe(address);
    told.push(await page.title());
  };
  await openPage(page);
  await press(page, "read a1");
  await expectBook("a1", "#full.reader");
  await press(page, "open sheet.menu");
  await page.reload();
  await expectBook("a1", "#full.reader/sheet.menu");
  await page.goBack();
  await expectBook("a1", "#full.reader");
  await page.goBack();
  await expectSeen(page, ["main.shelf"], "");
  await page.goForward();
  await expectBook("a1", "#full.reader");
  await page.goForward();
  await expectBook("a1", "#full.reader/sheet.menu");
  await page.goBack();
  await press(page, "read b2"); // in the place of the first one
  await expectBook("b2", "#full.reader");
  await page.reload();
  await expectBook("b2", "#full.reader");
  await expect(note(page)).toBeEmpty();
  expect(told.some((text) => text.endsWith("#full.reader/sheet.menu"))).toBe(true); // it has listened
  expect(told.filter((text) => /a1|b2/.test(text))).toEqual([]);
});

for (const [how, load] of [
  ["by hand", (page: Page) => page.goto(page.url())],
  [
    "by a link",
    (page: Page) =>
      page.evaluate(() => {
        location.assign(location.href); // does the same as a tap on a link
      }),
  ],
] as const) {
  test(`the address that is there already, loaded once more ${how}, leaves the book open`, async ({
    page,
  }) => {
    await openPage(page);
    await press(page, "read a1");
    await expectSeen(page, ["full.reader"], "#full.reader");
    await load(page);
    // What the browser tells the page of it comes a moment later.
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
    await expect(shownBook(page)).toHaveAttribute("placeholder", "book a1");
    await expect(note(page)).toBeEmpty();
    await press(page, "Close");
    await expectSeen(page, ["main.shelf"], "");
  });
}

test("another book begins anew: what was typed beside the first one is gone", async ({ page }) => {
  await openPage(page);
  await press(page, "read a1");
  await shownBook(page).fill("half a sentence");
  await press(page, "read b2");
  await expect(shownBook(page)).toHaveAttribute("placeholder", "book b2");
  await expect(shownBook(page)).toHaveValue("");
  await expect(headingOf(page, "full.reader")).toBeFocused();
});

test.describe("a book that nobody has named", () => {
  for (const [link, reader] of [
    ["a link", "full.reader"],
    ["an old link, which still has the id", "full.reader:a1"],
  ] as const) {
    test(`${link} opens the shelf with one sentence, which can be closed`, async ({ page }) => {
      await openPage(page, { at: `#${reader}/sheet.menu` });
      await expectSeen(page, ["main.shelf"], "");
      await expect(note(page).getByRole("paragraph")).toHaveText([SENTENCE]);
      await expect(headingOf(page, "main.shelf")).toBeFocused();
      await note(page).getByRole("button", { name: "Close" }).press("Enter");
      await expect(note(page)).toBeEmpty();
      await expect(headingOf(page, "main.shelf")).toBeFocused();
    });
  }

  // Safari does that to every button. Here one is made to, so that each browser proves it.
  test("gives the focus back to the shelf, also by a Close that does not keep it", async ({
    page,
  }) => {
    await openPage(page, { at: "#full.reader" });
    const close = note(page).getByRole("button", { name: "Close" });
    await close.evaluate((button) => {
      button.addEventListener("focus", () => {
        button.blur();
      });
    });
    await close.click();
    await expect(note(page)).toBeEmpty();
    await expect(headingOf(page, "main.shelf")).toBeFocused();
  });

  test("written over an open app is told too, and the next screen takes the note away", async ({
    page,
  }) => {
    await openPage(page);
    await writeAddress(page, "#full.reader");
    await expect(note(page)).toHaveText(new RegExp(SENTENCE));
    await expectSeen(page, ["main.shelf"], "");
    await press(page, "open main.a");
    await expect(note(page)).toBeEmpty();
  });

  test.describe("in Bulgarian", () => {
    test.use({ locale: "bg-BG" });

    test("is told as a friend would", async ({ page }) => {
      await openPage(page, { at: "#full.reader" });
      await expect(note(page).getByRole("paragraph")).toHaveText(
        "Тази книга не е на рафта ти; добави файла ѝ отново, за да я четеш.",
      );
      await loadBrowserChecks(page);
      await runChecks(DRAWING_CHECKS, note(page), "note");
    });
  });

  test("is told on the right one of two pages, beside the hinge", async ({ page }) => {
    await openPage(page, { at: "#full.reader", shape: OPEN_FOLD });
    expect(await reachOf(note(page))).toEqual([430, 841]);
  });
});

test.describe("two quick taps", () => {
  test.use({ hasTouch: true });

  const buttonOf = (page: Page, name: string): Locator =>
    seenScreens(page).getByRole("button", { name, exact: true });

  /** Taps twice in the middle of a button, whatever lies there the second time. */
  async function tapTwice(page: Page, button: Locator): Promise<void> {
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    if (box === null) throw new Error("The button is not drawn: give one that can be seen.");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  }

  test("open one screen, although a button of that one lies under the finger", async ({ page }) => {
    await openPage(page, { at: "#alert.ask" });
    await tapTwice(page, buttonOf(page, "Remove"));
    await expect(headingOf(page, "main.a")).toBeFocused();
    await expectSeen(page, ["main.a"], "#main.a");
  });

  test("on Close close one screen", async ({ page }) => {
    await openPage(page, { at: "#main.a/main.b" });
    await tapTwice(page, buttonOf(page, "Close"));
    await expect(screenOf(page, "main.b")).toHaveCount(0);
    await expectSeen(page, ["main.a"], "#main.a");
    // A key is no tap: it counts at once, although no other tap has come in between.
    await press(page, "Close");
    await expectSeen(page, ["main.shelf"], "");
  });

  test("on Close close one note, although the next one has moved up", async ({ page }) => {
    await openPage(page, { at: "?failures=RECORD_NEWER,PART_NOT_SHOWN" });
    const notes = page.locator("[data-note]");
    await expect(notes).toHaveCount(2);
    await tapTwice(page, notes.first().getByRole("button"));
    await expect(notes).toHaveCount(1);
  });

  test("press nothing in the book that the first one has opened", async ({ page }) => {
    await openPage(page);
    await press(page, "read a1");
    await tapTwice(page, buttonOf(page, "read b2"));
    await expect(shownBook(page)).toHaveAttribute("placeholder", "book b2");
    // The second one would have moved the focus to what it pressed.
    await expect(headingOf(page, "full.reader")).toBeFocused();
  });

  test("follow no link that has come under the finger", async ({ page }) => {
    await openPage(page, { at: "#main.link/alert.tell" });
    await tapTwice(page, buttonOf(page, "Close"));
    await expectSeen(page, ["main.link"], "#main.link");
    await press(page, "Close"); // is only there when the page has not been left
    await expectSeen(page, ["main.shelf"], "");
  });

  test("with a pause close two", async ({ page }) => {
    await openPage(page, { at: "#main.a/main.b" });
    const close = buttonOf(page, "Close");
    await close.tap();
    await expectSeen(page, ["main.a"], "#main.a");
    await page.waitForTimeout(500); // the longest pause within a double tap (double-tap.ts)
    await close.tap();
    await expectSeen(page, ["main.shelf"], "");
  });
});
