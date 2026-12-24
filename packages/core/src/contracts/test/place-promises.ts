// The part of the renderer kit about places: the reader comes back to the same sentence, whatever the pages look like.
import type { KitCheck } from "../kit.ts";
import type { Locator } from "../locator.ts";
import type { OpenPages, PageDress } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import { assertEqual, assertFails, valueOf } from "./assertions.ts";
import {
  beginningOf,
  createBook,
  optionsWith,
  PLAIN_DRESS,
  type RendererBench,
  roughPlace,
  UNREADABLE,
} from "./renderer-bench.ts";

/** The sentences of the two chapters, each with a number that says which one it is. */
const TELL: readonly ((number: number) => string)[] = [
  (number) =>
    `Hedgehog ${String(number)} walks along the wall and looks for the door of its house.`,
  (number) => `Таралеж ${String(number)} върви край стената и търси вратата на своята къща.`,
];
/** So many that a renderer that cuts long chapters into pieces cuts these. */
const SENTENCES = 320;
const SENTENCES_IN_PARAGRAPH = 4;

function writeChapter(tell: (number: number) => string, chapter: number): ChapterDocument {
  const paragraphs = Array.from({ length: SENTENCES / SENTENCES_IN_PARAGRAPH }, (_, paragraph) =>
    Array.from({ length: SENTENCES_IN_PARAGRAPH }, (_, index) =>
      tell(paragraph * SENTENCES_IN_PARAGRAPH + index),
    ).join(" "),
  );
  const text = paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("");
  return {
    html: `<html lang="${chapter === 0 ? "en" : "bg"}"><body>${text}</body></html>`,
    styles: [],
  };
}

const CHAPTERS = TELL.map(writeChapter);

/** What the reader does to the pages, one after another and without a turn. */
const CHANGES: readonly (Partial<PageDress> & { readonly window?: readonly [number, number] })[] = [
  { size: 26 },
  { font: { name: "sans-serif", files: [] } },
  { window: [0.7, 0.6] },
  { lineSpacing: 2 },
  { window: [1, 0.5] },
  { size: 14, lineSpacing: 1.2 },
  { margins: 60 },
  { textColour: "#eee", linkColour: "#fc8", paperColour: "#111" },
  { usesPublisherStyle: false },
  { window: [1, 1] },
];

/** Without spaces and soft hyphens: where the page breaks a line, nobody can say which space stands there. */
const lettersOf = (text: string): string => text.replaceAll(/[\s\u00ad]/g, "");

/** Tells whether the pages begin with a place. When little text follows there, it has to be all of it. */
function beginsWith(shown: string, { around }: Locator): boolean {
  const [page, words] = [lettersOf(shown), lettersOf(around.after)];
  return page !== "" && (page.startsWith(words) || words.startsWith(page));
}

/**
 * Goes to ten spots of a book, turns twice, and changes the pages in ten ways; then closes the book and opens it anew, as
 * it looks now, at the place that was told after the turns.
 *
 * @returns One line for each time that a place was lost, with what happened. None when every place survives.
 */
export async function findLostPlaces(
  bench: RendererBench,
  publication: Publication,
): Promise<readonly string[]> {
  const lost: string[] = [];
  const openAt = async (place: Locator, dress = PLAIN_DRESS): Promise<OpenPages> =>
    valueOf(await bench.open({ ...optionsWith(publication), place, dress }), "the pages");

  for (let spot = 0; spot < 10; spot += 1) {
    const share = ((spot + 0.4) / 10) * publication.chapterCount;
    const chapter = Math.floor(share);
    const pages = await openAt(roughPlace(chapter, share - chapter));
    const saved = await turnToText(bench, pages);
    const check = (now: OpenPages, when: string): void => {
      const { place } = now.shown();
      const shown = bench.read();
      // Where only pictures follow, there are no words to begin with.
      const isThere = saved.around.after === "" ? shown === "" : beginsWith(shown, saved);
      if (isThere && isSame(place, saved)) return;
      const words = `the page is "${shown.slice(0, 40)}", the place "${place.around.after}"`;
      lost.push(`"${saved.around.after}" ${when}: ${words}`);
    };
    const lastDress = await changePages(bench, pages, (when) => {
      check(pages, when);
    });
    pages.close();
    const again = await openAt(saved, lastDress);
    check(again, "opened anew in the new dress");
    again.close();
  }
  return lost;
}

const isSame = (a: Locator, b: Locator): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Turns twice, and further where only a picture stands: a place is a letter. Returns it as it comes out of the storage. */
async function turnToText({ read }: RendererBench, pages: OpenPages): Promise<Locator> {
  await pages.turn("forward");
  let shown = valueOf(await pages.turn("forward"), "a turn");
  while (read() === "" && !shown.isEnd) shown = valueOf(await pages.turn("forward"), "a turn");
  return JSON.parse(JSON.stringify(shown.place)) as Locator; // because it was one a moment ago
}

/** Makes each of the {@link CHANGES} and tells of it. Returns the dress that the pages wear in the end. */
async function changePages(
  { resize }: RendererBench,
  pages: OpenPages,
  tell: (when: string) => void,
): Promise<PageDress> {
  let dress = PLAIN_DRESS;
  for (const { window, ...change } of CHANGES) {
    dress = { ...dress, ...change };
    if (window === undefined) await pages.wear(dress);
    else await resize({ width: window[0], height: window[1] });
    tell(`after ${JSON.stringify(window ?? change)}`);
  }
  return dress;
}

/** Makes sure that the place is the beginning of one of our sentences, and that the pages begin with it or inside it. */
function assertBeginsInSentence(shown: string, { chapter, around }: Locator): void {
  const [, number] = /^(?:Hedgehog|Таралеж) (\d+) /.exec(around.after) ?? [];
  const sentence = number === undefined ? "" : lettersOf(TELL[chapter]?.(Number(number)) ?? "");
  const page = lettersOf(shown);
  const isInside = sentence.split("").some((_, from) => page.startsWith(sentence.slice(from)));
  if (isInside) return;
  throw new Error(
    `The place should be the beginning of the sentence at the top of the page, but it is "${around.after}", and the page ` +
      `is "${shown.slice(0, 80)}".`,
  );
}

/** Every promise about places, for `RENDERER_KIT`. */
export const PLACE_PROMISES: readonly KitCheck<RendererBench>[] = [
  {
    promise:
      "begins with the same sentence in every size, font and window, and when it is opened there anew",
    run: async (bench: RendererBench): Promise<void> => {
      assertEqual(await findLostPlaces(bench, createBook(CHAPTERS)), [], "The lost places");
    },
  },
  {
    promise: "tells after each turn the beginning of the sentence with which the page begins",
    run: async (bench: RendererBench): Promise<void> => {
      const pages = valueOf(await bench.open(optionsWith(createBook(CHAPTERS))), "the pages");
      try {
        assertBeginsInSentence(bench.read(), pages.shown().place);
        for (const way of [...Array<"forward">(9).fill("forward"), "back", "back"] as const) {
          const { place } = valueOf(await pages.turn(way), "a turn");
          assertBeginsInSentence(bench.read(), place);
          assertEqual(pages.shown().place, place, "The place that is shown after a turn");
        }
      } finally {
        pages.close();
      }
    },
  },
  {
    promise: "goes to a place in another chapter, and stays where it is when that cannot be read",
    run: async (bench: RendererBench): Promise<void> => {
      let isReadable = false;
      const { loadChapter } = createBook(CHAPTERS);
      const book = createBook(CHAPTERS, {
        loadChapter: (chapter) =>
          chapter === 0 || isReadable
            ? loadChapter(chapter)
            : Promise.resolve({ ok: false, error: UNREADABLE }),
      });
      const pages = valueOf(await bench.open(optionsWith(book)), "the pages");
      try {
        await pages.turn("forward"); // stays where it is when the renderer shows a whole chapter as one page
        const { place } = pages.shown();
        const page = bench.read();
        assertFails(await pages.goTo(beginningOf(1)), UNREADABLE.code);
        assertEqual(bench.read(), page, "The page after the failure");
        assertEqual(pages.shown().place, place, "The place after the failure");
        isReadable = true;
        const there = valueOf(await pages.goTo(beginningOf(1)), "the other chapter");
        assertEqual(there.place.chapter, 1, "The chapter of the place");
        assertEqual(beginsWith(bench.read(), there.place), true, "Whether the page begins there");
        await pages.goTo(place);
        assertEqual(beginsWith(bench.read(), place), true, "Whether the page back there begins so");
      } finally {
        pages.close();
      }
    },
  },
];
