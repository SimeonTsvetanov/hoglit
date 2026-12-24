// The pictures of a chapter: text first, only those that are near, and none that pushes the text away.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, DOT_WIDTH, dotFiles, showChapter, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";

test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const COUNT = 60;

/** Shows a chapter with a picture after each paragraph of numbered words. */
async function showPictures(
  page: Page,
  { attributes = "", style = "" }: { readonly attributes?: string; readonly style?: string } = {},
): Promise<void> {
  const files = dotFiles(COUNT);
  const parts = Object.keys(files).map(
    (name, part) =>
      `<p>${wordsFrom(part * 50, 50)}</p><div><img src="${name}" alt="dot" ${attributes}/></div>`,
  );
  await showChapter(page, chapterOf(parts.join(""), `<style>${style}</style>`), files);
}

/** A picture of the chapter. */
interface SeenPicture {
  /** Its page, counted from the one that is shown: 0 is this one, 1 the next. */
  readonly on: number;
  readonly isDrawn: boolean;
}

const listPictures = (page: Page): Promise<readonly SeenPicture[]> =>
  page.evaluate(async (dotWidth) => {
    // Asked of a picture that stands nowhere: of a drawing on a page WebKit tells the width that it has there.
    const isDot = async ({ src }: HTMLImageElement): Promise<boolean> => {
      const alone = new Image();
      alone.src = src;
      await alone.decode();
      return alone.naturalWidth === dotWidth;
    };
    const paginator = document.querySelector("foliate-paginator");
    if (paginator === null) throw new Error("No book is open.");
    const { size, pages, page: shown } = paginator;
    const { body, images } = window.bookPages.shownPage();
    const isFromRight = getComputedStyle(body).direction === "rtl";
    const seen = [...images].map((image) => {
      const { left, right } = image.getBoundingClientRect();
      const start = isFromRight ? (pages - 2) * size - right : left; // the engine counts an empty page at each end too
      return { on: Math.floor(start / size) + 1 - shown, image, isLoaded: image.complete };
    });
    // One that waits is as wide as its attributes say, and no test here gives a dot its true width.
    return Promise.all(
      seen.map(async ({ on, image, isLoaded }) => ({
        on,
        isDrawn: isLoaded && (await isDot(image)),
      })),
    );
  }, DOT_WIDTH);

/** Returns the page of each picture that is drawn, counted from the one that is shown. */
const listDrawn = async (page: Page): Promise<readonly number[]> =>
  (await listPictures(page)).filter(({ isDrawn }) => isDrawn).map(({ on }) => on);

/** Turns, and waits until the pictures near the new page are there. */
async function turnAndWait(page: Page): Promise<boolean> {
  const isEnd = await page.evaluate(() => window.bookPages.turn("forward"));
  await page.waitForTimeout(150);
  return isEnd;
}

/** Makes so many turns before the browser paints once: what lies between was never near. */
const turnAtOnce = (page: Page, turns: number): Promise<unknown> =>
  page.evaluate(
    (count) => Promise.all(Array.from({ length: count }, () => window.bookPages.turn("forward"))),
    turns,
  );

const SMALL = 'width="200" height="150"';
/** After eight turns the first page lies eight pages back, and the second one seven. Their pictures were near once, and stay. */
const SECOND_PAGE = -7;

test("only the pictures of this page and its neighbours are unpacked", async ({ page }) => {
  await showPictures(page, { attributes: SMALL });
  await expect.poll(() => listDrawn(page)).toContain(1);
  expect(Math.max(...(await listDrawn(page)))).toBe(1);
  await turnAtOnce(page, 8);
  await expect.poll(() => listDrawn(page)).toContain(1);
  await expect.poll(() => listDrawn(page)).toContain(-1);
  const drawn = await listDrawn(page);
  expect(Math.max(...drawn)).toBe(1);
  expect(drawn.filter((on) => on < -1 && on > SECOND_PAGE)).toEqual([]);
});

test("the pictures of this page come first, then those of the next, then those of the one before", async ({
  page,
}) => {
  await showPictures(page, { attributes: SMALL });
  await expect.poll(() => listDrawn(page)).toContain(1);
  const known = await page.evaluate(() => window.bookPages.asked.pictures.length);
  await turnAtOnce(page, 8);
  await expect.poll(() => listDrawn(page)).toContain(-1);
  const names = await page.evaluate(() => window.bookPages.asked.pictures);
  const pictures = await listPictures(page);
  // The files of the sample are named by their number, and the pictures stand in the chapter in the same order.
  const order = names.slice(known).map((name) => pictures[Number(name.replace("file-", ""))]?.on);
  expect(order).toEqual([0, 1, -1].flatMap((wanted) => order.filter((on) => on === wanted)));
  expect(new Set(order).size).toBe(3);
});

test("a chapter from right to left draws the pictures of its first page and of the next", async ({
  page,
}) => {
  await showPictures(page, { attributes: SMALL, style: "body { direction: rtl }" });
  await expect.poll(() => listDrawn(page)).toContain(1);
  await page.waitForTimeout(150);
  for (const { on, isDrawn } of await listPictures(page)) expect(isDrawn).toBe(on <= 1);
});

for (const [style, height] of [
  ["", 243], // as wide as the text, 364, in the shape of the picture
  ["img { height: 1em; width: auto }", 16],
  ["img { max-height: 3em; width: auto }", 48],
  ["img { width: auto; height: auto; max-width: 100% }", 243],
] as const) {
  test(`a picture with a size has its room before it is there, whatever the book says: "${style}"`, async ({
    page,
  }) => {
    await showPictures(page, { attributes: 'width="600" height="400"', style });
    const listWrong = () =>
      page.evaluate(
        (wanted) =>
          [...window.bookPages.shownPage().images]
            .map(({ offsetHeight }) => offsetHeight)
            .filter((found) => Math.abs(found - wanted) > 1),
        height,
      );
    await expect.poll(listWrong).toEqual([]);
    await expect.poll(() => listDrawn(page)).toContain(1);
    expect(await listWrong()).toEqual([]);
  });
}

test("a picture without a size moves no place when it arrives", async ({ page }) => {
  await showPictures(page);
  // What stands on each page once its pictures are there. Text that a picture pushes away stands on the next page.
  const seen: string[] = [];
  await page.waitForTimeout(150);
  for (let isEnd = false; !isEnd;) {
    seen.push(...(await page.evaluate(() => window.bookPages.shownWords())));
    isEnd = await turnAndWait(page);
  }
  seen.push(...(await page.evaluate(() => window.bookPages.shownWords())));
  expect(seen).toEqual(Array.from({ length: COUNT * 50 }, (_, word) => String(word)));
});

test("a table that its pictures make higher than the page is seen to its end", async ({ page }) => {
  const parts = Array.from(
    { length: 6 },
    (_, part) => `<p>${wordsFrom(part * 50, 50)}</p><img src="dot-${String(part)}.svg" alt="dot"/>`,
  );
  await showChapter(
    page,
    chapterOf(`<table><tr><td>${parts.join("")}</td></tr></table>`),
    dotFiles(6),
  );
  await expect.poll(() => listDrawn(page)).toHaveLength(6);
  const shown = await page.evaluate(() => window.bookPages.walk());
  expect(shown.length).toBeGreaterThan(1);
  expect(shown.flat()).toEqual(Array.from({ length: 300 }, (_, word) => String(word)));
});

test("a picture without a size on the page before is not drawn: it would push the text that he reads", async ({
  page,
}) => {
  await showPictures(page);
  await page.waitForTimeout(300); // until those near the first page have grown, which moves the others away
  await turnAtOnce(page, 10);
  await expect.poll(() => listDrawn(page)).toContain(1);
  await page.waitForTimeout(150);
  expect(await listDrawn(page)).not.toContain(-1);
});

test("a picture that cannot be read shows the text that stands for it", async ({ page }) => {
  await showChapter(
    page,
    chapterOf(
      `<p>before</p><img data-picture="file-99" width="200" height="100" alt="A ship at sea"/><p>after</p>`,
    ),
  );
  await expect
    .poll(() => page.evaluate(() => window.bookPages.shownPage().images[0]?.hasAttribute("src")))
    .toBe(false);
  expect(
    await page.evaluate(() => window.bookPages.shownPage().images[0]?.offsetHeight),
  ).toBeGreaterThan(5);
});
