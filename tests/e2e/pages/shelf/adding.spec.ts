// Books on their way to the shelf, with the real engine and the real storage: from the file window, from a drop, and there
// again after a reload.
import { writeFile } from "node:fs/promises";
import type { Locator, TestInfo } from "@playwright/test";
import { SOUND_BOOKS } from "@app/samples";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { dropFromOutside } from "../../support/outside-drag.ts";
import { expect, test } from "../../support/test.ts";
import { answersOn, type FileToPick, letter, pick, sample } from "../../support/given-files.ts";
import { openShelf } from "./shelf.ts";

/** Writes files to the disk, because only from there can they be dropped. Returns their paths. */
const writeFiles = (files: readonly FileToPick[], testInfo: TestInfo): Promise<string[]> =>
  Promise.all(
    files.map(async ({ name, buffer }) => {
      const path = testInfo.outputPath(name);
      await writeFile(path, buffer);
      return path;
    }),
  );

/** Expects every sound sample on the shelf, each with its picture or a cover drawn from its title. */
async function expectSamples(shelf: Locator): Promise<void> {
  await expect(shelf.locator("[data-book]")).toHaveCount(SOUND_BOOKS.length);
  for (const title of ["A Child's Garden of Verses", "The Gift of the Magi"]) {
    const picture = shelf.getByRole("img", { name: title });
    await expect(picture).toBeVisible();
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
  }
  for (const title of ["Alice's Adventures", "Дворът с кестена", "Walden"]) {
    await expect(shelf.locator(".library-drawn", { hasText: title }).first()).toBeVisible();
  }
}

test("every picked sample stands on the shelf with its cover, also after a reload", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  await pick(page, SOUND_BOOKS.map(sample));
  await expect(answersOn(shelf)).toHaveCount(SOUND_BOOKS.length);
  await expect(answersOn(shelf).getByText("On your shelf")).toHaveCount(SOUND_BOOKS.length);
  await expectSamples(shelf);
  await expectSamples(await openShelf(page));
});

test("dropped books stand there too, and the window says where to let go", async ({
  page,
}, testInfo) => {
  const shelf = await openShelf(page);
  const paths = await writeFiles(SOUND_BOOKS.map(sample), testInfo);
  await page.evaluate(() => {
    document.querySelector("[popover]")?.addEventListener("toggle", ({ target }) => {
      const sign = target as HTMLElement;
      const isOpen = sign.matches(":popover-open");
      document.title = isOpen ? `${sign.innerText.trim()}, open` : `${document.title}, closed`;
    });
  });
  await dropFromOutside(page, { paths }, page.locator("main"));
  await expect(page).toHaveTitle("Drop your books here, open, closed");
  await expect(answersOn(shelf)).toHaveCount(SOUND_BOOKS.length);
  await expectSamples(shelf);
});

test("each of several files gets its own answer, the refused one first", async ({ page }) => {
  const shelf = await openShelf(page);
  const alice = sample("alice");
  await pick(page, [alice, letter(), alice]);
  await expect(answersOn(shelf)).toHaveCount(3);
  await expect(answersOn(shelf).nth(0)).toContainText("letter.txt");
  await expect(answersOn(shelf).nth(0)).toContainText("The app cannot open this kind of file.");
  await expect(answersOn(shelf).nth(1)).toContainText("Already on your shelf");
  await expect(answersOn(shelf).nth(2)).toContainText("On your shelf");

  // The panel around them says it all in its turn; an alert of its own would interrupt that, without the name of the file.
  await expect(shelf.getByRole("status").first()).toContainText("cannot open this kind of file");
  await expect(shelf.getByRole("alert")).toHaveCount(0);

  await shelf.getByRole("button", { name: "Close" }).click();
  await expect(answersOn(shelf)).toHaveCount(0);
  await expect(shelf.getByRole("button", { name: "Add" })).toBeFocused();
});

test("Stop ends the import after the file that is under way, and the panel stays to say so", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  await page.evaluate(() => {
    window.shelfPage.holdImport();
  });
  await pick(page, [sample("alice"), sample("magi"), sample("walden-economy")]);
  const panel = shelf.locator(".library-import");
  await expect(panel).toContainText("1 of 3: alice.epub");
  await expect(panel.locator("progress")).toHaveJSProperty("value", 0);

  const stop = panel.getByRole("button", { name: "Stop" });
  await stop.click();
  await expect(panel).toContainText("It stops after this file.");
  await expect(stop).toHaveAttribute("aria-disabled", "true");

  await page.evaluate(() => {
    window.shelfPage.releaseImport();
  });
  await expect(panel).toContainText("Files without an answer: 2.");
  await expect(answersOn(shelf)).toHaveCount(1);
  await expect(panel).not.toHaveCSS("animation-name", "library-leave");
});

test("answers without a question leave by themselves, but not while somebody points at them", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  await pick(page, [sample("alice")]);
  await expect(answersOn(shelf)).toHaveCount(1);
  const panel = shelf.locator(".library-import");
  // The panel rises when the import begins. When the book is there before that has ended, its end is told to the answers.
  await panel.evaluate((element) => {
    // Not `dispatchEvent` of Playwright: it sends a plain event, and the name of the animation is lost.
    const animationName = "library-rise";
    element.dispatchEvent(new AnimationEvent("animationend", { animationName, bubbles: true }));
  });
  await expect(answersOn(shelf)).toHaveCount(1);
  const finish = () =>
    panel.evaluate((element) => {
      const [leaving] = element.getAnimations();
      if (leaving?.playState === "running") leaving.finish();
      return leaving?.playState;
    });
  await panel.hover();
  await expect.poll(finish).toBe("paused");
  await page.mouse.move(0, 0);
  await expect.poll(finish).toBe("finished");
  await expect(answersOn(shelf)).toHaveCount(0);
});

test("a drop on Settings brings the shelf with the answers to the top", async ({
  page,
}, testInfo) => {
  const shelf = await openShelf(page);
  await openFromMenu(page, "Settings");
  await expect(page.locator('[data-screen="main.settings"] h1')).toBeVisible();
  await expect(shelf).toHaveAttribute("inert");
  const paths = await writeFiles([letter()], testInfo);
  await dropFromOutside(page, { paths }, page.locator("main"));
  await expect(shelf).not.toHaveAttribute("inert");
  await expect(answersOn(shelf)).toHaveCount(1);
});
