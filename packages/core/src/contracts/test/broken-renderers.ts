// The made-up renderer with one fault at a time. For the test of the kit only: a promise that no broken renderer breaks would
// prove nothing.
import { createSlateBench } from "./made-up-renderer.ts";
import { PLAIN_DRESS, type RendererBench } from "./renderer-bench.ts";

/** One renderer that is wrong on purpose. */
interface BrokenRenderer {
  /** What it does wrong, read after "a renderer that". */
  readonly fault: string;
  readonly bench: RendererBench;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

const SAFE = "runs no script of a book, and asks no address for anything";
const CHOOSES = "shows the chapter in which the place lies, and without a place the first one";
const FAILS = "hands on the failure of a chapter that cannot be read, and leaves its host empty";
const FORWARD = "shows every word once and in order on the way to the end, and stays there";
const BACK = "shows the same pages on the way back, and stays at the beginning";
const FAST = "counts every turn, also those that are asked for while another one is under way";
const GOES_ON =
  "keeps its page when the next chapter cannot be read, tells why, and goes on once it can";
const SURVIVES =
  "begins with the same sentence in every size, font and window, and when it is opened there anew";
const TELLS = "tells after each turn the beginning of the sentence with which the page begins";
const JUMPS = "goes to a place in another chapter, and stays where it is when that cannot be read";
const MARKS =
  "marks exactly the text that was selected, in every size, and leaves out what is gone";
const ENDS_SELECTION = "tells when nothing is selected any more";
const SEES = "names the marks that can be seen on the pages, and no other";
const READS = "reads the text of any chapter and where its lines begin, and moves no page for it";
const COUNTS = "counts in the text of a chapter as it does in its places";
const CLOSES = "empties its host when it is closed, also twice, and leaves the book open";

/** The renderers that the kit has to catch. */
export const BROKEN_RENDERERS: readonly BrokenRenderer[] = [
  {
    fault: "shows a chapter as the book has it",
    bench: createSlateBench({ clean: (html) => html }),
    breaks: [SAFE],
  },
  {
    fault: "is safe because it shows nothing",
    bench: createSlateBench({ clean: () => "" }),
    breaks: [SAFE, CHOOSES, FORWARD, GOES_ON, TELLS, JUMPS, MARKS, SEES, READS],
  },
  {
    fault: "always begins at the beginning",
    bench: createSlateBench({ choose: () => 0 }),
    breaks: [SAFE, CHOOSES], // because the chapter that tries to get out is the second one
  },
  {
    fault: "begins with the last chapter when nobody says where",
    bench: createSlateBench({ choose: (chapter = 1) => chapter }),
    breaks: [CHOOSES, FORWARD, BACK, GOES_ON, JUMPS],
  },
  {
    fault: "leaves an empty page behind when a chapter cannot be read",
    bench: createSlateBench({ leftAfterFailure: "<p></p>" }),
    breaks: [FAILS],
  },
  {
    fault: "leaves something behind when it is closed",
    bench: createSlateBench({ leftAfterClose: "<p></p>" }),
    breaks: [CLOSES],
  },
  {
    fault: "cannot be closed twice",
    bench: createSlateBench({
      closeAgain: () => {
        throw new Error("It is closed already.");
      },
    }),
    breaks: [CLOSES],
  },
  {
    fault: "closes the book, which belongs to somebody else",
    bench: createSlateBench({
      touchBook: ({ close }) => {
        close();
      },
    }),
    breaks: [CLOSES],
  },
  {
    fault: "leaves a page out",
    bench: createSlateBench({ step: (page, way) => page + 2 * way }),
    breaks: [FORWARD, BACK],
  },
  {
    fault: "turns back to the beginning of the chapter before",
    bench: createSlateBench({ pageFromBehind: () => 0 }),
    breaks: [BACK],
  },
  {
    fault: "never says that the end is reached",
    bench: createSlateBench({ isEnd: () => false }),
    breaks: [FORWARD, BACK, FAST],
  },
  {
    fault: "forgets where it is when it is asked for many turns at once",
    bench: createSlateBench({ isPatient: false }),
    breaks: [FAST],
  },
  {
    fault: "says nothing about a chapter that cannot be read",
    bench: createSlateBench({ tellFailure: (_, value) => ({ ok: true, value }) }),
    breaks: [GOES_ON, JUMPS],
  },
  {
    fault: "is empty after a turn into a chapter that cannot be read",
    bench: createSlateBench({ leftAfterFailedMove: () => "" }),
    breaks: [GOES_ON, JUMPS],
  },
  {
    fault: "goes on to the next page in a new dress",
    bench: createSlateBench({ layOutAnew: { dress: (page) => page + 1, window: (page) => page } }),
    breaks: [SURVIVES, MARKS],
  },
  {
    fault: "goes back to the beginning of the chapter in a new window",
    bench: createSlateBench({ layOutAnew: { dress: (page) => page, window: () => 0 } }),
    breaks: [SURVIVES],
  },
  {
    fault: "opens a place at the beginning of its chapter",
    bench: createSlateBench({ find: () => 0 }),
    breaks: [SURVIVES, JUMPS],
  },
  {
    fault: "finds a place only in the dress in which it was saved",
    bench: createSlateBench({ openIn: (page, { size }) => (size === PLAIN_DRESS.size ? page : 0) }),
    breaks: [SURVIVES],
  },
  {
    fault: "tells a place in the middle of a sentence",
    bench: createSlateBench({ tellsLater: 5 }),
    breaks: [SURVIVES, TELLS, JUMPS],
  },
  {
    fault: "marks one letter more than was selected",
    bench: createSlateBench({ marksTo: (end) => end + 1 }),
    breaks: [MARKS],
  },
  {
    fault: "marks a text that nobody has selected when the words are gone",
    bench: createSlateBench({ marksGoneWords: true }),
    breaks: [MARKS],
  },
  {
    fault: "keeps silent about the end of a selection",
    bench: createSlateBench({ tellsEnd: false }),
    breaks: [ENDS_SELECTION],
  },
  {
    fault: "names every mark on every page",
    bench: createSlateBench({ seesAll: true }),
    breaks: [SEES],
  },
  {
    fault: "does not say where a line of the text begins",
    bench: createSlateBench({ tellText: (text) => ({ ...text, lines: [0] }) }),
    breaks: [READS],
  },
  {
    fault: "shows the chapter whose text it reads",
    bench: createSlateBench({ readsAside: false }),
    breaks: [READS],
  },
  {
    fault: "leaves a letter out of the text",
    bench: createSlateBench({ tellText: (text) => ({ ...text, text: text.text.slice(1) }) }),
    breaks: [READS, COUNTS],
  },
];
