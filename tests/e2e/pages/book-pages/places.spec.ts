// The place of the reader: which letter it is after a turn, and that a page begins with it whatever the pages look like. What
// holds for every renderer is in the renderer kit; here are the samples, and the long sentences.
import type { Locator } from "@app/core/contracts";
import { roughPlace } from "@app/core/contracts/kit";
import type { SoundBookName } from "@app/samples";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, dotFiles, showChapter } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { listChapters, readSampleFiles, type SampleFiles } from "./sample-files.ts";

test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** Prose and verse in English, a chapter that is cut into pieces, and a book in Bulgarian. */
const FOUR_SAMPLES: readonly SoundBookName[] = [
  "alice",
  "childs-garden",
  "walden-economy",
  "chestnut-yard",
];

for (const book of FOUR_SAMPLES) {
  test(`ten of ten places in ${book} survive every size, font and window, and a new opening`, async ({
    page,
  }) => {
    const files = readSampleFiles(book);
    const opening = { files, chapters: listChapters(files) };
    const lost = await page.evaluate((it) => window.bookPages.findLostPlacesIn(it), opening);
    expect(lost).toEqual([]);
  });
}

/** A paragraph of sentences whose words tell where they stand: "S3 s3w1 s3w2 … s3w49." is the fourth one of 50 words. */
const sentences = (count: number, words: number): string =>
  `<p>${Array.from(
    { length: count },
    (_, sentence) =>
      `S${String(sentence)} ${Array.from({ length: words - 1 }, (_, word) => `s${String(sentence)}w${String(word + 1)}`).join(" ")}.`,
  ).join(" ")}</p>`;

/** What stands on the pages after a turn. */
interface Turned {
  readonly place: Locator;
  readonly isEnd: boolean;
  readonly words: readonly string[];
}

/** Turns forward to the end, and tells what stood on each page. */
const walk = (page: Page): Promise<readonly Turned[]> =>
  page.evaluate(async () => {
    const { openedPages, shownWords } = window.bookPages;
    const walked: Turned[] = [];
    for (let isEnd = false; !isEnd;) {
      const turned = await openedPages().turn("forward");
      if (!turned.ok) throw new Error(turned.error.code);
      ({ isEnd } = turned.value);
      walked.push({ ...turned.value, words: shownWords() });
    }
    return walked;
  });

const sentenceOf = (word = ""): string => /^s\d+/i.exec(word)?.[0].toUpperCase() ?? "";
const firstWordOf = ({ around }: Locator): string => /^\S+/.exec(around.after)?.[0] ?? "";

test("the place is the beginning of a sentence that began on the page before", async ({ page }) => {
  await showChapter(page, chapterOf(sentences(80, 20)));
  const walked = await walk(page);
  expect(walked.length).toBeGreaterThan(5);
  expect(walked.map(({ place }) => firstWordOf(place))).toEqual(
    walked.map(({ words: [first] }) => sentenceOf(first)),
  );
  // Or nothing of it would have been tried.
  expect(walked.some(({ words: [first] }) => first?.startsWith("s"))).toBe(true);
});

test("the place is the first letter of the page when the sentence began over 700 letters before", async ({
  page,
}) => {
  const markup = chapterOf(sentences(12, 150));
  const text = markup.replaceAll(/<[^>]*>/g, "");
  await showChapter(page, markup);
  const walked = await walk(page);
  const ways = walked.map(({ words: [first = ""] }) => {
    const wayBack = text.indexOf(`${first} `) - text.indexOf(`${sentenceOf(first)} `);
    return { wayBack, word: wayBack > 700 ? first : sentenceOf(first) };
  });
  expect(walked.map(({ place }) => firstWordOf(place))).toEqual(ways.map(({ word }) => word));
  expect(ways.some(({ wayBack }) => wayBack > 700)).toBe(true);
  expect(ways.some(({ wayBack }) => wayBack > 0 && wayBack <= 700)).toBe(true);
});

test("the place is the first letter of the page when the sentence fills the page before", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 252 });
  await showChapter(page, chapterOf(sentences(20, 60)));
  const before = await page.evaluate(() => window.bookPages.shownWords());
  const walked = await walk(page);
  let filled = 0;
  for (const [index, { place, words }] of walked.entries()) {
    const sentence = sentenceOf(words[0]);
    const pageBefore = walked[index - 1]?.words ?? before;
    const isFilled = pageBefore.every((word) => sentenceOf(word) === sentence);
    if (isFilled) filled += 1;
    expect(firstWordOf(place)).toBe(isFilled ? words[0] : sentence);
  }
  expect(filled).toBeGreaterThan(3);
});

test("in a sentence longer than a page a new size takes no turn back", async ({ page }) => {
  await showChapter(page, chapterOf(sentences(1, 6_000)));
  const { wrong, reached } = await page.evaluate(async () => {
    const { openedPages, shownWords } = window.bookPages;
    const at = (): number => Number(shownWords()[0]?.split("w")[1] ?? 0);
    const wrong: string[] = [];
    let last = at();
    for (let count = 0; count < 12; count += 1) {
      await openedPages().turn("forward");
      const turned = at();
      if (turned <= last) wrong.push(`turn ${String(count)}: ${String(last)}, ${String(turned)}`);
      await openedPages().wear({ ...window.bookPages.plainDress, size: count % 2 === 0 ? 30 : 13 });
      last = at();
      if (last !== turned) wrong.push(`size ${String(count)}: ${String(turned)}, ${String(last)}`);
    }
    return { wrong, reached: last };
  });
  expect(wrong).toEqual([]);
  expect(reached).toBeGreaterThan(300);
});

test("twenty new sizes in a row move no place, and tell none", async ({ page }) => {
  await showChapter(page, chapterOf(sentences(200, 15)));
  const { place, words, others } = await page.evaluate(async () => {
    const { openedPages, shownWords, plainDress } = window.bookPages;
    for (let count = 0; count < 5; count += 1) await openedPages().turn("forward");
    const { place } = openedPages().shown();
    const others: string[] = [];
    for (let count = 0; count < 20; count += 1) {
      await openedPages().wear({ ...plainDress, size: 12 + ((count * 7) % 20) });
      const now = JSON.stringify(openedPages().shown().place);
      if (now !== JSON.stringify(place)) others.push(now);
    }
    return { place, words: shownWords(), others };
  });
  expect(others).toEqual([]);
  expect(words[0]).toBe(firstWordOf(place));
});

test("a place in a long chapter brings only its own piece into the frame", async ({ page }) => {
  const files = readSampleFiles("walden-economy");
  const opened = await page.evaluate(
    async (opening) => {
      const { open, openedPages, shownPage, shownWords } = window.bookPages;
      await open(opening);
      return {
        length: shownPage().body.textContent.length,
        words: shownWords(),
        place: openedPages().shown().place,
      };
    },
    { files, chapters: listChapters(files), place: roughPlace(0, 0.4) },
  );
  expect(opened.length).toBeLessThan(25_000);
  expect(opened.place.charactersBefore).toBeGreaterThan(50_000);
  expect(opened.words[0]).toBe(firstWordOf(opened.place));
});

test("the place is the beginning of a sentence that shares its page with a picture above it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 700 });
  // It begins the second page because it finds no room on the first one. Firefox begins none where a style asks for it.
  const picture = '<p><img src="dot-0.svg" width="300" height="420"/></p>';
  const markup = chapterOf(`${sentences(9, 9)}${picture}${sentences(1, 90)}`);
  await showChapter(page, markup, dotFiles(1));
  const walked = await walk(page);
  // Or the sentence would not go on over the page.
  expect(walked[1]?.words[0]).toMatch(/^s0w\d\d/);
  expect(walked.map(({ place }) => firstWordOf(place))).toEqual(["S0", "S0"]);
});

test("a page with only a picture stays through a new size", async ({ page }) => {
  // As high as a page, and in one piece: so it stands on one of its own, also in Firefox, where no style begins a page.
  const picture = '<div style="height: 100vh; break-inside: avoid"><img src="dot-0.svg"/></div>';
  const markup = chapterOf(`${sentences(9, 15)}${picture}${sentences(9, 15)}`);
  await showChapter(page, markup, dotFiles(1));
  const counts = await page.evaluate(async () => {
    const { openedPages, plainDress, shownWords } = window.bookPages;
    const countWords = (): number => shownWords().length;
    const before = countWords();
    await openedPages().turn("forward");
    const onPicture = countWords();
    await openedPages().wear({ ...plainDress, size: 24 });
    return { before, onPicture, inNewSize: countWords() };
  });
  expect(counts).toEqual({ before: 9 * 15, onPicture: 0, inNewSize: 0 });
});

test("who turns back onto a page of pictures still sees the first of them in a low window", async ({
  page,
}) => {
  const pictures = [0, 1].map(
    (dot) => `<img src="dot-${String(dot)}.svg" width="300" height="300"/>`,
  );
  const last = `<div style="break-before: page">${pictures.join("")}</div>`;
  const files: SampleFiles = {
    ...dotFiles(2),
    "one.xhtml": Buffer.from(chapterOf(`${sentences(9, 15)}${last}`)).toString("base64"),
    "two.xhtml": Buffer.from(chapterOf("<p>Two.</p>")).toString("base64"),
  };
  await page.evaluate(
    async (opening) => {
      await window.bookPages.open(opening);
      await window.bookPages.turn("back");
    },
    { files, chapters: ["one.xhtml", "two.xhtml"], chapter: 1 },
  );
  /** Tells of each picture whether it stands on the page that is shown. */
  const listShown = (): Promise<readonly boolean[]> =>
    page.evaluate(() => {
      const paginator = document.querySelector("foliate-paginator");
      return [...window.bookPages.shownPage().querySelectorAll("img")].map(
        (picture) => paginator?.pageAt(picture.getBoundingClientRect()) === paginator?.page,
      );
    });
  expect(await listShown()).toEqual([true, true]);
  await page.setViewportSize({ width: 412, height: 400 });
  await expect.poll(listShown).toEqual([true, false]);
});

test("a chapter that is only a picture has a place, and opens there again", async ({ page }) => {
  const files: SampleFiles = {
    ...dotFiles(1),
    "one.xhtml": Buffer.from(chapterOf('<img src="dot-0.svg"/>')).toString("base64"),
    "two.xhtml": Buffer.from(chapterOf("<p>Two.</p>")).toString("base64"),
  };
  const words = await page.evaluate(
    async (opening) => {
      const { open, openedPages, shownWords } = window.bookPages;
      await open(opening);
      const { place } = openedPages().shown();
      await open({ ...opening, place });
      const alone = shownWords();
      await openedPages().turn("forward");
      return [place.chapter, place.charactersBefore, alone.length, ...shownWords()];
    },
    { files, chapters: ["one.xhtml", "two.xhtml"] },
  );
  expect(words).toEqual([0, 0, 0, "Two."]);
});

test("closed pages still tell the last place, and answer every call", async ({ page }) => {
  await showChapter(page, chapterOf(sentences(200, 15)));
  const answers = await page.evaluate(async () => {
    const { openedPages, plainDress } = window.bookPages;
    const pages = openedPages();
    await pages.turn("forward");
    const { place } = pages.shown();
    // The first of them is under way when the pages are closed.
    const asked = [pages.goTo(place), pages.turn("forward"), pages.goTo(place)];
    const worn = pages.wear(plainDress);
    pages.close();
    await worn;
    const told = [pages.shown(), ...(await Promise.all(asked)).map((one) => one.ok && one.value)];
    const isEmpty = document.querySelector("main")?.childElementCount === 0;
    return { isEmpty, chapters: told.map((one) => one !== false && one.place.chapter) };
  });
  expect(answers).toEqual({ isEmpty: true, chapters: [0, 0, 0, 0] });
});

test("pages that were taken out of the window still know that their end was shown", async ({
  page,
}) => {
  await showChapter(page, chapterOf(sentences(2, 5)));
  const ends = await page.evaluate(() => {
    const pages = window.bookPages.openedPages();
    const { isEnd } = pages.shown();
    document.querySelector("main")?.remove();
    return [isEnd, pages.shown().isEnd];
  });
  expect(ends).toEqual([true, true]);
});
