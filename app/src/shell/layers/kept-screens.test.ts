// The open screens, brought back into a browser that has forgotten them.
import { describe, expect, it } from "vitest";
import { readScreens } from "./history-entries.ts";
import { reopenScreens } from "./kept-screens.ts";
import { MadeUpBrowser } from "./test/made-up-browser.ts";
import { start } from "./test/open-page.ts";

const BOOK = "9f".repeat(32);

describe("reopenScreens", () => {
  it("opens them again with their books, and Back closes one after the other", () => {
    const browser = new MadeUpBrowser();
    reopenScreens(
      JSON.stringify([{ name: "full.reader", bookId: BOOK }, { name: "sheet.contents" }]),
      browser.window,
    );
    expect(browser.address).toBe("#full.reader/sheet.contents");
    const screens = start(browser);
    expect(screens.current().screens).toEqual([
      { name: "full.reader", bookId: BOOK },
      { name: "sheet.contents", bookId: undefined },
    ]);
    browser.travel(-1);
    expect(screens.current().screens.map(({ name }) => name)).toEqual(["full.reader"]);
    browser.travel(-1);
    expect(screens.current().screens).toEqual([]);
    expect(browser.hasLeft).toBe(false);
  });

  it("leaves an address alone that names a screen", () => {
    const browser = new MadeUpBrowser("#main.settings");
    reopenScreens(JSON.stringify([{ name: "main.month" }]), browser.window);
    expect(browser.address).toBe("#main.settings");
  });

  it.each([
    ["nothing", "[]"],
    ["no list", "7"],
    ["what is no screen", '[null, 7, {}, {"name":"my book"}]'],
  ])("begins with the home screens for %s", (_, text) => {
    const browser = new MadeUpBrowser();
    reopenScreens(text, browser.window);
    expect(readScreens(browser.window)).toEqual([]);
    expect(browser.address).toBe("");
  });

  it("leaves out a book that cannot be one: a title never gets into the history", () => {
    const browser = new MadeUpBrowser();
    reopenScreens('[{"name":"full.reader","bookId":"My Book"}]', browser.window);
    expect(readScreens(browser.window)).toEqual([{ name: "full.reader", bookId: undefined }]);
  });
});
