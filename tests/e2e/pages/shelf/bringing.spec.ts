// The window in which the hedgehog brings a book: with a rope or a rod, over the shelf, and in nobody's way.
import type { Locator, Page } from "@playwright/test";
import { answersOn, letter, pick, sample } from "../../support/given-files.ts";
import { BRINGING, expect, test } from "../../support/test.ts";
import { openShelf } from "./shelf.ts";

const cardOf = (page: Page): Locator => page.locator(BRINGING);
const lineOn = (shelf: Locator): Locator => shelf.locator(".library-adding");

/** Lets what comes by chance be the same each time: from 0, the rope with the first voice, to 5, the rod with the third. */
const choose = (page: Page, one: number): Promise<unknown> =>
  page.addInitScript((chance) => {
    Math.random = () => chance;
  }, one / 6);

/** Opens the shelf on which no book gets any further until {@link release}. */
async function openHeld(page: Page): Promise<Locator> {
  await page.removeLocatorHandler(cardOf(page)); // here it is what the test is about
  const shelf = await openShelf(page);
  await page.evaluate(() => {
    window.shelfPage.holdImport();
  });
  return shelf;
}

const release = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.shelfPage.releaseImport();
  });

test("it brings the book, shows it and leaves by itself", async ({ page }) => {
  await choose(page, 0);
  const shelf = await openHeld(page);
  await pick(page, [sample("alice")]);
  const card = cardOf(page);
  await expect(card).toBeFocused();
  await expect(card).toHaveAccessibleName("The hedgehog brings the book");
  await expect(card.getByRole("status")).toContainText("Heave…");
  await expect(card.locator(".bringing-percent")).toHaveText("0%");
  await expect(card.locator('[data-moves="cargo"]')).toContainText("Alice's");
  await expect(card.getByText("Please wait, the book is loading…")).toBeVisible();

  await release(page);
  await expect(card.getByRole("status")).toHaveText("All yours!");
  await expect(card.locator(".bringing-percent")).toHaveText("100%");
  await expect(card.locator('[data-moves="held"]')).toBeVisible();
  await expect(card).toHaveCount(0);
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
});

for (const [one, waits, bites, there] of [
  [1, "Shhh…", "A bite!", "Catch of the day!"],
  [3, "Quiet, you'll scare it off!", "Whoa, it's pulling!", "Look what I caught!"],
  [5, "Fishing…", "It's biting!", "Got it!"],
] as const) {
  test(`with the rod it says "${waits}" and "${there}"`, async ({ page }) => {
    await choose(page, one);
    await openHeld(page);
    await pick(page, [sample("walden-economy")]);
    const says = cardOf(page).getByRole("status");
    await expect(says).toHaveText(waits);
    const percent = cardOf(page).locator(".bringing-percent");
    await expect(percent).toHaveText("0%");
    await release(page);
    await expect(says).toHaveText(bites);
    await expect(says).toHaveText(there);
    await expect(percent).toHaveText("100%");
  });
}

test("a tap beside it puts it away, the book goes on, and the hedgehog on the line brings it back", async ({
  page,
}) => {
  const shelf = await openHeld(page);
  await pick(page, [sample("walden-economy"), sample("alice")]);
  await expect(cardOf(page).locator(".bringing-count")).toHaveText("1 of 2");
  await expect(cardOf(page).getByText("Please wait, the books are loading…")).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(cardOf(page)).toHaveCount(0);

  // The first book is there, and the second one waits: a part of the way is done.
  await page.waitForFunction(() => window.shelfPage.isHeld()); // or on a slow computer it would be held again before it has got there
  await page.evaluate(() => {
    window.shelfPage.letOneThrough();
  });
  await expect(lineOn(shelf)).toContainText("Adding 2 of 2");
  await expect(lineOn(shelf)).toContainText(/\b[1-9]\d?%/);
  await lineOn(shelf).getByRole("button", { name: "Watch the book come in" }).click();
  await expect(cardOf(page).locator(".bringing-count")).toHaveText("2 of 2");

  await page.keyboard.press("Escape");
  await expect(cardOf(page)).toHaveCount(0);
  await release(page);
  await expect(shelf.locator("[data-book]")).toHaveCount(2);
  await expect(cardOf(page)).toHaveCount(0);
});

test("when no book comes of it, it leaves at once, and the card says why", async ({ page }) => {
  const shelf = await openHeld(page);
  await page.evaluate(() => {
    Blob.prototype.arrayBuffer = async function (this: Blob) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return new Response(this).arrayBuffer();
    };
  });
  await pick(page, [letter()]);
  await expect(cardOf(page)).toBeVisible();
  await expect(answersOn(shelf)).toHaveCount(1);
  await expect(cardOf(page)).toHaveCount(0);
});

test("after a reload nothing is on its way, and it is not there", async ({ page }) => {
  const shelf = await openHeld(page);
  // Both at once: as soon as the app sees such an address it goes back, and that would end the reload.
  await Promise.all([
    page.waitForEvent("load"),
    page.evaluate(() => {
      history.pushState(history.state, "", "/shelf/#main.shelf/alert.bringing");
      location.reload();
    }),
  ]);
  await expect(shelf).toBeVisible();
  await expect(shelf).not.toHaveAttribute("inert");
  await expect(page).not.toHaveURL(/bringing/);
});

test("with less motion it is a picture that stands still, and it leaves as well", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await choose(page, 4);
  const shelf = await openHeld(page);
  await pick(page, [sample("alice")]);
  const card = cardOf(page);
  await expect(card.getByRole("status")).toHaveText("Pulling…");
  const drawn = () =>
    card
      .locator("[data-moves]")
      .evaluateAll((parts) =>
        parts.map((one) => [one.getAttribute("transform"), one.getAttribute("d")]),
      );
  const before = await drawn();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300)));
  expect(await drawn()).toEqual(before);
  await release(page);
  await expect(card.getByRole("status")).toHaveText("Done!");
  await expect(card).toHaveCount(0);
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
});
