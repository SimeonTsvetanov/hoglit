// What a chapter looks like when it stands in its frame, and what is left when it is closed.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { readSampleFiles } from "./sample-files.ts";

const COVER_PAGE = "OEBPS/wrap0000.html";
const COVER = "OEBPS/1331907069144439775_7256-cover.png";
const files = readSampleFiles("magi");

test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
});

const showCover = (page: Page): Promise<void> =>
  page.evaluate((opening) => window.bookPages.open(opening), { files, chapters: [COVER_PAGE] });

/** Returns how many addresses of pictures nobody has given back. */
const countAddresses = (page: Page): Promise<number> =>
  page.evaluate(() => window.bookPages.addresses.size);

test("a picture of the book is drawn", async ({ page }) => {
  await showCover(page);
  // Its width stands in the file, 16 bytes after the beginning.
  const width = Buffer.from(files[COVER] ?? "", "base64").readUInt32BE(16);
  await expect
    .poll(() => page.evaluate(() => window.bookPages.shownPage().images[0]?.naturalWidth))
    .toBe(width);
  const height = await page.evaluate(() => window.bookPages.shownPage().images[0]?.offsetHeight);
  expect(height).toBeGreaterThan(10);
});

test("a picture inside a drawing gets its address, and the same picture only one", async ({
  page,
}) => {
  const image = `<image href="${COVER}" width="60" height="80"/>`;
  await showChapter(
    page,
    `<html xmlns="http://www.w3.org/1999/xhtml"><body>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80">${image}${image}</svg></body></html>`,
    files,
  );
  const readAddresses = () =>
    page.evaluate(() =>
      [...window.bookPages.shownPage().querySelectorAll("image")].map((one) =>
        one.getAttribute("href"),
      ),
    );
  await expect
    .poll(readAddresses)
    .toEqual([expect.stringMatching(/^blob:/), expect.stringMatching(/^blob:/)]);
  expect(new Set(await readAddresses()).size).toBe(1);
});

test("the pictures are given back when the chapter closes, also one that is still on its way", async ({
  page,
}) => {
  await showCover(page);
  await expect.poll(() => countAddresses(page)).toBe(2); // the cover, and the pixel that keeps the room of a picture
  await page.evaluate(() => {
    window.bookPages.close();
  });
  expect(await countAddresses(page)).toBe(0);

  await page.evaluate(
    async (opening) => {
      await window.bookPages.open(opening);
      window.bookPages.close();
    },
    { files, chapters: [COVER_PAGE] },
  );
  await page.waitForTimeout(200);
  expect(await countAddresses(page)).toBe(0);
});

test("the text does not wait for its pictures", async ({ page }) => {
  const opening = { files, chapters: [COVER_PAGE], isWithoutPictures: true };
  await page.evaluate((stuck) => window.bookPages.open(stuck), opening);
  expect(await page.evaluate(() => window.bookPages.shownPage().images.length)).toBe(1);
});

for (const [moment, isLater] of [
  ["before its pages come", false],
  ["while the frame of its pages loads", true],
] as const) {
  test(`a host that leaves ${moment} keeps nobody waiting, and nothing stays`, async ({ page }) => {
    const left = await page.evaluate(
      async ({ opening, isLater }) => {
        const host = document.querySelector("main") ?? document.body;
        if (isLater) {
          new MutationObserver(() => {
            host.remove();
          }).observe(host, { childList: true });
        } else {
          host.remove();
        }
        await window.bookPages.open(opening);
        return { children: host.childNodes.length, addresses: window.bookPages.addresses.size };
      },
      { opening: { files, chapters: [COVER_PAGE] }, isLater },
    );
    expect(left).toEqual({ children: 0, addresses: 0 });
  });
}

test("the language, the direction and the classes of a chapter reach its page", async ({
  page,
}) => {
  await showChapter(
    page,
    '<html xmlns="http://www.w3.org/1999/xhtml" lang="ar" dir="rtl" class="poem"><body><p>بحر</p></body></html>',
  );
  const read = () =>
    page.evaluate(() => {
      const { documentElement: root, body, defaultView } = window.bookPages.shownPage();
      const direction = defaultView?.getComputedStyle(body).direction;
      return { lang: root.lang, dir: root.dir, className: root.className, direction };
    });
  expect(await read()).toEqual({ lang: "ar", dir: "rtl", className: "poem", direction: "rtl" });

  // A chapter that names no language is written in that of the book.
  await showChapter(
    page,
    '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Sea</p></body></html>',
  );
  expect(await read()).toEqual({ lang: "en", dir: "", className: "", direction: "ltr" });
});

test("a phrase keeps a language and a direction of its own", async ({ page }) => {
  await showChapter(
    page,
    `<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="bg"><body>
    <p>Море <i xml:lang="ar" dir="rtl">بحر</i></p></body></html>`,
  );
  const isWritten = await page.evaluate(() => {
    const { body, defaultView } = window.bookPages.shownPage();
    const phrase = body.querySelector("i");
    if (phrase === null || defaultView === null) return undefined;
    const { direction } = defaultView.getComputedStyle(phrase);
    return { page: body.matches(":lang(bg)"), phrase: phrase.matches(":lang(ar)"), direction };
  });
  expect(isWritten).toEqual({ page: true, phrase: true, direction: "rtl" });
});

test("a text inside a drawing can be seen", async ({ page }) => {
  await showChapter(
    page,
    `<html xmlns="http://www.w3.org/1999/xhtml"><body><svg xmlns="http://www.w3.org/2000/svg">
    <foreignObject width="300" height="100"><p xmlns="http://www.w3.org/1999/xhtml">A caption</p></foreignObject>
    </svg></body></html>`,
  );
  const height = await page.evaluate(
    () => window.bookPages.shownPage().querySelector("p")?.offsetHeight,
  );
  expect(height).toBeGreaterThan(10);
});

test("the styles of the book are used, from its sheets in their order and on its elements", async ({
  page,
}) => {
  await showChapter(
    page,
    `<html xmlns="http://www.w3.org/1999/xhtml"><head><style>p { color: rgb(9, 9, 9); }</style>
    <style>p { color: rgb(1, 2, 3); }</style></head>
    <body style="padding-top: 5px"><p style="margin-left: 7px">Sea</p></body></html>`,
  );
  const styles = await page.evaluate(() => {
    const { body, defaultView } = window.bookPages.shownPage();
    const paragraph = body.querySelector("p");
    if (paragraph === null || defaultView === null) return undefined;
    const { color, marginLeft } = defaultView.getComputedStyle(paragraph);
    return { color, marginLeft, paddingTop: defaultView.getComputedStyle(body).paddingTop };
  });
  expect(styles).toEqual({ color: "rgb(1, 2, 3)", marginLeft: "7px", paddingTop: "5px" });
});

test("the dress gives font, size and line spacing, and what the book sets itself grows with them", async ({
  page,
}) => {
  await showChapter(
    page,
    chapterOf('<p>Sea</p><p style="font: 12px serif; line-height: 30px">Sand</p>'),
  );
  const looks = await page.evaluate(async () => {
    const { openedPages, plainDress, shownPage } = window.bookPages;
    const font = { name: "My 'own\" font", files: [] };
    await openedPages().wear({ ...plainDress, font, size: 20, lineSpacing: 2 });
    return [...shownPage().querySelectorAll("p")].map((paragraph) => {
      const { fontFamily, fontSize, lineHeight } = getComputedStyle(paragraph);
      return [fontFamily.replaceAll("\\", ""), fontSize, lineHeight];
    });
  });
  expect(looks).toEqual([
    [`"My 'own" font", serif`, "20px", "40px"],
    // "serif" names no font. 12 and 30 px of the 16 that a book counts on, and lines as much wider as asked.
    [`"My 'own" font", serif`, "15px", "50px"],
  ]);
});

test("the frame of the app is locked", async ({ page }) => {
  await showCover(page);
  const sandbox = await page.evaluate(() =>
    window.bookPages.shownPage().defaultView?.frameElement?.getAttribute("sandbox"),
  );
  expect(sandbox).toBe("allow-same-origin");
});
