// One page or two, and what happens to an open screen when the window changes. The rule itself is tested in Node, in
// app/src/shell/panes/pages.test.ts.
import type { Locator, Page } from "@playwright/test";
import { LOOKS } from "../../../../app/src/shell/look/index.ts";
import { expect, test } from "../../support/test.ts";
import { FOLD_ON_TABLE, OPEN_FOLD, PHONE, setWindow, TEST_WINDOWS } from "../../support/windows.ts";
import {
  brightnessOf,
  expectSeen,
  headingOf,
  holdBack,
  openPage,
  press,
  putOnLook,
  reachOf,
  screenOf,
} from "./layers.ts";

for (const { name, shape, pageCount } of TEST_WINDOWS) {
  test(`${name}: pages of the right number, inside the window`, async ({ page }) => {
    await openPage(page, { at: "#companion.room/main.a", shape });
    await expect(page.locator("main")).toHaveAttribute("data-pages", String(pageCount));
    await expectSeen(
      page,
      pageCount === 1 ? ["main.a"] : ["companion.room", "main.a"],
      "#companion.room/main.a",
    );
    const [left, right] = await reachOf(screenOf(page, "main.a"));
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(shape.width);
  });
}

for (const look of LOOKS) {
  test(`${look}: two pages lie on one ground, without an edge in the middle`, async ({ page }) => {
    await openPage(page, {
      shape: { width: 1280, height: 800, hinge: undefined, posture: "flat" },
    });
    await putOnLook(page, look);
    for (const y of [40, 200, 360, 700]) {
      const [left = 0, right = 0] = await brightnessOf(page, [
        { x: 639, y },
        { x: 641, y },
      ]);
      // Of 765. Two neighbours in a soft light differ by a step or two.
      expect(Math.abs(left - right), `at the height ${String(y)}`).toBeLessThan(8);
    }
  });
}

test("nothing lies on the hinge: neither a page nor a note of the start", async ({ page }) => {
  await openPage(page, { at: "?failures=RECORD_NEWER#companion.room/main.a", shape: OPEN_FOLD });
  await expect(page.getByRole("alert")).toContainText("newer version");
  expect(await reachOf(screenOf(page, "companion.room"))).toEqual([0, 410]);
  expect(await reachOf(screenOf(page, "main.a"))).toEqual([430, 841]);
  expect(await reachOf(page.getByRole("alert"))).toEqual([430, 841]);
});

/** Gives the window a camera or a rounded corner at every edge. */
async function coverEdges(page: Page): Promise<void> {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 50, left: 60, right: 70, bottom: 40 },
  });
}

const boxOf = async (element: Locator) =>
  element.evaluate((one) => {
    const { left, right, top } = one.getBoundingClientRect();
    return { left, right, top };
  });

test("a camera or a rounded corner covers nothing, and between two pages no room is lost", async ({
  page,
}) => {
  await openPage(page, { at: "#companion.room/main.a", shape: OPEN_FOLD });
  await coverEdges(page);
  // 16 above the heading, --space-4, and beside it the X with its 44 and a gap of 16.
  await expect
    .poll(() => boxOf(headingOf(page, "companion.room")))
    .toEqual({ left: 60, right: 326, top: 66 });
  await expect
    .poll(() => boxOf(headingOf(page, "main.a")))
    .toEqual({ left: 454, right: 711, top: 66 });
  const close = screenOf(page, "main.a").getByRole("button", { name: "Close" });
  expect(await close.evaluate((button) => button.getBoundingClientRect().bottom)).toBeLessThan(
    673 - 40,
  );
});

test("nor does it cover a note of the start, and the screen below keeps away from it no second time", async ({
  page,
}) => {
  const at = "?failures=RECORD_NEWER#main.a";
  await openPage(page, { at, shape: { ...PHONE, width: 800, height: 480 } });
  await coverEdges(page);
  const note = page.getByRole("alert");
  await expect.poll(() => boxOf(note)).toEqual({ left: 60, right: 730, top: 50 });
  const bottom = await note.evaluate((one) => one.getBoundingClientRect().bottom);
  expect((await boxOf(headingOf(page, "main.a"))).top).toBe(bottom + 16);
  // On two pages it stands on the right one, where nothing covers its left side.
  await setWindow(page, OPEN_FOLD);
  await expect.poll(() => boxOf(note)).toEqual({ left: 430, right: 771, top: 50 });
});

test("Close stays in sight below a long content", async ({ page }) => {
  await openPage(page, { at: "#main.long" });
  await expect(page.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("line 59")).not.toBeInViewport();
});

test("a Fold that opens and closes keeps the screen, its scrolling, its focus and what was written", async ({
  page,
}) => {
  await openPage(page, { at: "#main.long" });
  const field = page.getByRole("textbox");
  await field.fill("half a sentence");
  const content = screenOf(page, "main.long").locator(".screen-content");
  await content.evaluate((element) => {
    element.dataset["same"] = "yes";
    element.scrollTop = 600;
  });
  for (const shape of [OPEN_FOLD, FOLD_ON_TABLE, PHONE]) {
    await setWindow(page, shape);
    await expect(page.locator("main")).toHaveAttribute("data-pages", shape === PHONE ? "1" : "2");
    await expect(content).toHaveAttribute("data-same", "yes");
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("half a sentence");
    expect(await content.evaluate(({ scrollTop }) => scrollTop)).toBe(600);
  }
});

test("what stood on the right page stays when a Fold closes", async ({ page }) => {
  await openPage(page, { shape: OPEN_FOLD });
  await press(page, "open main.a");
  await press(page, "open companion.room");
  await setWindow(page, PHONE);
  await expectSeen(page, ["main.a"], "#companion.room/main.a");
});

test("a screen that is still loading takes its new page when the Fold opens", async ({ page }) => {
  const letGo = await holdBack(page, "**/late-screen-*.js");
  await openPage(page, { at: "#main.late" });
  await setWindow(page, OPEN_FOLD);
  await expect(screenOf(page, "main.late")).toHaveAttribute("data-page", "right");
  letGo();
  await expect(screenOf(page, "main.late")).toContainText("here now");
  await expect(headingOf(page, "main.late")).toBeFocused();
  expect(await reachOf(screenOf(page, "main.late"))).toEqual([430, 841]);
});
