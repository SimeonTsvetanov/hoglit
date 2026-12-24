// The quiet line about a new version, over made-up screens. How the version itself changes:
// tests/e2e/shipped/new-version.spec.ts.
import type { Page } from "@playwright/test";
import { runChecks } from "../../matrix/run-checks.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { DRAWING_CHECKS, loadBrowserChecks } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD } from "../../support/windows.ts";
import {
  expectSeen,
  headingOf,
  openBookAndSheet,
  openPage,
  press,
  reachOf,
  screenOf,
} from "./layers.ts";

/** The second of the two quiet notes; the first one tells of a missing book. */
const line = (page: Page) => page.getByRole("status").last();

/** A new version is on the device. */
const arrive = (page: Page): Promise<boolean> =>
  page.evaluate(() => dispatchEvent(new Event("new-version")));

/** It waits no longer, and the page is not loaded again: a release that was put back can do this. */
const goAway = (page: Page): Promise<boolean> =>
  page.evaluate(() => dispatchEvent(new Event("no-new-version")));

test("says it with one button, and leaves the focus where it is", async ({ page }) => {
  await openPage(page, { at: "#main.a" });
  await expect(line(page)).toBeEmpty();
  await arrive(page);
  await expect(line(page).getByRole("paragraph")).toHaveText(["A new version is ready"]);
  await expect(line(page).getByRole("button")).toHaveText(["Update"]);
  await expect(headingOf(page, "main.a")).toBeFocused();
  const button = line(page).getByRole("button");
  await button.press("Enter");
  await expect(page).toHaveTitle("The new version is used");
  await expect(button).toHaveText("Opening…"); // the browser takes a second for the change
  await expect(button).toBeFocused();
});

test("when the tapped version goes, the focus is in a screen, and the next one waits for a tap of its own", async ({
  page,
}) => {
  await openPage(page, { at: "#main.a" });
  await arrive(page);
  const button = line(page).getByRole("button");
  await button.press("Enter");
  await expect(button).toHaveText("Opening…");
  await goAway(page);
  await expect(line(page)).toBeEmpty();
  await expect(headingOf(page, "main.a")).toBeFocused();
  await arrive(page);
  await expect(button).toHaveText("Update");
  await button.press("Enter");
  await expect(button).toHaveText("Opening…");
  await arrive(page); // a third version takes the place of the tapped one at once
  await expect(button).toHaveText("Update");
  await expect(button).toBeFocused();
});

test("covers nothing: the screens make room", async ({ page }) => {
  await openPage(page);
  await arrive(page);
  const [bottom, top] = await Promise.all([
    line(page).evaluate((element) => element.getBoundingClientRect().bottom),
    screenOf(page, "main.shelf").evaluate((element) => element.getBoundingClientRect().top),
  ]);
  expect(bottom).toBeGreaterThan(44);
  expect(top).toBe(bottom);
});

test("is not there over a book, also under a sheet, and comes when the book closes", async ({
  page,
}) => {
  await openBookAndSheet(page, { shape: OPEN_FOLD });
  await arrive(page);
  await expect(line(page)).toBeEmpty();
  await page.keyboard.press("Escape");
  await expectSeen(page, ["full.reader"], "#full.reader");
  await expect(line(page)).toBeEmpty();
  await page.keyboard.press("Escape");
  await expect(line(page)).toContainText("A new version is ready");
  await press(page, "read b2");
  await expect(line(page)).toBeEmpty();
});

test("cannot be used while an alert asks", async ({ page }) => {
  await openPage(page, { at: "#alert.ask" });
  await arrive(page);
  await expect(line(page)).toContainText("A new version is ready");
  await expect(line(page)).toHaveAttribute("inert");
});

test("stands on the right one of two pages, beside the hinge", async ({ page }) => {
  await openPage(page, { shape: OPEN_FOLD });
  await arrive(page);
  expect(await reachOf(line(page))).toEqual([430, 841]);
});

test.describe("in Bulgarian", () => {
  test.use({ locale: "bg-BG" });

  test("passes the screen checks, also with large letters on the smallest phone", async ({
    page,
  }) => {
    await openPage(page, { shape: SMALLEST_WINDOW.shape });
    await arrive(page);
    await expect(line(page)).toHaveText("Има нова версияОбнови");
    await loadBrowserChecks(page);
    for (const size of [115, 200, 100]) {
      await setTextSize(page, size);
      await runChecks(DRAWING_CHECKS, line(page), `text at ${String(size)} %`);
    }
    // The checks ask for 44 px only of a main action, and this is a plain button.
    const height = await line(page)
      .getByRole("button")
      .evaluate((element) => element.getBoundingClientRect().height);
    expect(height).toBeGreaterThanOrEqual(44);
  });
});
