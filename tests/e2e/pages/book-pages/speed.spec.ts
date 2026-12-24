// How fast the pages turn and a place opens, in Chromium. The numbers of one computer stand in the card of engine.pages. The
// lines here are those of docs/WAVE-1.md, W1-19 and W1-23.
//
// The computer has other work beside a test, and that makes a single measurement slow now and then. What is slow by our own
// fault is slow each time. So a line counts as missed when it is missed in all of three tries.
//
// With `E2E_SLOWED=4` the processor is slowed four times, no line is checked, and every number is written down.
//
// In Chromium alone, as W1-19 asks: a computer of GitHub has two processors for all browsers, and its numbers mean nothing for
// a phone. That the other two turn at all, turning.spec.ts sees.
import { roughPlace } from "@app/core/contracts/kit";
import type { Page } from "@playwright/test";
import { test } from "../../support/test.ts";
import { AT_NIGHT, CHROMIUM_ALONE, RUN } from "../../support/run-settings.ts";
import type { Frames } from "./frames.ts";
import { chapterOf, dotFiles } from "./made-up-chapter.ts";
import { openPage } from "./open-page.ts";
import { listChapters, readSampleFiles, type SampleFiles } from "./sample-files.ts";

// One after another: two at once would slow each other. And three tries of ten seconds need their time.
test.describe.configure({ mode: "default", timeout: 120_000 });
test.use({ viewport: { width: 412, height: 915 } });
test.beforeEach(async ({ page }) => {
  await openPage(page, { hasPolicy: true });
  if (RUN.slowed === undefined) return;
  const tools = await page.context().newCDPSession(page);
  await tools.send("Emulation.setCPUThrottlingRate", { rate: RUN.slowed });
});

const TRIES = 3;
const ONLY_HERE = { tag: [CHROMIUM_ALONE, AT_NIGHT] };

const files = readSampleFiles("walden-economy");
const LONGEST = { files, chapters: listChapters(files) };

/** Measures until a try reaches its line, three times at most. When the run is slowed, it writes all three down instead. */
async function checkLine<Measured>(
  measure: () => Promise<Measured>,
  isReached: (measured: Measured) => boolean,
): Promise<void> {
  const tries: Measured[] = [];
  while (tries.length < TRIES) {
    const measured = await measure();
    if (RUN.slowed === undefined && isReached(measured)) return;
    tries.push(measured);
  }
  const numbers = JSON.stringify(tries);
  if (RUN.slowed === undefined) throw new Error(`The line was missed three times: ${numbers}.`);
  process.stdout.write(`${test.info().title}\n  slowed ${String(RUN.slowed)} times: ${numbers}\n`);
}

/** The reader mostly goes on, and sometimes looks something up behind him: so many turns go forward, and the rest back. */
const FORWARD = 60;

/** Turns in the longest sample, at an even pace and without waiting for a turn, as a finger does. */
const watchTurns = (
  page: Page,
  { turns, everyMs }: { readonly turns: number; readonly everyMs: number },
): Promise<Frames> =>
  page.evaluate(
    async ({ opening, count, pace, forward }) => {
      await window.bookPages.open(opening);
      await new Promise((resolve) => setTimeout(resolve, 300));
      return window.bookPages.watchFrames(async () => {
        const turned: Promise<boolean>[] = [];
        for (let done = 0; done < count; done += 1) {
          turned.push(window.bookPages.turn(done < forward ? "forward" : "back"));
          await new Promise((resolve) => setTimeout(resolve, pace));
        }
        await Promise.all(turned);
      });
    },
    { opening: LONGEST, count: turns, pace: everyMs, forward: FORWARD },
  );

test(
  "100 turns in the longest chapter: no frame over 50 ms, and 60 a second",
  ONLY_HERE,
  ({ page }) =>
    checkLine(
      () => watchTurns(page, { turns: 100, everyMs: 100 }),
      ({ longestPause, perSecond }) => longestPause <= 50 && Math.round(perSecond) >= 60,
    ),
);

test("50 fast taps in the longest chapter: no pause over 250 ms", ONLY_HERE, ({ page }) =>
  checkLine(
    () => watchTurns(page, { turns: 50, everyMs: 20 }),
    ({ longestPause }) => longestPause <= 250,
  ),
);

/** How long the second chapter takes to stand on the screen: by a turn from the end of the first one, and by a jump. */
const timeSecondChapter = (page: Page, all: SampleFiles, way: "turn" | "jump"): Promise<number> =>
  page.evaluate(
    async ({ opening, by }) => {
      const { open, timeToScreen, turn } = window.bookPages;
      if (by === "jump") return timeToScreen(() => open({ ...opening, chapter: 1 }));
      await open(opening);
      return timeToScreen(() => turn("forward"));
    },
    { opening: { files: all, chapters: ["first.xhtml", "second.xhtml"] }, by: way },
  );

const pack = (text: string): string => Buffer.from(text).toString("base64");
const FIRST = pack(chapterOf("<p>first</p>"));
/** A chapter with 419 small pictures, as one of the books of W1-02 had. */
const withPictures = (): SampleFiles => {
  const pictures = dotFiles(419, 300);
  const blocks = Object.keys(pictures).map(
    (name) => `<p>${"sea and sand ".repeat(20)}<img src="${name}" alt="dot"/></p>`,
  );
  return {
    ...pictures,
    "first.xhtml": FIRST,
    "second.xhtml": pack(chapterOf(blocks.join(""))),
  };
};
const longest = (): SampleFiles => ({
  ...files,
  "first.xhtml": FIRST,
  "second.xhtml": files[LONGEST.chapters[0] ?? ""] ?? "",
});

for (const [name, book] of [
  ["the longest chapter", longest],
  ["a chapter with 419 pictures", withPictures],
] as const) {
  for (const way of ["turn", "jump"] as const) {
    test(`${name} shows its first page in under 300 ms, by a ${way}`, ONLY_HERE, ({ page }) =>
      checkLine(
        () => timeSecondChapter(page, book(), way),
        (took) => took < 300,
      ),
    );
  }
}

test("a place in a chapter with 419 pictures opens in under a second", ONLY_HERE, ({ page }) =>
  checkLine(
    () =>
      page.evaluate(
        async (opening) => {
          const { open, shownWords, timeToScreen } = window.bookPages;
          const took = await timeToScreen(() => open(opening));
          return { took, words: shownWords().length };
        },
        {
          files: withPictures(),
          chapters: ["first.xhtml", "second.xhtml"],
          place: roughPlace(1, 0.7),
        },
      ),
    ({ took, words }) => took < 1_000 && words > 0,
  ),
);
