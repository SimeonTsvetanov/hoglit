// What the pages hold of a book: the chapter that is read, those beside it, and the pictures of one piece.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, dotFiles, numbered } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import type { SampleFiles } from "./sample-files.ts";

test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

const openChapters = (
  page: Page,
  chapters: readonly string[],
  others: SampleFiles = {},
): Promise<void> => {
  const named = chapters.map((markup, index) => [
    `chapter-${String(index)}.xhtml`,
    Buffer.from(markup).toString("base64"),
  ]);
  const files = Object.fromEntries(named) as SampleFiles; // because each entry is a name and a text
  return page.evaluate((opening) => window.bookPages.open(opening), {
    files: { ...others, ...files },
    chapters: Object.keys(files),
  });
};

const askedChapters = (page: Page): Promise<readonly number[]> =>
  page.evaluate(() => window.bookPages.asked.chapters);

const turn = (page: Page, way: "forward" | "back"): Promise<boolean> =>
  page.evaluate((to) => window.bookPages.turn(to), way);

test("the next chapter is read ahead, once the reader is in the last piece of this one", async ({
  page,
}) => {
  await openChapters(page, [numbered(50), numbered(6_000), numbered(50)]);
  await expect.poll(() => askedChapters(page)).toEqual([0, 1]); // without any turn
  const turnTo = async (word: number): Promise<void> => {
    do await turn(page, "forward");
    while ((await page.evaluate(() => Number(window.bookPages.shownWords()[0]))) < word);
  };
  await turnTo(1_000); // in the first of the two pieces
  await page.waitForTimeout(200);
  expect(await askedChapters(page)).toEqual([0, 1]);
  await turnTo(4_500); // in the second one
  await expect.poll(() => askedChapters(page)).toEqual([0, 1, 2]);
});

test("a chapter that is far away is let go, and read again when the reader comes back", async ({
  page,
}) => {
  await openChapters(page, [numbered(50), numbered(50), numbered(50), numbered(50)]);
  for (let chapter = 1; chapter <= 3; chapter += 1) {
    await turn(page, "forward");
    await expect.poll(() => askedChapters(page)).toContain(chapter);
    await page.waitForTimeout(100); // what is far away is let go after the page is painted
  }
  expect(await askedChapters(page)).toEqual([0, 1, 2, 3]);
  for (let chapter = 2; chapter >= 0; chapter -= 1) await turn(page, "back");
  expect((await askedChapters(page)).slice(4)).toContain(0);
});

test("the pictures of a piece are given back when the next piece comes", async ({ page }) => {
  const pictures = ["dot-0.svg", "dot-1.svg"].map(
    (name) => `<img src="${name}" width="90" height="60" alt="dot"/>`,
  );
  await openChapters(page, [chapterOf(pictures.join("")), chapterOf("<p>sea</p>")], dotFiles(2));
  const countAddresses = () => page.evaluate(() => window.bookPages.addresses.size);
  await expect.poll(countAddresses).toBe(3); // the two, and the empty one that kept their room
  await turn(page, "forward");
  await expect.poll(countAddresses).toBe(0);
});
