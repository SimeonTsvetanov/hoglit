// A renderer without a browser, so that the kit can be tried where there is none, and the same renderer with one fault at a
// time. For the test of the kit only: a promise that no broken renderer breaks would prove nothing.
import type { Publication } from "../publication.ts";
import { ESCAPE_HOST, ESCAPE_MESSAGE, type RendererBench } from "./renderer-kit.ts";

/** The steps of the made-up renderer. Each of them can be replaced by a wrong one. */
interface Steps {
  /** Chooses the chapter to show. */
  readonly choose: (chapter: number | undefined) => number;
  /** Takes out of a chapter what may not be shown. */
  readonly clean: (html: string) => string;
  /** What is left in the host when the chapter cannot be read. */
  readonly leftAfterFailure: string;
  /** What is left in the host after the end. */
  readonly leftAfterClose: string;
  /** What a second `close` does. */
  readonly closeAgain: () => void;
  /** What closing the pages does to the book, which is not theirs: nothing. */
  readonly touchBook: (book: Publication) => void;
}

const SOUND: Steps = {
  choose: (chapter = 0) => chapter,
  clean: (html) => /<p>.*<\/p>/.exec(html)?.[0] ?? "",
  leftAfterFailure: "",
  leftAfterClose: "",
  closeAgain: () => undefined,
  touchBook: () => undefined,
};

/** Creates a bench on which every promise of the kit holds or, with a wrong step, not. */
export function createSlateBench(own: Partial<Steps> = {}): RendererBench {
  const steps = { ...SOUND, ...own };
  /** What is written on the slate: the host of this renderer. */
  let slate = "";
  return {
    open: async ({ publication, place }) => {
      const chapter = await publication.loadChapter(steps.choose(place?.chapter));
      if (!chapter.ok) {
        slate = steps.leftAfterFailure;
        return chapter;
      }
      slate = steps.clean(chapter.value.html);
      let isOpen = true;
      const close = (): void => {
        if (!isOpen) {
          steps.closeAgain();
          return;
        }
        isOpen = false;
        slate = steps.leftAfterClose;
        steps.touchBook(publication);
      };
      return { ok: true, value: { close } };
    },
    read: () => slate.replaceAll(/<[^>]*>/g, ""),
    isEmpty: () => slate === "",
    // A browser would run and fetch what stands there.
    listEscapes: () =>
      Promise.resolve([ESCAPE_MESSAGE, ESCAPE_HOST].filter((sign) => slate.includes(sign))),
  };
}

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
    breaks: [SAFE, CHOOSES],
  },
  {
    fault: "always begins at the beginning",
    bench: createSlateBench({ choose: () => 0 }),
    breaks: [SAFE, CHOOSES], // because the chapter that tries to get out is the second one
  },
  {
    fault: "begins with the last chapter when nobody says where",
    bench: createSlateBench({ choose: (chapter = 1) => chapter }),
    breaks: [CHOOSES],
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
];
