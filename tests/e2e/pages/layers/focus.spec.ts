// Where the keyboard is after every change, and what Escape closes.
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD, PHONE, setWindow } from "../../support/windows.ts";
import {
  expectSeen,
  headingOf,
  holdBack,
  openPage,
  press,
  screenOf,
  settle,
  writeAddress,
} from "./layers.ts";

test("the heading of the app's first screen has the focus, and of a new one", async ({ page }) => {
  await openPage(page);
  await expect(headingOf(page, "main.shelf")).toBeFocused();
  await press(page, "open main.a");
  await expect(headingOf(page, "main.a")).toBeFocused();
});

test("of two screens that load at once, the upper one gets the focus, whichever comes first", async ({
  page,
}) => {
  // The file of the lower screen comes last, when the upper one has the focus already.
  await page.route("**/late-screen-*.js", async (route) => {
    await expect(headingOf(page, "main.a")).toBeFocused();
    await route.continue();
  });
  await openPage(page, { at: "#companion.late/main.a", shape: OPEN_FOLD });
  await expect(screenOf(page, "companion.late")).toContainText("here now");
  await expect(headingOf(page, "main.a")).toBeFocused();
});

test("a new screen gets the focus also when it lies beside or below the top one", async ({
  page,
}) => {
  await openPage(page, { shape: OPEN_FOLD });
  await press(page, "open main.a");
  await press(page, "open companion.room");
  await expect(headingOf(page, "companion.room")).toBeFocused();
});

test("a slow screen that replaces the heading with the focus takes it, although another is newer", async ({
  page,
}) => {
  const letGo = await holdBack(page, "**/late-screen-*.js");
  await openPage(page, { at: "#companion.late/main.a", shape: OPEN_FOLD });
  // Until the screen is there, its heading says that it opens. Its X rests: another screen is on top.
  await expect(headingOf(page, "companion.late")).toBeVisible();
  await headingOf(page, "companion.late").focus();
  letGo();
  await expect(headingOf(page, "companion.late")).toHaveText("companion.late");
  await expect(headingOf(page, "companion.late")).toBeFocused();
});

test.describe("the focus returns to the button that opened the screen", () => {
  for (const way of ["Close", "Back", "Escape"] as const) {
    test(`after ${way}`, async ({ page }) => {
      await openPage(page);
      await press(page, "open main.a");
      await expect(headingOf(page, "main.a")).toBeFocused();
      if (way === "Close") await press(page, "Close");
      else if (way === "Back") await page.goBack();
      else await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "open main.a" })).toBeFocused();
    });
  }

  test("beside a sheet on two pages", async ({ page }) => {
    await openPage(page, { shape: OPEN_FOLD });
    await press(page, "open full.reader");
    await press(page, "open sheet.menu");
    await press(page, "Close");
    await expect(
      screenOf(page, "full.reader").getByRole("button", { name: "open sheet.menu" }),
    ).toBeFocused();
  });

  test("on the left page, although the uncovered screen on the right lies higher", async ({
    page,
  }) => {
    await openPage(page, { at: "#companion.room/main.a", shape: OPEN_FOLD });
    await press(page, "open sheet.menu", "companion.room");
    await expect(headingOf(page, "sheet.menu")).toBeFocused();
    await press(page, "Close");
    await expect(
      screenOf(page, "companion.room").getByRole("button", { name: "open sheet.menu" }),
    ).toBeFocused();
  });
});

test("without a button that opened it, the heading below gets the focus", async ({ page }) => {
  await openPage(page, { at: "#main.a" });
  await press(page, "Close");
  await expect(headingOf(page, "main.shelf")).toBeFocused();
});

test("of two screens that were never used, the upper one gets the focus", async ({ page }) => {
  await openPage(page, { at: "#companion.room/main.a/sheet.menu", shape: OPEN_FOLD });
  await expect(headingOf(page, "sheet.menu")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(headingOf(page, "main.a")).toBeFocused();
});

test("the focus returns to the opener also when the other page was used in between", async ({
  page,
}) => {
  // The heading of "main.a" has the focus first, then the left page, then the button on "main.a".
  await openPage(page, { at: "#companion.room/main.a", shape: OPEN_FOLD });
  await screenOf(page, "companion.room").getByRole("button", { name: "open main.b" }).focus();
  await press(page, "open sheet.menu", "main.a");
  await expect(headingOf(page, "sheet.menu")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    screenOf(page, "main.a").getByRole("button", { name: "open sheet.menu" }),
  ).toBeFocused();
});

test("a reader who has tapped beside everything does not get the focus back from a small change", async ({
  page,
}) => {
  await openPage(page);
  await headingOf(page, "main.shelf").blur();
  await setWindow(page, { ...PHONE, width: 430 });
  await expect(screenOf(page, "main.shelf")).toHaveCSS("width", "430px");
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test("a screen that comes to the top again gets the focus where it had it", async ({ page }) => {
  await openPage(page);
  await press(page, "open main.a");
  await press(page, "open main.b");
  await press(page, "open main.a");
  await expect(screenOf(page, "main.a").getByRole("button", { name: "open main.b" })).toBeFocused();
});

test("a screen that Escape or Close uncovers stays where the reader has scrolled it", async ({
  page,
}) => {
  await openPage(page, { at: "#main.long" });
  const content = screenOf(page, "main.long").locator(".screen-content");
  await content.evaluate((element) => {
    element.scrollTop = 600;
  });
  // Opened without a button of the screen, so its heading, far above, is the only thing that can get the focus.
  await writeAddress(page, "#main.long/sheet.menu");
  await expect(headingOf(page, "sheet.menu")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(headingOf(page, "main.long")).toBeFocused();
  expect(await content.evaluate(({ scrollTop }) => scrollTop)).toBe(600);
});

test.describe("Escape", () => {
  test("closes one screen, the top one, however long the key is held", async ({ page }) => {
    await openPage(page);
    // "main.a" was drawn first and lies on top: its answer to the key comes before that of the screen below it.
    for (const name of ["main.a", "main.b", "main.a"]) await press(page, `open ${name}`);
    await page.keyboard.down("Escape");
    await page.keyboard.down("Escape");
    await page.keyboard.up("Escape");
    await settle(page);
    await expectSeen(page, ["main.b"], "#main.b");
  });

  test("that ends the choice of a word on an Asian keyboard closes nothing", async ({ page }) => {
    await openPage(page, { at: "#main.a" });
    await headingOf(page, "main.a").dispatchEvent("keydown", { key: "Escape", isComposing: true });
    await expectSeen(page, ["main.a"], "#main.a");
  });

  test("leaves a home screen where it is", async ({ page }) => {
    await openPage(page);
    await page.keyboard.press("Escape");
    await expectSeen(page, ["main.shelf"], "");
  });

  test("does nothing on a screen without Close", async ({ page }) => {
    await openPage(page, { at: "#main.a/main.own-way-out" });
    const screen = screenOf(page, "main.own-way-out");
    await expect(screen).toContainText("start");
    await expect(screen.getByRole("button", { name: "Close" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expectSeen(page, ["main.own-way-out"], "#main.a/main.own-way-out");
  });

  test("used by something inside a screen does not close it", async ({ page }) => {
    await openPage(page, { at: "#main.keys" });
    await page.getByRole("textbox").focus();
    await page.keyboard.press("Escape");
    await expect(page.getByText("menu", { exact: true })).toHaveCount(0);
    await expectSeen(page, ["main.keys"], "#main.keys");
    await page.keyboard.press("Escape");
    await expectSeen(page, ["main.shelf"], "");
  });
});

test("the focus stays in the window when a Fold closes over the page that had it", async ({
  page,
}) => {
  await openPage(page, { at: "#companion.room/main.a", shape: OPEN_FOLD });
  await screenOf(page, "companion.room").getByRole("button", { name: "open main.b" }).focus();
  await setWindow(page, PHONE);
  await expect(headingOf(page, "main.a")).toBeFocused();
});
