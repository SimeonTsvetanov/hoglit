// The part of the renderer kit about turning: every word once, whichever way the reader goes and however fast he taps.
import type { KitCheck } from "../kit.ts";
import type { TurnWay } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import { assertEqual, assertFails, valueOf } from "./assertions.ts";
import {
  createBook,
  optionsWith,
  type PagesOfKit,
  type RendererBench,
  UNREADABLE,
} from "./renderer-bench.ts";

/** How many words each chapter has. The second is long, so that a renderer that cuts long chapters into pieces cuts this one. */
const WORDS_IN_CHAPTER = [60, 4_000, 60] as const;
const WORDS_IN_PARAGRAPH = 80;
/** More turns than any window needs for so many words. */
const MOST_TURNS = 2_000;

/** The words of each chapter. Each names its place, such as "1.250", so a missing or a doubled one is seen. */
const CHAPTERS: readonly (readonly string[])[] = WORDS_IN_CHAPTER.map((count, chapter) =>
  Array.from({ length: count }, (_, word) => `${String(chapter)}.${String(word)}`),
);
const ALL_WORDS = CHAPTERS.flat();

function writeChapter(words: readonly string[]): ChapterDocument {
  const paragraphs = Array.from(
    { length: Math.ceil(words.length / WORDS_IN_PARAGRAPH) },
    (_, index) => words.slice(index * WORDS_IN_PARAGRAPH, (index + 1) * WORDS_IN_PARAGRAPH),
  );
  const text = paragraphs.map((part) => `<p>${part.join(" ")}</p>`).join("");
  return { html: `<html lang="en"><body>${text}</body></html>`, styles: [] };
}

/** Compares two long lists, and names the first entry that is wrong: all of them would hide it. */
function assertSameList(
  actual: readonly string[],
  expected: readonly string[],
  what: string,
): void {
  const wrong = expected.findIndex((entry, index) => actual[index] !== entry);
  if (wrong !== -1) {
    assertEqual(actual[wrong], expected[wrong], `${what}, number ${String(wrong)},`);
  }
  assertEqual(actual.length, expected.length, `The number of ${what}`);
}

const wordsOf = (text: string): readonly string[] => text.match(/\S+/g) ?? [];

/** Opens the book of numbered words for one check, and closes its pages after it. */
async function withWords(
  { open }: RendererBench,
  check: (pages: PagesOfKit) => Promise<void>,
  own: Partial<Publication> = {},
): Promise<void> {
  const book = createBook(CHAPTERS.map(writeChapter), own);
  const pages = valueOf(await open(optionsWith(book)), "the pages");
  try {
    await check(pages);
  } finally {
    pages.close();
  }
}

/** Turns once and tells whether the end of the book is there. */
async function turn(pages: PagesOfKit, way: TurnWay): Promise<boolean> {
  return valueOf(await pages.turn(way), `the turn ${way}`).isEnd;
}

/** Turns forward to the end, and returns the text of each page. */
async function readOn(pages: PagesOfKit, { read }: RendererBench): Promise<readonly string[]> {
  const texts = [read()];
  while (!(await turn(pages, "forward"))) {
    texts.push(read());
    if (texts.length > MOST_TURNS) throw new Error("The pages never say that the end is reached.");
  }
  return [...texts, read()];
}

/** Every promise about turning, for `RENDERER_KIT`. */
export const TURNING_PROMISES: readonly KitCheck<RendererBench>[] = [
  {
    promise: "shows every word once and in order on the way to the end, and stays there",
    run: (bench: RendererBench): Promise<void> =>
      withWords(bench, async (pages) => {
        const texts = await readOn(pages, bench);
        assertSameList(texts.flatMap(wordsOf), ALL_WORDS, "words on the way forward");
        assertEqual(await turn(pages, "forward"), true, "Whether the end is still the end");
        assertEqual(bench.read(), texts.at(-1), "The text after one turn too many");
      }),
  },
  {
    promise: "shows the same pages on the way back, and stays at the beginning",
    run: (bench: RendererBench): Promise<void> =>
      withWords(bench, async (pages) => {
        const there = await readOn(pages, bench);
        const back = [bench.read()];
        while (back.length < there.length) {
          assertEqual(await turn(pages, "back"), false, "Whether a page before the end is the end");
          back.unshift(bench.read());
        }
        assertSameList(back, there, "pages on the way back");
        await turn(pages, "back");
        assertEqual(bench.read(), there[0], "The text after one turn too many");
      }),
  },
  {
    promise: "counts every turn, also those that are asked for while another one is under way",
    run: (bench: RendererBench): Promise<void> =>
      withWords(bench, async (pages) => {
        const there = await readOn(pages, bench);
        const back = there.length - 1;
        const forward = Math.floor(back / 2);
        // All at once: to the beginning, and then half of the way to the end.
        const ways = [
          ...Array.from({ length: back }, (): TurnWay => "back"),
          ...Array.from({ length: forward }, (): TurnWay => "forward"),
        ];
        await Promise.all(ways.map((way) => turn(pages, way)));
        assertEqual(bench.read(), there[forward], "The text after many turns at once");
      }),
  },
  {
    promise:
      "keeps its page when the next chapter cannot be read, tells why, and goes on once it can",
    run: async (bench: RendererBench): Promise<void> => {
      let isReadable = false;
      const chapters = CHAPTERS.map(writeChapter);
      const { loadChapter } = createBook(chapters);
      const own: Partial<Publication> = {
        loadChapter: (chapter) =>
          chapter === 0 || isReadable
            ? loadChapter(chapter)
            : Promise.resolve({ ok: false, error: UNREADABLE }),
      };
      await withWords(
        bench,
        async (pages) => {
          let last = bench.read();
          let turned = await pages.turn("forward");
          for (let count = 1; turned.ok && count < MOST_TURNS; count += 1) {
            last = bench.read();
            turned = await pages.turn("forward");
          }
          assertFails(turned, UNREADABLE.code);
          assertEqual(bench.read(), last, "The text after the failure");
          isReadable = true;
          await turn(pages, "forward");
          const [first] = wordsOf(bench.read());
          assertEqual(
            first,
            CHAPTERS[1]?.[0],
            "The first word of the chapter that can be read again",
          );
        },
        own,
      );
    },
  },
];
