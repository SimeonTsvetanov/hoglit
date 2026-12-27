// Books on their way to the shelf, with the real engine and the real storage: from the file window, from a drop, and there
// again after a reload.
import { writeFile } from "node:fs/promises";
import type { Locator, TestInfo } from "@playwright/test";
import { SOUND_BOOKS } from "@app/samples";
import { openFromMenu } from "../../support/open-from-menu.ts";
import { dropFromOutside } from "../../support/outside-drag.ts";
import { expect, test } from "../../support/test.ts";
import {
  answersOn,
  type FileToPick,
  letter,
  noteOn,
  pick,
  sample,
} from "../../support/given-files.ts";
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
  await expect(noteOn(shelf)).toHaveText(`${String(SOUND_BOOKS.length)} books added`);
  // They come into sight and light up, and nobody is asked for anything.
  await expect(shelf.locator(".library-book--new")).toHaveCount(SOUND_BOOKS.length);
  await expect(answersOn(shelf)).toHaveCount(0);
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
  await expect(noteOn(shelf)).toHaveText(`${String(SOUND_BOOKS.length)} books added`);
  await expectSamples(shelf);
});

test("only what is no new book gets an answer of its own, the refused file first", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  const alice = sample("alice");
  await pick(page, [alice, letter(), alice]);
  const card = shelf.getByRole("region", { name: "1 book added" });
  await expect(answersOn(card)).toHaveCount(2);
  await expect(answersOn(card).nth(0)).toContainText("letter.txt");
  await expect(answersOn(card).nth(0)).toContainText("The app cannot open this kind of file.");
  // A book that is known is called by its title, and not by the name of its file.
  await expect(answersOn(card).nth(1)).toContainText("Alice's Adventures in Wonderland");
  await expect(answersOn(card).nth(1)).toContainText("Already on your shelf");

  // The panel around them says it all in its turn; an alert of its own would interrupt that, without the name of the file.
  await expect(shelf.getByRole("status").first()).toContainText("cannot open this kind of file");
  await expect(shelf.getByRole("alert")).toHaveCount(0);

  await card.getByRole("button", { name: "Close" }).click();
  await expect(card).toHaveCount(0);
  await expect(shelf.getByRole("button", { name: "Add book" })).toBeFocused();
});

test("Add book in the menu brings the book onto the shelf, and no row leads to the shelf below", async ({
  page,
}, testInfo) => {
  const shelf = await openShelf(page);
  await shelf.getByRole("button", { name: "Menu" }).press("Enter");
  const menu = page.locator('[data-screen="sheet.menu"]');
  const rows = menu.locator(".library-menu-row");
  await expect(rows.first()).toBeVisible();
  const texts = await rows.allInnerTexts();
  expect(texts).toContain("Add book");
  expect(texts).not.toContain("Home");

  const opened = page.waitForEvent("filechooser");
  await menu.getByRole("button", { name: "Add book" }).press("Enter");
  await (await opened).setFiles(await writeFiles([sample("alice")], testInfo));
  await expect(menu).toHaveCount(0);
  await expect(shelf.locator("[data-book]")).toHaveCount(1);
});

test("Stop ends the import at once, with the book that is under way, and the note says so", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  await page.evaluate(() => {
    window.shelfPage.holdImport();
  });
  await pick(page, [sample("alice"), sample("magi"), sample("walden-economy")]);
  const line = shelf.locator(".library-adding");
  await expect(line).toContainText("Adding 1 of 3");
  await expect(line.locator("progress")).toHaveJSProperty("value", 0);

  const stop = line.getByRole("button", { name: "Stop" });
  await stop.click();
  await expect(line).toContainText("Stopping…");
  await expect(stop).toHaveAttribute("aria-disabled", "true");

  // What holds the file here is the page of the test; the app lets go of it with the next part that it reads.
  await page.evaluate(() => {
    window.shelfPage.releaseImport();
  });
  await expect(noteOn(shelf)).toHaveText("Stopped.");
  await expect(answersOn(shelf)).toHaveCount(0);
  await expect(shelf.locator("[data-book]")).toHaveCount(0);
});

test("the note leaves by itself after two and a half seconds, but not while somebody points at it", async ({
  page,
}) => {
  const shelf = await openShelf(page);
  await pick(page, [sample("alice")]);
  const note = noteOn(shelf);
  await expect(note).toHaveText("1 book added");
  const finish = () =>
    note.evaluate((element) => {
      const leaving = element
        .getAnimations()
        .find((one) => one instanceof CSSAnimation && one.animationName === "library-leave");
      const seconds = Number(leaving?.effect?.getComputedTiming().duration) / 1000;
      if (leaving?.playState === "running") leaving.finish();
      return `${String(leaving?.playState)}, ${String(seconds)} s`;
    });
  await note.hover();
  await expect.poll(finish).toBe("paused, 2.5 s");
  await page.mouse.move(0, 0);
  await expect.poll(finish).toBe("finished, 2.5 s");
  await expect(note).toHaveCount(0);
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
