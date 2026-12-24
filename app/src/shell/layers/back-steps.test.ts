// A Back that returns to something inside the top screen, as to the page of a book before a jump.
import { expect, it, vi } from "vitest";
import { expectOpen, open, start } from "./test/open-page.ts";

/** A book that was opened from the shelf, with its contents over it. */
function openContents() {
  const page = open();
  page.screens.open("full.reader", "a1");
  page.screens.open("sheet.contents", "a1");
  return page;
}

it("goes back inside the screen first, also when a sheet closes in the same moment, and only then closes it", () => {
  const page = openContents();
  const goBack = vi.fn();
  page.screens.close("sheet.contents");
  page.screens.addStep(goBack);
  page.browser.settle();
  expectOpen(page, "full.reader:a1");
  page.browser.travel(-1);
  expect(goBack).toHaveBeenCalledOnce();
  expectOpen(page, "full.reader:a1");
  page.browser.travel(-1);
  expectOpen(page);
  expect(page.browser.hasLeft).toBe(false);
});

it("takes several steps one by one, also with a sheet that was opened in between", () => {
  const page = openContents();
  page.screens.close("sheet.contents");
  const steps: string[] = [];
  page.screens.addStep(() => steps.push("first"));
  page.screens.addStep(() => steps.push("second"));
  page.browser.settle();
  page.screens.open("sheet.contents", "a1");
  page.browser.travel(-1);
  expectOpen(page, "full.reader:a1");
  expect(steps).toEqual([]);
  page.browser.travel(-1);
  page.browser.travel(-1);
  expect(steps).toEqual(["second", "first"]);
});

it("leaves no dead Back behind when the screen is closed by its button", () => {
  const page = openContents();
  page.screens.close("sheet.contents");
  page.screens.addStep(() => undefined);
  page.screens.addStep(() => undefined);
  page.browser.settle();
  page.screens.close("full.reader");
  page.browser.settle();
  expectOpen(page);
  page.browser.travel(-1);
  expect(page.browser.hasLeft).toBe(true);
});

it("closes the screen after a reload, when nobody knows the way back any more", () => {
  const page = openContents();
  page.screens.close("sheet.contents");
  page.screens.addStep(() => undefined);
  page.browser.reload();
  const screens = start(page.browser);
  expectOpen({ ...page, screens }, "full.reader:a1");
  page.browser.travel(-1);
  expectOpen({ ...page, screens });
  page.browser.travel(-1);
  expect(page.browser.hasLeft).toBe(true);
});

it("leaves no dead Back behind when a step is dropped, also when a screen opens in the same moment", () => {
  const page = open();
  const goBack = vi.fn();
  page.screens.addStep(goBack);
  page.screens.dropStep();
  page.screens.open("full.reader", "a1");
  page.browser.settle();
  expectOpen(page, "full.reader:a1");
  page.browser.travel(-1);
  expectOpen(page);
  page.browser.travel(-1);
  expect(goBack).not.toHaveBeenCalled();
  expect(page.browser.hasLeft).toBe(true);
});

it("adds a step again while a dropped one is still on its way out", () => {
  const page = open();
  const goBack = vi.fn();
  page.screens.addStep(vi.fn());
  page.screens.dropStep();
  page.screens.addStep(goBack);
  page.browser.settle();
  page.browser.travel(-1);
  expect(goBack).toHaveBeenCalledOnce();
  page.browser.travel(-1);
  expect(page.browser.hasLeft).toBe(true);
});
