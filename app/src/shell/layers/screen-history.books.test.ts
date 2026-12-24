// The order of the layers, and the book that a screen shows. The rest of the history is in screen-history.test.ts.
import { describe, expect, it } from "vitest";
import { MadeUpBrowser } from "./test/made-up-browser.ts";
import { answerBooks, expectOpen, keysOf, LOST_BOOK, open, start } from "./test/open-page.ts";

describe("the layers, from the top down", () => {
  // AC-20 for Back; for Escape it is asked in a browser, in tests/e2e/pages/layers/alert.spec.ts.
  it.each([
    ["alert", ["main.a", "full.reader:a1", "sheet.menu"]],
    ["sheet", ["main.a", "full.reader:a1"]],
    ["full", ["main.a"]],
    ["main", []],
  ])("Back closes the %s and nothing below it", (layer, left) => {
    const page = open();
    // In an order in which no layer lies where it was opened.
    page.screens.open("alert.ask");
    page.screens.open("full.reader", "a1");
    page.screens.open("sheet.menu");
    page.screens.open("main.a");
    const isAbove = (one: string): boolean => page.browser.address.includes(`${one}.`);
    while (isAbove(layer)) page.browser.travel(-1);
    expectOpen(page, ...left);
  });
});

describe("a screen that shows a book", () => {
  it("keeps it through a reload, Back and Forward, and no address ever has its id", () => {
    const { browser, screens } = open();
    screens.open("full.reader", "a1");
    screens.open("sheet.menu");
    expect(browser.address).toBe("#full.reader/sheet.menu");
    browser.reload();
    const page = { browser, screens: start(browser) };
    expectOpen(page, "full.reader:a1", "sheet.menu");
    browser.travel(-2);
    expectOpen(page);
    browser.travel(1);
    expectOpen(page, "full.reader:a1");
    browser.travel(1);
    expectOpen(page, "full.reader:a1", "sheet.menu");
    expect(browser.askedAddresses.filter((address) => address.includes("a1"))).toEqual([]);
  });

  it("is one screen: with another book it shows that one, and one Back closes it", () => {
    const page = open();
    page.screens.open("full.reader", "a1");
    page.screens.open("full.reader", "b2");
    expectOpen(page, "full.reader:b2");
    page.browser.travel(-1);
    expectOpen(page);
  });

  it("shows none any more when it is opened again without one", () => {
    const page = open();
    page.screens.open("full.reader", "a1");
    page.screens.open("sheet.menu");
    page.screens.open("full.reader");
    expectOpen(page, "full.reader", "sheet.menu");
  });

  it("is the newest one when the way back leads to the same screens with another book", () => {
    const page = open();
    page.screens.open("full.reader", "a1");
    page.screens.open("sheet.menu");
    page.browser.writeAddress("#main.a"); // over them, so that their entries stay below
    page.screens.open("full.reader", "b2");
    page.screens.open("sheet.menu");
    page.screens.close("main.a");
    page.browser.settle();
    expectOpen(page, "full.reader:b2", "sheet.menu");
    page.browser.travel(-2);
    expectOpen(page, "full.reader:a1", "sheet.menu");
    expect(page.screens.current().newest).toBe("full.reader");
  });

  it("is closed by its name", () => {
    const page = open();
    page.screens.open("full.reader", "a1");
    page.screens.close("full.reader");
    page.browser.settle();
    expectOpen(page);
  });
});

describe("an entry that does not say which book", () => {
  it.each([
    ["is written by hand over the home screen", "#full.reader/sheet.menu"],
    ["is a link from before the ids left the address", "#full.reader:a1/sheet.menu"],
    ["is such a link to a screen that can do without a book", "#alert.ask:a1"],
  ])("%s: the book counts as missing", async (_, hash) => {
    const atStart = open(hash);
    expectOpen(atStart);
    expect(atStart.screens.current().isBookMissing).toBe(true);
    const later = open();
    later.browser.writeAddress(hash);
    await answerBooks();
    later.browser.settle();
    expectOpen(later);
    expect(later.screens.current().isBookMissing).toBe(true);
  });

  it("is written by hand over the same screens: they do not lend it their book", async () => {
    const page = open();
    page.screens.open("full.reader", "a1");
    page.browser.writeAddress("#main.a/full.reader");
    await answerBooks();
    expectOpen(page, "main.a");
    expect(page.screens.current().isBookMissing).toBe(true);
    page.browser.travel(-1);
    expectOpen(page, "full.reader:a1");
  });

  it.each(["address bar", "link"] as const)(
    "is the one that is there already, loaded once more by the %s: its books stay",
    async (by) => {
      const page = open();
      page.screens.open("full.reader", "a1");
      page.screens.open("sheet.menu");
      page.browser.repeatAddress(by);
      await answerBooks();
      expectOpen(page, "full.reader:a1", "sheet.menu");
      expect(page.screens.current().isBookMissing).toBe(false);
      page.screens.close("sheet.menu");
      page.screens.close("full.reader");
      page.browser.settle();
      expectOpen(page);
      page.browser.travel(-1); // no dead Back is left behind
      expect(page.browser.hasLeft).toBe(true);
    },
  );

  it("never draws the screen, not even until the answer about the other books comes", async () => {
    const page = open();
    const seen: string[] = [];
    page.screens.subscribe(() => seen.push(...keysOf(page.screens)));
    page.browser.writeAddress("#main.a/full.reader/sheet.menu");
    await answerBooks();
    expect(seen).toEqual(["main.a"]);
  });

  it("is ours when an older version of the app has written it, so Back still closes one screen", () => {
    const browser = new MadeUpBrowser();
    browser.window.history.replaceState({ depth: 0, below: 0, run: 1 }, "", "/");
    browser.window.history.pushState({ depth: 1, below: 1, run: 1 }, "", "#main.a");
    browser.window.history.pushState({ depth: 2, below: 2, run: 1 }, "", "#main.a/full.reader:a1");
    const page = { browser, screens: start(browser) };
    browser.settle();
    expectOpen(page, "main.a");
    expect(page.screens.current().isBookMissing).toBe(true);
    page.screens.close("main.a");
    browser.settle();
    expectOpen(page);
    expect(browser.hasLeft).toBe(false);
    browser.travel(-1);
    expect(browser.hasLeft).toBe(true);
  });
});

describe("a book that is not on the shelf", () => {
  it("closes its screen and what lies over that, says so, and leaves no dead Back", async () => {
    const page = open();
    page.browser.writeAddress("#main.a/full.reader/sheet.menu");
    await answerBooks();
    page.browser.settle();
    expectOpen(page, "main.a");
    expect(page.screens.current().isBookMissing).toBe(true);
    page.browser.travel(-1);
    expectOpen(page);
  });

  it("is told until something opens or closes, or the note is closed", async () => {
    const page = open("#main.a/full.reader");
    const isTold = (): boolean => page.screens.current().isBookMissing;
    expect(isTold()).toBe(true);
    page.screens.tidyUp(); // a switch that moves is not the reader's answer
    expect(isTold()).toBe(true);
    page.screens.closeNote();
    expect(isTold()).toBe(false);
    page.browser.writeAddress("#full.reader");
    await answerBooks();
    expect(isTold()).toBe(true);
    page.screens.open("sheet.menu");
    expect(isTold()).toBe(false);
  });

  it("is told as long when it was held back, and only at the start", () => {
    const heldBack = { name: "full.reader", bookId: "a1", title: "Walden" } as const;
    const screens = start(new MadeUpBrowser(), [], heldBack);
    screens.tidyUp();
    expect(screens.current().heldBack).toBe(heldBack);
    screens.open("full.reader", "a1");
    screens.close("full.reader");
    expect(screens.current().heldBack).toBeUndefined();
  });

  it("does not take along what the reader has opened before the answer came", async () => {
    const page = open();
    page.browser.writeAddress("#full.reader");
    page.screens.open("full.reader", "a1");
    await answerBooks();
    page.browser.settle();
    expectOpen(page, "full.reader:a1");
    expect(page.screens.current().isBookMissing).toBe(false);
  });

  it("stays open when it was opened with the book in hand before the answer came, until it is asked about again", async () => {
    const page = open();
    page.screens.open("full.reader", LOST_BOOK);
    page.browser.travel(-1); // and the book is taken off the shelf
    page.browser.travel(1);
    page.browser.travel(-1);
    page.screens.open("full.reader", LOST_BOOK); // its file has just been added again
    await answerBooks();
    expectOpen(page, `full.reader:${LOST_BOOK}`);
    page.browser.travel(-1);
    page.browser.travel(1);
    await answerBooks();
    page.browser.settle();
    expectOpen(page);
  });
});
