// The way through a comic: one page or two, forward and back, and what is there when a page is not (docs/SPEC.md AC-59).
import { expect, test } from "../../support/test.ts";
import { makeComic, namesOn, openComic, seenOn, turnOn } from "./comics.ts";

const PHONE = { width: 400, height: 800 };

test.use({ viewport: PHONE });

test("a page stands whole in the middle of the window", async ({ page }) => {
  await openComic(page);
  expect(await seenOn(page)).toEqual([
    { name: "1 / 7", left: 0, top: 100, width: 400, height: 600 },
  ]);
});

test("turns page by page, says where it is, and stays at both ends", async ({ page }) => {
  await openComic(page, { pageCount: 3 });
  expect(await turnOn(page, "back")).toEqual(["1 of 3"]);
  expect(await turnOn(page, "forward", 3)).toEqual([
    "2 of 3",
    "3 of 3, the end",
    "3 of 3, the end",
  ]);
  expect(await namesOn(page)).toEqual(["3 / 3"]);
  expect(await turnOn(page, "back")).toEqual(["2 of 3"]);
});

test("turns that are asked for at once all count", async ({ page }) => {
  await openComic(page);
  await page.evaluate(() => Promise.all([1, 2, 3].map(() => window.fixedPages.turn("forward"))));
  expect(await namesOn(page)).toEqual(["4 / 7"]);
});

test("opens at a page, and goes to one", async ({ page }) => {
  await openComic(page, {}, { page: 4 });
  expect(await namesOn(page)).toEqual(["5 / 7"]);
  const shown = await page.evaluate(() => window.fixedPages.goTo(1));
  expect(shown.page).toEqual({ number: 2, last: 2, count: 7 });
  expect(await namesOn(page)).toEqual(["2 / 7"]);
  expect((await page.evaluate(() => window.fixedPages.goTo(99))).page?.number).toBe(7); // a file that has become shorter
});

test("a page slides in, and can be turned on at once", async ({ page }) => {
  await openComic(page, {}, { slideMs: 300 });
  expect(await turnOn(page, "forward", 2)).toEqual(["2 of 7", "3 of 7"]);
  await expect.poll(() => seenOn(page)).toMatchObject([{ name: "3 / 7", left: 0 }]);
});

test.describe("in a wide window", () => {
  test.use({ viewport: { width: 1200, height: 800 } });

  test("two pages touch each other, and the cover stands alone", async ({ page }) => {
    await openComic(page, { pageCount: 6 }, { columns: 2 });
    expect(await namesOn(page)).toEqual(["1 / 6"]);
    expect(await turnOn(page, "forward")).toEqual(["2 of 6"]);
    const [left, right] = await seenOn(page);
    expect([left?.name, right?.name]).toEqual(["2 / 6", "3 / 6"]);
    expect((left?.left ?? 0) + (left?.width ?? 0)).toBe(600);
    expect(right?.left).toBe(600);
    expect(await turnOn(page, "forward", 2)).toEqual(["4 of 6", "6 of 6, the end"]);
    expect(await namesOn(page)).toEqual(["6 / 6"]);
  });

  test("a manga has its first page on the right, and the next ones come from the left", async ({
    page,
  }) => {
    await openComic(page, { isManga: true }, { columns: 2 });
    await turnOn(page, "forward");
    expect(await namesOn(page)).toEqual(["3 / 7", "2 / 7"]);
    // What is drawn before anybody turns there lies on the side from which it will come.
    const next = page.getByAltText("4 / 7", { exact: true });
    await expect.poll(async () => (await next.boundingBox())?.x ?? 0).toBeLessThan(0);
  });

  test("another number of pages side by side keeps the place", async ({ page }) => {
    await openComic(page, {}, { columns: 2, page: 4 });
    expect(await namesOn(page)).toEqual(["4 / 7", "5 / 7"]);
    await page.evaluate(() => window.fixedPages.wear({ columns: 1 }));
    expect(await namesOn(page)).toEqual(["5 / 7"]);
  });
});

test("fills a window that has changed its size", async ({ page }) => {
  await openComic(page);
  await turnOn(page, "forward");
  await page.setViewportSize({ width: 800, height: 600 });
  await expect
    .poll(() => seenOn(page))
    .toEqual([{ name: "2 / 7", left: 200, top: 0, width: 400, height: 600 }]);
});

test("a damaged page leaves its number, and the others can be read", async ({ page }) => {
  await openComic(page, { pageCount: 3, damaged: 2 });
  await turnOn(page, "forward");
  await expect.poll(() => page.evaluate(() => window.fixedPages.text())).toContain("2 / 3");
  expect(await turnOn(page, "forward")).toEqual(["3 of 3, the end"]);
  expect(await namesOn(page)).toEqual(["3 / 3"]);
});

test("a file out of reach says so, keeps the page that is there, and goes on when it is back", async ({
  page,
}) => {
  await openComic(page);
  await page.evaluate(() => {
    window.fixedPages.setFileGone(true);
  });
  expect(await page.evaluate(() => window.fixedPages.tryToGo(5))).toBe("STORAGE_BLOCKED");
  expect(await namesOn(page)).toEqual(["1 / 7"]);
  await page.evaluate(() => {
    window.fixedPages.setFileGone(false);
  });
  await page.evaluate(() => window.fixedPages.goTo(5));
  expect(await namesOn(page)).toEqual(["6 / 7"]);
});

test("is closed twice, and leaves nothing behind", async ({ page }) => {
  await page.goto("/fixed/");
  const isEmpty = await page.evaluate(async (comic) => {
    await window.fixedPages.open({ comic });
    window.fixedPages.close();
    window.fixedPages.close();
    return window.fixedPages.isEmpty();
  }, makeComic());
  expect(isEmpty).toBe(true);
});

test("only the pages near by are in memory, and none when the comic is closed", async ({
  page,
}) => {
  await openComic(page, { pageCount: 9 });
  await turnOn(page, "forward", 6);
  const count = () => page.evaluate(() => window.fixedPages.addresses.size);
  await expect.poll(count).toBe(3);
  await page.evaluate(() => {
    window.fixedPages.close();
  });
  await expect.poll(count).toBe(0);
});

test("knows the bookmark on the page that is seen", async ({ page }) => {
  await openComic(page);
  const seen = await page.evaluate(async () => {
    const pages = window.fixedPages.openedPages();
    const { place } = await window.fixedPages.goTo(2);
    pages.mark([{ id: "ribbon", from: place, to: place }]);
    const there = pages.seenMarks();
    await window.fixedPages.turn("forward");
    return [there, pages.seenMarks()];
  });
  expect(seen).toEqual([["ribbon"], []]);
});
