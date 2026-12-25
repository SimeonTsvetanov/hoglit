// The part of the renderer kit about the bare text of a chapter: whoever finds a word in it can find it on the pages.
import type { KitCheck } from "../kit.ts";
import type { SelectedText } from "../page-marks.ts";
import type { OpenPages } from "../page-renderer.ts";
import type { ChapterDocument, Publication } from "../publication.ts";
import { assertEqual, assertFails, valueOf } from "./assertions.ts";
import {
  beginningOf,
  createBook,
  optionsWith,
  type RendererBench,
  UNREADABLE,
} from "./renderer-bench.ts";

const SHOWN = "The sea was calm that day.";
const LINES = ["A wall stood there.", "The hedgehog walked along it.", "It was evening."];
/** Words of the second line with markup in the middle of them. */
const LAST_LINES = `<p>${LINES[0] ?? ""}</p><p>The hedge<b>hog</b> walked along it.</p><p>${LINES[2] ?? ""}</p>`;

const chapterOf = (body: string): ChapterDocument => ({
  html: `<html lang="en"><body>${body}</body></html>`,
  styles: [],
});
const CHAPTERS = [chapterOf(`<p>${SHOWN}</p>`), chapterOf(LAST_LINES), chapterOf("<p>Gone.</p>")];

/** Opens the book for one check, and closes its pages after it. Its third chapter cannot be read. */
async function withBook(
  { open }: RendererBench,
  check: (pages: OpenPages, told: readonly (SelectedText | undefined)[]) => Promise<void>,
): Promise<void> {
  const { loadChapter } = createBook(CHAPTERS);
  const own: Partial<Publication> = {
    loadChapter: (chapter) =>
      chapter === 2 ? Promise.resolve({ ok: false, error: UNREADABLE }) : loadChapter(chapter),
  };
  const told: (SelectedText | undefined)[] = [];
  const onSelect = (selected: SelectedText | undefined): void => void told.push(selected);
  const book = optionsWith(createBook(CHAPTERS, own));
  const pages = valueOf(await open({ ...book, place: beginningOf(0), onSelect }), "the pages");
  try {
    await check(pages, told);
  } finally {
    pages.close();
  }
}

/** Every promise about the text, for `RENDERER_KIT`. */
export const TEXT_PROMISES: readonly KitCheck<RendererBench>[] = [
  {
    promise: "reads the text of any chapter and where its lines begin, and moves no page for it",
    run: (bench: RendererBench): Promise<void> =>
      withBook(bench, async (pages) => {
        const { text, lines, language } = valueOf(await pages.readText(1), "the text");
        const read = lines.map((start, index) => text.slice(start, lines[index + 1]).trim());
        assertEqual(read, LINES, "The lines of the chapter");
        assertEqual(language, "en", "Its language");
        assertFails(await pages.readText(2), UNREADABLE.code);
        assertEqual(bench.read().trim(), SHOWN, "What the pages show after it");
      }),
  },
  {
    promise: "counts in the text of a chapter as it does in its places",
    run: (bench: RendererBench): Promise<void> =>
      withBook(bench, async (pages, told) => {
        const words = "calm that";
        await bench.select(words);
        const at = told.at(-1)?.from.charactersBefore;
        const { text } = valueOf(await pages.readText(0), "the text");
        assertEqual(text.indexOf(words), at, "Where the selected words stand in the text");
      }),
  },
];
