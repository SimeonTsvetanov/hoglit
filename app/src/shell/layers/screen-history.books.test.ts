// The order of the layers, and the book that a screen shows. The rest of the history is in screen-history.test.ts.
import { describe, expect, it } from "vitest";
import { answerBooks, expectOpen, LOST_BOOK, open, start } from "./test/open-page.ts";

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
  it("names it in the address, and a reload keeps it", () => {
    const { browser, screens } = open();
    screens.open("full.reader", "a1");
    screens.open("sheet.menu");
    expect(browser.address).toBe("#full.reader:a1/sheet.menu");
    browser.reload();
    const page = { browser, screens: start(browser) };
    expectOpen(page, "full.reader:a1", "sheet.menu");
    browser.travel(-2);
    expectOpen(page);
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
    const page = open("#full.reader:a1/sheet.menu");
    page.screens.open("full.reader");
    expectOpen(page, "full.reader", "sheet.menu");
  });

  it("is the newest one when a written address gives it another book", () => {
    const page = open("#full.reader:a1/sheet.menu");
    page.browser.writeAddress("#full.reader:b2/sheet.menu");
    expect(page.screens.current().newest).toBe("full.reader");
  });

  it("is closed by its name", () => {
    const page = open("#full.reader:a1");
    page.screens.close("full.reader");
    page.browser.settle();
    expectOpen(page);
  });
});

describe("a book that is not on the shelf", () => {
  const LOST = `full.reader:${LOST_BOOK}`;

  it("closes its screen and what lies over that, says so, and leaves no dead Back", async () => {
    const page = open();
    page.browser.writeAddress(`#main.a/${LOST}/sheet.menu`);
    await answerBooks();
    page.browser.settle();
    expectOpen(page, "main.a");
    expect(page.screens.current().isBookMissing).toBe(true);
    page.browser.travel(-1);
    expectOpen(page);
  });

  it("is told until something opens or closes, or the note is closed", async () => {
    const page = open(`#main.a/${LOST}`);
    const isTold = (): boolean => page.screens.current().isBookMissing;
    expect(isTold()).toBe(true);
    page.screens.tidyUp(); // a switch that moves is not the reader's answer
    expect(isTold()).toBe(true);
    page.screens.closeNote();
    expect(isTold()).toBe(false);
    page.browser.writeAddress(`#${LOST}`);
    await answerBooks();
    expect(isTold()).toBe(true);
    page.screens.open("sheet.menu");
    expect(isTold()).toBe(false);
  });

  it("does not take along what the reader has opened before the answer came", async () => {
    const page = open();
    page.browser.writeAddress(`#${LOST}`);
    page.screens.open("full.reader", "a1");
    await answerBooks();
    page.browser.settle();
    expectOpen(page, "full.reader:a1");
    expect(page.screens.current().isBookMissing).toBe(false);
  });

  it("stays open when it was opened with the book in hand before the answer came, until it is asked about again", async () => {
    const page = open();
    page.browser.writeAddress(`#${LOST}`);
    page.browser.travel(-1);
    page.screens.open("full.reader", LOST_BOOK); // its file has just been added again
    await answerBooks();
    expectOpen(page, LOST);
    page.browser.travel(-1);
    page.browser.travel(1);
    await answerBooks();
    page.browser.settle();
    expectOpen(page);
  });
});
