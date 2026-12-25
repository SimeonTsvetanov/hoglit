// The alert, the top layer: what Back and Escape close, where the keyboard is, and how it is drawn. No alert ships yet, so
// the screen checks of the matrix run here on made-up ones; those of the app join the matrix by themselves.
import type { Page } from "@playwright/test";
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { runChecks } from "../../matrix/run-checks.ts";
import { setTextSize, SMALLEST_WINDOW } from "../../matrix/open-screen.ts";
import { DRAWING_CHECKS, loadBrowserChecks, SCREEN_CHECKS } from "../../matrix/screen-checks.ts";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, TEST_WINDOWS } from "../../support/windows.ts";
import {
  expectSeen,
  brightnessOf,
  headingOf,
  openBookAndSheet,
  openPage,
  press,
  putOnLook,
  reachOf,
  screenOf,
  seenScreens,
  settle,
} from "./layers.ts";

const buttonOf = (page: Page, alert: string, name: string) =>
  screenOf(page, alert).getByRole("button", { name, exact: true });

/** AC-20: what is open before each press, from the top down, and the address that belongs to it. */
const LAYERS = [
  { layer: "an alert", top: "alert.ask", address: "#full.reader/sheet.menu/alert.ask" },
  { layer: "a sheet", top: "sheet.menu", address: "#full.reader/sheet.menu" },
  { layer: "a full screen", top: "full.reader", address: "#full.reader" },
  { layer: "the library", top: "main.shelf", address: "" },
] as const;

for (const way of ["Back", "Escape"] as const) {
  test.describe(way, () => {
    for (const [index, { layer, top, address }] of LAYERS.entries()) {
      const next = LAYERS[index + 1];
      const does = next === undefined ? "closes nothing more" : `closes it and shows ${next.layer}`;
      test(`over ${layer}: ${does}`, async ({ page }) => {
        await page.goto("/window/"); // the page before the app, to which Back leads from the library
        await openPage(page);
        for (const step of ["read a1", "open sheet.menu", "open alert.ask"].slice(0, 3 - index)) {
          await press(page, step);
        }
        await expectSeen(page, [top], address);
        if (way === "Back") await page.goBack();
        else await page.keyboard.press("Escape");
        if (next !== undefined) await expectSeen(page, [next.top], next.address);
        else if (way === "Back") expect(new URL(page.url()).pathname).toBe("/window/");
        else await expectSeen(page, [top], address);
      });
    }
  });
}

test("a reload keeps an alert, and Back still closes only that", async ({ page }) => {
  await openPage(page);
  await press(page, "read a1");
  await press(page, "open alert.ask");
  await page.reload();
  await expectSeen(page, ["alert.ask"], "#full.reader/alert.ask");
  await page.goBack();
  await expectSeen(page, ["full.reader"], "#full.reader");
});

test("a screen reader hears that it is an alert, its question and what follows from it", async ({
  page,
}) => {
  await openPage(page, { at: "#alert.ask" });
  const alert = page.getByRole("alertdialog", { name: "alert.ask" });
  await expect(alert).toHaveAccessibleDescription("What was read stays.");
  await expect(alert).toHaveAttribute("aria-modal", "true");
});

test.describe("the focus", () => {
  test("begins on the button that changes nothing, and goes back to the one that asked", async ({
    page,
  }) => {
    await openPage(page);
    await press(page, "open alert.ask");
    await expect(buttonOf(page, "alert.ask", "Cancel")).toBeFocused();
    await page.keyboard.press("Enter");
    await expectSeen(page, ["main.shelf"], "");
    await expect(page.getByRole("button", { name: "open alert.ask" })).toBeFocused();
  });

  test("reaches nothing beside the alert: not the other page, and no note", async ({ page }) => {
    // One note is about a failure of the start, the other about a book: an old address gives one to the second alert.
    const at = "?failures=RECORD_NEWER#companion.room/alert.ask/alert.tell:a1";
    await openPage(page, { at, shape: OPEN_FOLD });
    await expect(page.locator("[data-note]")).toHaveCount(2);
    await expect(buttonOf(page, "alert.ask", "Cancel")).toBeFocused();
    const reached = new Set<string>();
    for (let tab = 0; tab < 12; tab += 1) {
      await page.keyboard.press("Tab");
      reached.add(
        await page.evaluate(() => {
          const holder = document.activeElement;
          return holder === document.body ? "the browser" : (holder?.textContent ?? "nothing");
        }),
      );
    }
    reached.delete("the browser");
    expect([...reached].toSorted()).toEqual(["Cancel", "Remove"]);
  });
});

test("the answer opens a screen, and Back from there does not lead to the alert", async ({
  page,
}) => {
  await openPage(page);
  await press(page, "open alert.ask");
  await press(page, "Remove");
  await settle(page);
  await expectSeen(page, ["main.a"], "#main.a");
  await page.goBack();
  await expectSeen(page, ["main.shelf"], "");
});

test("what the answer does comes after the alert has closed, so it can open the same one again", async ({
  page,
}) => {
  await openPage(page, { at: "#alert.again" });
  await press(page, "Once more");
  await settle(page);
  await expectSeen(page, ["alert.again"], "#alert.again");
});

test("an alert without a question has one button, and that closes it", async ({ page }) => {
  await openPage(page, { at: "#alert.tell" });
  await expect(screenOf(page, "alert.tell").getByRole("button")).toHaveText(["Close"]);
  await press(page, "Close");
  await expectSeen(page, ["main.shelf"], "");
});

test("an alert that did not open can be read and closed like any screen", async ({ page }) => {
  page.removeAllListeners("console"); // the browser and React write there what did not load
  page.removeAllListeners("pageerror");
  await page.route("**/late-screen-*.js", (route) => route.abort());
  await openPage(page, { at: "#alert.late" });
  await expect(headingOf(page, "alert.late")).toHaveText("Something is missing");
  await loadBrowserChecks(page);
  await runChecks(DRAWING_CHECKS, screenOf(page, "alert.late"), "did not open");
  await press(page, "Close");
  await expectSeen(page, ["main.shelf"], "");
});

test("on two pages it stands on the right one, and no screen moves", async ({ page }) => {
  await openBookAndSheet(page, { shape: OPEN_FOLD });
  const before = await reachOf(screenOf(page, "full.reader"));
  await press(page, "open alert.ask");
  const [left, right] = await reachOf(page.getByRole("alertdialog"));
  expect(left).toBeGreaterThanOrEqual(430);
  expect(right).toBeLessThanOrEqual(841);
  expect(await reachOf(screenOf(page, "full.reader"))).toEqual(before);
  await expect(seenScreens(page)).toHaveCount(1);
});

for (const look of LOOKS) {
  test(`${look}: it shades everything beside its panel, both pages, the hinge and a note`, async ({
    page,
  }) => {
    await openBookAndSheet(page, { at: "?failures=RECORD_NEWER", shape: OPEN_FOLD });
    await putOnLook(page, look);
    const beside = [
      { x: 8, y: 640 }, // the left page
      { x: 420, y: 640 }, // the hinge
      { x: 636, y: 668 }, // the right page, below the panel
      { x: 636, y: 4 }, // the note, above its text
    ];
    const before = await brightnessOf(page, beside);
    await press(page, "open alert.ask");
    await expect(buttonOf(page, "alert.ask", "Cancel")).toBeFocused();
    for (const [index, brightness] of (await brightnessOf(page, beside)).entries()) {
      // The blur mixes a letter with the page around it, so the lightest place before is the measure.
      expect(brightness, JSON.stringify(beside[index])).toBeLessThan(0.8 * Math.max(...before));
    }
  });
}

test("the buttons are equally wide, beside each other or below", async ({ page }) => {
  await openPage(page, { at: "#alert.ask" });
  const boxes = () =>
    screenOf(page, "alert.ask")
      .getByRole("button")
      .evaluateAll((all) =>
        all
          .map((one) => one.getBoundingClientRect())
          // The browser works in parts of a pixel, and two halves of an odd one differ.
          .map(({ width, top }) => ({ width: Math.round(width * 100), top: Math.round(top) })),
      );
  const [cancel, remove] = await boxes();
  expect(cancel).toEqual(remove);
  await setTextSize(page, 200);
  const [above, below] = await boxes();
  expect(above?.width).toBe(below?.width);
  expect(above?.top).toBeLessThan(below?.top ?? 0);
});

for (const alert of ["alert.ask", "alert.long"]) {
  for (const window of TEST_WINDOWS) {
    test(`${alert} passes the screen checks on the window: ${window.name}`, async ({ page }) => {
      await openPage(page, { at: `#main.a/${alert}`, shape: window.shape });
      const screen = screenOf(page, alert);
      // Before the first picture: one that is taken while the alert appears can stay the picture of the window for a while.
      await expect(screen.getByRole("alertdialog")).toHaveCSS("opacity", "1");
      await screen
        .getByRole("alertdialog")
        .evaluate((panel) => Promise.all(panel.getAnimations().map(({ finished }) => finished)));
      await loadBrowserChecks(page);
      for (const size of window === SMALLEST_WINDOW ? [115, 200, 100] : [100]) {
        await setTextSize(page, size);
        await runChecks(DRAWING_CHECKS, screen, `text at ${String(size)} %`);
      }
      const { rest, focusRing, textSize, keyboard } = SCREEN_CHECKS;
      await runChecks({ rest, focusRing, textSize, keyboard }, screen, "in use");
    });
  }
}
