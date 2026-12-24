// The rule that every test here is about: the address, the open screens and the browser's Back always agree.
import { describe, expect, it, vi } from "vitest";
import { MadeUpBrowser } from "./test/made-up-browser.ts";
import { expectOpen, open, start } from "./test/open-page.ts";

describe("opening and closing", () => {
  it("gives Back one screen to close for each that was opened, from the top down", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("sheet.menu");
    page.screens.open("full.reader");
    expectOpen(page, "main.a", "full.reader", "sheet.menu");
    page.browser.travel(-1);
    expectOpen(page, "main.a", "full.reader");
    page.browser.travel(-1);
    expectOpen(page, "main.a");
    page.browser.travel(-1);
    expectOpen(page);
    expect(page.browser.hasLeft).toBe(false);
    page.browser.travel(-1);
    expect(page.browser.hasLeft).toBe(true);
  });

  it("leaves no dead Back behind a screen that was closed by its button", () => {
    const { browser, screens } = open();
    screens.open("main.a");
    screens.close("main.a");
    browser.travel(-1);
    expect(browser.hasLeft).toBe(true);
  });

  it("counts both when one closes and another opens in one tap", () => {
    const page = open();
    page.screens.open("sheet.menu");
    page.screens.close("sheet.menu");
    page.screens.open("main.a");
    expect(page.screens.current().screens).toEqual([{ name: "main.a" }]);
    page.browser.settle();
    expectOpen(page, "main.a");
    page.browser.travel(-1);
    expectOpen(page);
  });

  it("counts both also when the one that closes is the first run, which nobody has opened", () => {
    const page = open("", ["main.first-run"]);
    page.screens.close("main.first-run");
    page.screens.open("main.a");
    page.browser.settle();
    expectOpen(page, "main.a");
    page.browser.travel(-1);
    expectOpen(page);
    expect(page.browser.hasLeft).toBe(false);
  });

  it("goes back no further than the app when two close in one tap", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("sheet.menu");
    page.screens.close("sheet.menu");
    page.screens.close("main.a");
    page.browser.settle();
    expectOpen(page);
    expect(page.browser.hasLeft).toBe(false);
  });

  it("closes a lower screen, and Back then closes the upper one", () => {
    const page = open();
    page.screens.open("companion.room");
    page.screens.open("main.a");
    page.screens.close("companion.room");
    page.browser.settle();
    expectOpen(page, "main.a");
    page.browser.travel(-1);
    expectOpen(page);
  });

  it("raises a screen that is open already, without another entry", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("main.b");
    page.screens.open("main.a");
    expectOpen(page, "main.b", "main.a");
    page.browser.travel(-1);
    // The entry itself was written when "main.a" lay there.
    expectOpen(page, "main.b");
  });

  it("opens a screen once when it is tapped twice", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("main.a");
    expectOpen(page, "main.a");
    page.browser.travel(-2);
    expect(page.browser.hasLeft).toBe(true);
  });

  it("does nothing when a screen that is not open is closed", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.close("main.b");
    page.browser.settle();
    expectOpen(page, "main.a");
  });
});

describe("Forward, reload and links", () => {
  it("Forward opens again what Back has closed", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("main.b");
    page.browser.travel(-2);
    expectOpen(page);
    page.browser.travel(2);
    expectOpen(page, "main.a", "main.b");
  });

  it("a reload keeps the screens and one Back for each", () => {
    const { browser, screens } = open();
    screens.open("main.a");
    screens.open("main.b");
    browser.reload();
    const page = { browser, screens: start(browser) };
    expectOpen(page, "main.a", "main.b");
    browser.travel(-1);
    expectOpen(page, "main.a");
    browser.travel(-1);
    expectOpen(page);
  });

  it("a linked screen closes without leaving the app, and Back leaves it", () => {
    const page = open("#main.a/sheet.menu");
    page.screens.close("sheet.menu");
    page.browser.settle();
    expectOpen(page, "main.a");
    expect(page.browser.hasLeft).toBe(false);
    page.browser.travel(-1);
    expect(page.browser.hasLeft).toBe(true);
  });

  it("a screen that the app itself begins with, such as the first run, leaves Back to the browser", () => {
    const browser = new MadeUpBrowser("");
    const page = { browser, screens: start(browser, [{ name: "main.a" }]) };
    expectOpen(page, "main.a");
    browser.travel(-1);
    expect(browser.hasLeft).toBe(true);
  });

  it("an address in another order, with a name twice or with other texts is put right", () => {
    expectOpen(open("#sheet.menu/main.a//main.a/nonsense"), "main.a", "sheet.menu");
    expectOpen(open("#%E0%A4%A"));
  });

  // Taken for ours, all but the first two would send the app three entries back, out of its own history.
  it.each([
    null,
    "main.a",
    { depth: 4, below: 3 },
    { depth: 4, below: 3, run: "1" },
    { depth: 4, below: 3, run: 1, books: "a1" },
    { depth: 4, below: 3, run: 1, books: { "full.reader": "Под игото" } },
  ])("a state that another page has left behind counts as none: %j", (state) => {
    const browser = new MadeUpBrowser("#main.a");
    browser.window.history.replaceState(state, "", "#main.a");
    const page = { browser, screens: start(browser) };
    browser.settle();
    page.screens.open("main.b");
    expectOpen(page, "main.a", "main.b");
    browser.travel(-1);
    expectOpen(page, "main.a");
  });
});

describe("an address written by hand", () => {
  it("opens what it names and closes the rest, although it names fewer", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.open("sheet.menu");
    page.browser.writeAddress("#main.b");
    expectOpen(page, "main.b");
  });

  it("goes back to the screens that were open before, although they are fewer", () => {
    const page = open();
    page.screens.open("main.a");
    page.browser.writeAddress("#main.b/main.c/sheet.menu");
    page.browser.travel(-1);
    expectOpen(page, "main.a");
  });

  it("over the home screen counts as an opened screen: no dead Back after it is closed", () => {
    const page = open();
    page.browser.writeAddress("#main.a");
    page.screens.close("main.a");
    page.browser.settle();
    expectOpen(page);
    page.browser.travel(-1);
    expect(page.browser.hasLeft).toBe(true);
  });

  it.each(["#nonsense", "#"])(
    "over the home screen, naming no screen, leaves no dead Back: %s",
    (hash) => {
      const page = open();
      page.browser.writeAddress(hash);
      page.browser.settle();
      expectOpen(page);
      page.browser.travel(-1);
      expect(page.browser.hasLeft).toBe(true);
    },
  );

  it("counts also while the app is on its way back, and after it has arrived", () => {
    const page = open();
    page.screens.open("main.a");
    page.screens.close("main.a");
    page.browser.writeAddress("#main.b");
    expect(page.screens.current().screens).toEqual([{ name: "main.b" }]);
    page.browser.settle();
    expectOpen(page, "main.b");
  });

  it("over open screens closes without taking an entry of theirs along", () => {
    const page = open();
    page.screens.open("main.a");
    page.browser.writeAddress("#main.b");
    page.screens.close("main.b");
    page.browser.settle();
    expectOpen(page);
    page.browser.travel(-1);
    expectOpen(page, "main.a");
  });
});

it("what stands before the screens in the address stays when the last one closes", () => {
  const { browser, screens } = open("?a=1#main.a");
  screens.close("main.a");
  expect(browser.window.location).toMatchObject({ pathname: "/", search: "?a=1", hash: "" });
});

describe("whoever draws the screens", () => {
  it("gets the same object until something changes, and a call after it", () => {
    const { browser, screens } = open();
    const onChange = vi.fn();
    const stop = screens.subscribe(onChange);
    const before = screens.current();
    expect(screens.current()).toBe(before);
    screens.open("main.a");
    expect(screens.current()).not.toBe(before);
    expect(onChange).toHaveBeenCalledOnce();
    browser.travel(-1);
    expect(onChange).toHaveBeenCalledTimes(2);
    stop();
    screens.open("main.a");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("is not called, and keeps the object, when nothing opens or closes", () => {
    const { screens } = open("#main.a");
    const onChange = vi.fn();
    screens.subscribe(onChange);
    const before = screens.current();
    screens.close("main.b");
    screens.tidyUp();
    expect(screens.current()).toBe(before);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("learns which screen is the newest, wherever it lies", () => {
    const { browser, screens } = open("#companion.room/main.a");
    expect(screens.current().newest).toBe("main.a");
    screens.open("companion.room");
    expect(screens.current().newest).toBe("companion.room");
    screens.open("full.reader");
    screens.open("main.b");
    expect(screens.current().newest).toBe("main.b");
    browser.travel(-1);
    expect(screens.current().newest).toBe("main.b");
  });
});
