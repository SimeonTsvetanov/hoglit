// The part of the renderer kit about marks: what a reader has selected can be marked, and the mark stays on those very words.
import type { KitCheck } from "../kit.ts";
import type { SelectedText } from "../page-marks.ts";
import type { OpenPages } from "../page-renderer.ts";
import { assertEqual, valueOf } from "./assertions.ts";
import {
  beginningOf,
  createBook,
  KIT_TONE,
  optionsWith,
  PLAIN_DRESS,
  type RendererBench,
} from "./renderer-bench.ts";

/** Each word names its place, so that a letter too much is seen. The paragraphs fill several pages. */
const PARAGRAPHS = Array.from({ length: 12 }, (_, paragraph) =>
  Array.from({ length: 40 }, (_word, word) => `w${String(paragraph)}x${String(word)}`),
);
const HTML = PARAGRAPHS.map((words) => `<p>${words.join(" ")}</p>`).join("");
const SELECTED = PARAGRAPHS[0]?.slice(3, 9).join(" ") ?? "";

/** Opens the book for one check, and closes its pages after it. `told` gets every selection, in order. */
async function withBook(
  { open }: RendererBench,
  check: (pages: OpenPages, told: readonly (SelectedText | undefined)[]) => Promise<void>,
): Promise<void> {
  const book = createBook([{ html: `<html lang="en"><body>${HTML}</body></html>`, styles: [] }]);
  const told: (SelectedText | undefined)[] = [];
  const onSelect = (selected: SelectedText | undefined): void => void told.push(selected);
  const pages = valueOf(
    await open({ ...optionsWith(book), place: beginningOf(0), onSelect }),
    "the pages",
  );
  try {
    await check(pages, told);
  } finally {
    pages.close();
  }
}

/** Selects some words on the first page and returns what was told of them. */
async function select(
  bench: RendererBench,
  told: readonly (SelectedText | undefined)[],
): Promise<SelectedText> {
  await bench.select(SELECTED);
  const selected = told.at(-1);
  if (selected === undefined) throw new Error(`Nothing was told of the selected "${SELECTED}".`);
  return selected;
}

/** Every promise about marks, for `RENDERER_KIT`. */
export const MARK_PROMISES: readonly KitCheck<RendererBench>[] = [
  {
    promise: "marks exactly the text that was selected, in every size, and leaves out what is gone",
    run: (bench: RendererBench): Promise<void> =>
      withBook(bench, async (pages, told) => {
        const { words, from, to } = await select(bench, told);
        assertEqual(words, SELECTED, "The words that were told");
        assertEqual(bench.readMarked(), "", "What is marked before anybody marks");
        const gone = { ...from, around: { before: "qqqq zzzz", after: "jjjj kkkk" } };
        pages.mark([
          { id: "kept", tone: KIT_TONE, from, to },
          { id: "gone", tone: KIT_TONE, from: gone, to: gone },
          { id: "without a tone", from, to },
        ]);
        assertEqual(bench.readMarked(), SELECTED, "What is marked");
        await pages.wear({ ...PLAIN_DRESS, size: PLAIN_DRESS.size * 1.5 });
        assertEqual(bench.readMarked(), SELECTED, "What is marked in larger letters");
        pages.mark([]);
        assertEqual(bench.readMarked(), "", "What is marked when nothing is any more");
      }),
  },
  {
    promise: "tells when nothing is selected any more",
    run: (bench: RendererBench): Promise<void> =>
      withBook(bench, async (pages, told) => {
        await select(bench, told);
        pages.deselect();
        assertEqual(told.at(-1), undefined, "What was told last");
      }),
  },
  {
    promise: "names the marks that can be seen on the pages, and no other",
    run: (bench: RendererBench): Promise<void> =>
      withBook(bench, async (pages, told) => {
        const { from, to } = await select(bench, told);
        pages.deselect();
        pages.mark([
          { id: "highlight", tone: KIT_TONE, from, to },
          { id: "bookmark", from, to: from },
        ]);
        assertEqual(pages.seenMarks().toSorted(), ["bookmark", "highlight"], "The marks on page 1");
        valueOf(await pages.turn("forward"), "the turn");
        assertEqual(pages.seenMarks(), [], "The marks on page 2");
        valueOf(await pages.turn("back"), "the turn back");
        assertEqual(pages.seenMarks().length, 2, "How many marks page 1 has again");
      }),
  },
];
