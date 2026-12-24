// Real files and folders of this computer, dragged onto the page, and what a browser does with them by itself. Chromium
// only: nothing else can start such a drag for a test.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { dropFromOutside, type OutsideThings } from "../../support/outside-drag.ts";
import { expect, test } from "../../support/test.ts";

/** Writes a book and a folder with a book in it, and returns their paths. */
function writeBooks(pathOf: (name: string) => string): {
  readonly book: string;
  readonly folder: string;
} {
  const [book, folder] = [pathOf("walden.epub"), pathOf("Books")];
  mkdirSync(folder, { recursive: true });
  writeFileSync(book, "I went to the woods");
  writeFileSync(`${folder}/inside.epub`, "Not to be read");
  return { book, folder };
}

/** Drops something from outside on an element of the page. */
const drop = (page: Page, things: OutsideThings, on = "#place"): Promise<void> =>
  dropFromOutside(page, things, page.locator(on));

test("a file is delivered, a folder beside it refused by its name", async ({ page }, testInfo) => {
  const { book, folder } = writeBooks((name) => testInfo.outputPath(name));
  await page.goto("/files/");
  const received = await page.evaluateHandle(() => window.filesPage.listen());
  await drop(page, { paths: [folder, book] });
  await expect
    .poll(() => received.jsonValue())
    .toEqual({
      files: [{ name: "walden.epub", read: "I went to the woods" }],
      refused: ["FOLDER_NOT_TAKEN Books"],
      hovers: [true, false],
    });
});

test("a file that is deleted after it was given cannot be read, and that is a failure", async ({
  page,
}, testInfo) => {
  const { book } = writeBooks((name) => testInfo.outputPath(name));
  await page.goto("/files/");
  const given = page.evaluateHandle(
    () =>
      new Promise<{ read: () => Promise<string> }>((resolve) => {
        window.filesPage.files.receiveWith({
          receive: ({ files: [file] }) => {
            resolve({
              read: async () => {
                const part = await file?.read(0, 1);
                return part?.ok === false ? part.error.code : "something was read";
              },
            });
          },
          hover: () => undefined,
        });
      }),
  );
  await drop(page, { paths: [book] });
  const file = await given;
  rmSync(book);
  expect(await file.evaluate(({ read }) => read())).toBe("FILE_NOT_READ");
});

test("a file dropped on a sheet, over a page that is out of reach, is delivered too", async ({
  page,
}, testInfo) => {
  const { book } = writeBooks((name) => testInfo.outputPath(name));
  await page.goto("/files/");
  const received = await page.evaluateHandle(() => {
    const sheet = document.querySelector<HTMLDialogElement>("#sheet");
    // A sheet may keep the events of a drag to itself. The module has to hear them all the same.
    for (const type of ["dragenter", "dragover", "dragleave", "drop"]) {
      sheet?.addEventListener(type, (event) => {
        event.stopPropagation();
      });
    }
    sheet?.showModal();
    return window.filesPage.listen();
  });
  await drop(page, { paths: [book] }, "#sheet");
  await expect.poll(() => received.evaluate(({ files }) => files.length)).toBe(1);
  await drop(page, { paths: [book] });
  await expect.poll(() => received.evaluate(({ files }) => files.length)).toBe(2);
});

test.describe("what a browser would open", () => {
  /** What is dropped, by its name. */
  const thingsOf = (kind: "file" | "link", book: string, origin: string): OutsideThings =>
    kind === "file" ? { paths: [book] } : { link: `${origin}/window/` };

  for (const kind of ["file", "link"] as const) {
    // Without this test the next one would be green too if such a drop did nothing by itself.
    test(`a dropped ${kind} opens beside a page without this module`, async ({
      page,
    }, testInfo) => {
      const { book } = writeBooks((name) => testInfo.outputPath(name));
      await page.goto("/bad-screens/");
      const opened = page.context().waitForEvent("page");
      const things = thingsOf(kind, book, new URL(page.url()).origin);
      await drop(page, things, "body");
      await opened;
    });

    test(`a dropped ${kind} opens nothing here, also while nobody receives`, async ({
      page,
    }, testInfo) => {
      const { book } = writeBooks((name) => testInfo.outputPath(name));
      await page.goto("/files/");
      const effects = await page.evaluateHandle(() => {
        const seen = new Set<string>();
        // Heard after the module, which listens in the capture phase.
        window.addEventListener("dragover", ({ defaultPrevented, dataTransfer }) => {
          if (defaultPrevented) seen.add(dataTransfer?.dropEffect ?? "");
        });
        return seen;
      });
      const things = thingsOf(kind, book, new URL(page.url()).origin);
      await drop(page, things);
      // "none" is how the reader sees that nothing can be dropped here.
      expect(await effects.evaluate((seen) => [...seen])).toEqual(["none"]);
      await page.evaluate(() => window.filesPage.listen());
      await drop(page, things);
      expect(await effects.evaluate((seen) => [...seen])).toEqual(["none", "copy"]);
      await drop(page, things, "#field");
      expect(new URL(page.url()).pathname).toBe("/files/");
      expect(page.context().pages()).toHaveLength(1);
    });
  }
});

test("a link dropped on a field for a date is refused: such a field would let the browser open it", async ({
  page,
}) => {
  await page.goto("/files/");
  const received = await page.evaluateHandle(() => window.filesPage.listen());
  await drop(page, { link: `${new URL(page.url()).origin}/window/` }, "#date");
  await expect.poll(() => received.evaluate(({ refused }) => refused)).toEqual(["NO_FILE_DROPPED"]);
  expect(page.context().pages()).toHaveLength(1);
});

test("what is held has left the window also when the element under it was replaced meanwhile", async ({
  page,
}) => {
  await page.goto("/files/");
  const received = await page.evaluateHandle(() => window.filesPage.listen());
  await page.locator("#link").hover();
  await page.mouse.down();
  await page.locator("#place").hover();
  await page.locator("#place").hover();
  await expect.poll(() => received.evaluate(({ hovers }) => hovers)).toEqual([true]);
  await page.evaluate(() => {
    const place = document.querySelector("#place");
    place?.replaceWith(place.cloneNode(true));
  });
  await page.mouse.move(-10, -10);
  await expect.poll(() => received.evaluate(({ hovers }) => hovers)).toEqual([true, false]);
  await page.mouse.up();
});

test("a text dropped on a field is written into it, and nobody is asked", async ({ page }) => {
  await page.goto("/files/");
  const received = await page.evaluateHandle(() => window.filesPage.listen());
  await page.locator("#text").selectText();
  await page.locator("#text").hover();
  await page.mouse.down();
  await page.locator("#field").hover();
  await page.locator("#field").hover();
  await page.mouse.up();
  await expect(page.locator("#field")).toHaveValue("A text that can be dragged");
  expect(await received.evaluate(({ files, refused }) => [...files, ...refused])).toEqual([]);
  expect(await received.evaluate(({ hovers }) => hovers.at(-1) ?? false)).toBe(false);
});
