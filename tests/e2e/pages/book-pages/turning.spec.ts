// Turning pages: through whole books, with real fingers, and while the window changes. What holds for every renderer is in the
// renderer kit; here is what belongs to this one, its pieces and its columns.
import type { TurnWay } from "@app/core/contracts";
import { SOUND_BOOKS } from "@app/samples";
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { chapterOf, numbered, showChapter, wordsFrom } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { listChapters, readSampleFiles, type SampleFiles } from "./sample-files.ts";

test.use({ hasTouch: true, viewport: { width: 412, height: 915 } });
test.beforeEach(({ page }) => openPage(page, { hasPolicy: true }).then(() => undefined));

/** The sample with the longest chapter: nine turns in every hundred lead from one piece into the next. */
const LONG_BOOK = "walden-economy";

const openBook = (page: Page, files: SampleFiles): Promise<void> =>
  page.evaluate((opening) => window.bookPages.open(opening), {
    files,
    chapters: listChapters(files),
  });

const turn = (page: Page, way: TurnWay = "forward"): Promise<boolean> =>
  page.evaluate((to) => window.bookPages.turn(to), way);

const shownWords = (page: Page): Promise<readonly string[]> =>
  page.evaluate(() => window.bookPages.shownWords());

for (const book of SOUND_BOOKS) {
  test(`a walk through ${book} shows every word once`, async ({ page }) => {
    const files = readSampleFiles(book);
    await openBook(page, files);
    const { shown, inBook } = await page.evaluate(
      async (opening) => ({
        shown: (await window.bookPages.walk()).flat(),
        inBook: await window.bookPages.listWords(opening),
      }),
      { files, chapters: listChapters(files) },
    );
    expect(inBook.length).toBeGreaterThan(800);
    expect(shown.findIndex((word, index) => word !== inBook[index])).toBe(-1);
    expect(shown).toHaveLength(inBook.length);
  });
}

test("fifty taps of a finger, one every 20 ms, turn fifty pages, also over the end of a piece", async ({
  page,
}) => {
  const files = readSampleFiles(LONG_BOOK);
  await openBook(page, files);
  for (let count = 0; count < 50; count += 1) await turn(page);
  const wanted = await shownWords(page);

  await openBook(page, files);
  await page.evaluate(() => {
    window.bookPages.heard.length = 0;
    window.bookPages.turnOnTap();
  });
  const taps: Promise<void>[] = [];
  for (let count = 0; count < 50; count += 1) {
    taps.push(page.touchscreen.tap(300, 400));
    await page.waitForTimeout(20);
  }
  await Promise.all(taps);
  await expect.poll(() => page.evaluate(() => window.bookPages.heard.length)).toBe(50);
  await expect.poll(() => shownWords(page)).toEqual(wanted);
});

test("two taps within 20 ms both count, also where a chapter ends", async ({ page }) => {
  const files = readSampleFiles("alice");
  await openBook(page, files);
  for (let count = 0; count < 30; count += 1) await turn(page);
  const wanted = await shownWords(page);

  await openBook(page, files);
  await page.evaluate(async () => {
    window.bookPages.turnOnTap();
    const tap = (): void => {
      window.bookPages.tapAt(300, 400);
    };
    for (let pair = 0; pair < 15; pair += 1) {
      tap();
      await new Promise((resolve) => setTimeout(resolve, 5));
      tap();
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  await expect.poll(() => shownWords(page)).toEqual(wanted);
});

test("a hundred fast turns while the window changes: each leads to a later text", async ({
  page,
}) => {
  await showChapter(page, numbered(20_000));
  const lost = await page.evaluate(async () => {
    const host = document.querySelector("main");
    if (host === null) throw new Error("The test page has no host.");
    const firstWord = () => Number(window.bookPages.shownWords()[0]);
    // The same sizes in every run, large and small in turns.
    const sizeAt = (count: number) => 45 + ((count * 37) % 56);
    const lost: string[] = [];
    for (let count = 0; count < 100; count += 1) {
      const before = firstWord();
      if (count % 3 !== 0) {
        host.style.width = `${String(sizeAt(count))}vw`;
        host.style.height = `${String(sizeAt(count + 1))}vh`;
      }
      // Sometimes the engine hears of the new size before the turn, and sometimes only after it.
      if (count % 4 === 0) await new Promise((resolve) => requestAnimationFrame(resolve));
      await window.bookPages.turn("forward");
      const after = firstWord();
      if (!(after > before)) lost.push(`${String(before)} to ${String(after)}`);
    }
    return lost;
  });
  expect(lost).toEqual([]);
});

// Which sizes lead back when something is wrong depends on how wide the letters of a browser are; a small window meets more.
for (const [width, height] of [
  [412, 915],
  [330, 480],
] as const) {
  test(`turns asked for at once right after a new size lead back nowhere and onto no empty page, also where a piece ends, from ${String(width)} x ${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await showChapter(page, numbered(20_000));
    const wrong = await page.evaluate(async () => {
      const host = document.querySelector("main");
      if (host === null) throw new Error("The test page has no host.");
      const firstWord = () => Number(window.bookPages.shownWords()[0]);
      const wrong: string[] = [];
      let isEnd = false;
      for (let count = 0; !isEnd; count += 1) {
        const before = firstWord();
        host.style.width = `${String(45 + ((count * 37) % 56))}vw`;
        host.style.height = `${String(45 + ((count * 23) % 56))}vh`;
        const turns = [1, 2, 3].map(async () => {
          const isLast = await window.bookPages.turn("forward");
          return { isLast, word: firstWord() };
        });
        const reached = await Promise.all(turns);
        isEnd = reached.at(-1)?.isLast ?? true;
        const words = [before, ...reached.map(({ word }) => word)];
        if (!isEnd && words.some((word, index) => index > 0 && !(word > (words[index - 1] ?? 0)))) {
          wrong.push(words.join(", "));
        }
      }
      return wrong;
    });
    expect(wrong).toEqual([]);
  });
}

for (const { what, from, to } of [
  { what: "smaller", from: 90, to: 45 },
  { what: "larger", from: 45, to: 90 },
]) {
  test(`a turn at once after the window became ${what} leads to the text behind the page that was seen, and skips none`, async ({
    page,
  }) => {
    await showChapter(page, numbered(6_000));
    const wrong = await page.evaluate(
      async (shares) => {
        const host = document.querySelector("main");
        if (host === null) throw new Error("The test page has no host.");
        const readWords = () => window.bookPages.shownWords().map(Number);
        const setWidth = (share: number) => {
          host.style.width = `${String(share)}vw`;
        };
        const readAtRest = async () => {
          setWidth(shares.from);
          // The engine hears of it before the next frame, and what follows that is done in the one after it.
          for (let frames = 0; frames < 2; frames += 1) await new Promise(requestAnimationFrame);
          return readWords();
        };
        const wrong: string[] = [];
        let seen = await readAtRest();
        while (seen.at(-1) !== 5_999) {
          setWidth(shares.to);
          await window.bookPages.turn("forward");
          const [first = NaN] = readWords();
          const [firstSeen = NaN, lastSeen = NaN] = [seen[0], seen.at(-1)];
          if (!(firstSeen < first && first <= lastSeen + 1)) {
            wrong.push(`${String(firstSeen)} to ${String(lastSeen)}, then ${String(first)}`);
          }
          await new Promise(requestAnimationFrame);
          seen = await readAtRest();
        }
        return wrong;
      },
      { from, to },
    );
    expect(wrong).toEqual([]);
  });
}

test("a turn at once after the page became much narrower does not lead back to the beginning", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1_000, height: 915 });
  await showChapter(page, numbered(6_000));
  // On the last page of a piece: laid out anew, the piece has many more, and the engine does not know yet where the text is.
  const isLastInPiece = () =>
    page.evaluate(() => {
      const paginator = document.querySelector("foliate-paginator");
      if (paginator === null) throw new Error("No book is open.");
      return paginator.page === paginator.pages - 2; // the last of all is empty
    });
  while (!(await isLastInPiece())) await turn(page);
  const before = Number((await shownWords(page))[0]);
  expect(before).toBeGreaterThan(1_000);
  await page.evaluate(() => {
    document.querySelector("main")?.style.setProperty("width", "400px");
    return window.bookPages.turn("forward");
  });
  await page.waitForTimeout(200); // the engine lays the piece out once more by itself
  expect(Number((await shownWords(page))[0])).toBeGreaterThan(before);
});

test("a turn while the host is hidden loses no place", async ({ page }) => {
  await showChapter(page, numbered(6_000));
  for (let count = 0; count < 5; count += 1) await turn(page);
  const before = await shownWords(page);
  const readPlace = () => page.evaluate(() => window.bookPages.openedPages().shown().place);
  const place = await readPlace();
  const hide = (isHidden: boolean) =>
    page.evaluate((hidden) => {
      document.querySelector("main")?.toggleAttribute("hidden", hidden);
    }, isHidden);
  await hide(true);
  await page.waitForTimeout(100);
  await turn(page);
  await hide(false);
  // Laid out anew, the page begins with the sentence in which it began.
  await expect.poll(() => shownWords(page)).toContain(before[0]);
  expect(await readPlace()).toEqual(place);
});

test("a turn at once after the host is shown again leads on from a place that was asked for while it was hidden", async ({
  page,
}) => {
  await showChapter(page, numbered(6_000));
  const { place, first } = await page.evaluate(async () => {
    const { openedPages, shownWords, turn } = window.bookPages;
    const host = document.querySelector("main");
    for (let count = 0; count < 5; count += 1) await turn("forward");
    const { place } = openedPages().shown();
    host?.toggleAttribute("hidden", true);
    await new Promise((resolve) => setTimeout(resolve, 100)); // the engine hears of a new size with the next frame
    await openedPages().goTo(place);
    host?.toggleAttribute("hidden", false);
    await turn("forward");
    return { place, first: Number(shownWords()[0]) };
  });
  const [word = ""] = place.around.after.split(" ");
  expect(first).toBeGreaterThan(Number(word));
});

test("two pages side by side show every word once", async ({ page }) => {
  await page.setViewportSize({ width: 1_300, height: 700 });
  const files = { "chapter.xhtml": Buffer.from(numbered(6_000)).toString("base64") };
  const opening = { files, chapters: ["chapter.xhtml"], columnCount: 2 } as const;
  await page.evaluate((book) => window.bookPages.open(book), opening);
  const columns = await page.evaluate(() => {
    const { body } = window.bookPages.shownPage();
    const { size = 0 } = document.querySelector("foliate-paginator") ?? {};
    return [...body.getClientRects()].filter(({ right }) => right <= size).length;
  });
  expect(columns).toBe(2);
  const shown = await page.evaluate(() => window.bookPages.walk());
  expect(shown.flat()).toEqual(Array.from({ length: 6_000 }, (_, word) => String(word)));
});

test("who turns back into a chapter keeps the text he sees when the window gets smaller", async ({
  page,
}) => {
  await showChapter(page, numbered(6_000));
  const pageInPiece = () =>
    page.evaluate(() => document.querySelector("foliate-paginator")?.page ?? 0);
  do await turn(page);
  while ((await pageInPiece()) > 1);
  await turn(page, "back"); // the last page of the piece before
  expect(await pageInPiece()).toBeGreaterThan(1);
  const before = await shownWords(page);
  const sentence = String(Math.floor(Number(before[0]) / 50) * 50); // each paragraph is one, and the page can begin in it
  await page.setViewportSize({ width: 300, height: 250 });
  // Both at once: for a moment the window is already small, and its pages are still the old ones.
  const keepsText = async (): Promise<boolean> => {
    const words = await shownWords(page);
    return words.length < before.length && words[0] === sentence;
  };
  await expect.poll(keepsText).toBe(true);
});

test("a line that hangs over from the page before takes no turn back", async ({ page }) => {
  // The book moves each line out of its place, and the edge of the page goes through the middle of a large letter.
  const hanging = '<p style="position: relative; left: 250px; font-size: 60px">MMMM MMM</p>';
  await showChapter(page, chapterOf(hanging.repeat(60) + "<p>sea</p>".repeat(60)));
  const goneBack = await page.evaluate(async () => {
    const paginator = document.querySelector("foliate-paginator");
    if (paginator === null) throw new Error("No book is open.");
    const back: string[] = [];
    for (let count = 0; count < 4; count += 1) {
      await window.bookPages.turn("forward");
      const { page: turned } = paginator;
      paginator.render();
      if (paginator.page !== turned) back.push(`${String(turned)} to ${String(paginator.page)}`);
    }
    return back;
  });
  expect(goneBack).toEqual([]);
});

test("a part that the reader opens is seen to its end, also by a turn at the same moment", async ({
  page,
}) => {
  const hidden = `<details><summary>0</summary><p>${wordsFrom(1, 999)}</p></details>`;
  await showChapter(page, chapterOf(`${hidden}<p>1000</p>`));
  const shown = await page.evaluate(() => {
    const details = window.bookPages.shownPage().querySelector("details");
    if (details === null) throw new Error("The chapter has no part that opens.");
    details.open = true;
    return window.bookPages.walk();
  });
  expect(shown.flat()).toEqual(Array.from({ length: 1_001 }, (_, word) => String(word)));
});

test("a turn counts the pages anew only when the text has grown", async ({ page }) => {
  await showChapter(page, numbered(6_000));
  const counts = await page.evaluate(async () => {
    const paginator = document.querySelector("foliate-paginator");
    if (paginator === null) throw new Error("No book is open.");
    let measured = 0;
    const measure = paginator.measure.bind(paginator);
    paginator.measure = () => {
      measured += 1;
      measure();
    };
    const counts: number[] = [];
    const turnTwice = async (): Promise<void> => {
      for (let count = 0; count < 2; count += 1) await window.bookPages.turn("forward");
      counts.push(measured);
    };
    await turnTwice();
    const [first] = window.bookPages.shownPage().body.children;
    first?.append(" more".repeat(3_000));
    await turnTwice();
    return counts;
  });
  expect(counts).toEqual([0, 1]);
});

test("a page that rests asks for no frame and starts no timer", async ({ page }) => {
  await openBook(page, readSampleFiles(LONG_BOOK));
  await turn(page);
  await page.waitForTimeout(500);
  const asked = await page.evaluate(async () => {
    const asked: string[] = [];
    const wait = window.setTimeout.bind(window);
    const inFrame = window.bookPages.shownPage().defaultView;
    for (const own of [window, inFrame]) {
      if (own === null) continue;
      own.requestAnimationFrame = () => asked.push("frame");
      own.setInterval = (() => asked.push("interval")) as unknown as typeof own.setInterval; // because nobody uses its answer
      own.setTimeout = (() => asked.push("timeout")) as unknown as typeof own.setTimeout; // because of the same
    }
    await new Promise((resolve) => wait(resolve, 1_000));
    return asked;
  });
  expect(asked).toEqual([]);
});

test("pages that are closed in the middle of a turn stay closed, and no turn is left hanging", async ({
  page,
}) => {
  const files = readSampleFiles("alice");
  // After each of the first turns: some of the next ones only move the page, some bring another piece or chapter.
  for (let before = 0; before < 14; before += 1) {
    await openBook(page, files);
    const isEmpty = await page.evaluate(async (count) => {
      const turns = Array.from({ length: 30 }, () => window.bookPages.turn("forward"));
      await turns[count];
      window.bookPages.close();
      await Promise.all(turns);
      return document.querySelector("main")?.childElementCount === 0;
    }, before);
    expect(isEmpty).toBe(true);
  }
});
