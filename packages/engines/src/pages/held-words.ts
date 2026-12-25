// Selecting with a finger, as on every phone: hold a word and it is selected, with a handle at each side; go on without letting go
// and more words join; drag a handle to have more or fewer letters. All of it is ours and not of the browser. In the locked
// frame of a book Chrome on Android shows its handles only after a second gesture, Safari hears no finger there at all, and
// each brings a menu of its own over ours. So the letters are painted with a highlight, and the browser selects nothing.
import {
  type Caret,
  compareCarets,
  findCaret,
  lettersBetween,
  type Point,
  type Word,
  wordAround,
} from "./carets.ts";
import { type ToFrame, wayIntoFrame } from "./frame-point.ts";
import { followHold } from "./follow-hold.ts";
import { edgesOf, isOnPage } from "./selection-edges.ts";
import { createHandles } from "./selection-handles.ts";

/** The words that a finger has selected. */
export interface HeldWords {
  readonly range: () => Range | undefined;
  readonly end: () => void;
}

/** Where the finger arrives, and who hears of it. */
interface HeldWordsPath {
  readonly frame: Document;
  /** What the finger touches: the frame, or the veil over it. */
  readonly target: Document | HTMLElement;
  /** From a point that `target` tells into the frame. */
  readonly fromTarget: ToFrame;
  /** Called when the finger begins to change what is selected. */
  readonly onChange: () => void;
  /** Called when it has let go, also when it held no word: then it was no tap either. */
  readonly onRest: () => void;
}

const HELD_WORDS = "held-words";
/** Under this name the style of the page tells the handles their colour. */
const COLOUR = "--held-words";

/** Returns the style of what a finger has selected: a breath of the colour of the handles, under letters that keep theirs. */
export function styleOfHeldWords(colour: string): string {
  return `html { ${COLOUR}: ${colour}; }
  ::highlight(${HELD_WORDS}) { background-color: color-mix(in srgb, ${colour} 28%, transparent); }`;
}

/** Says whether the browser can paint it. Firefox before 140 cannot, and then selects by itself. */
export function canHoldWords(frame: Document): boolean {
  const view = frame.defaultView;
  return view !== null && "highlights" in view.CSS;
}

/** Selects what a finger holds in a frame. */
export function holdWords(path: HeldWordsPath): HeldWords {
  const { frame, target, fromTarget, onChange, onRest } = path;
  const fromWindow = wayIntoFrame(frame);
  const root = rootAround(frame);
  const pages = root.host as HTMLElement; // because the paginator is one
  let held: Word | undefined;
  /** The other edge, which stays while a handle is dragged. */
  let fixed: Caret | undefined;

  const caretAt = (way: ToFrame, at: Point): Caret | undefined => findCaret(frame, way(at.x, at.y));
  const show = (from: Caret, to: Caret): void => {
    const range = lettersBetween(from, to);
    if (range.collapsed) return; // a letter at least stays selected
    const edges = edgesOf(range);
    if (edges === undefined || !isOnPage(edges.from, pages) || !isOnPage(edges.to, pages)) return;
    held = compareCarets(from, to) > 0 ? { from: to, to: from } : { from, to };
    paint(frame, range);
    handles.place(edges, colourOf(frame));
    staysWhile.begin();
  };
  const handles = createHandles(root, {
    onStart: (edge) => {
      fixed = edge === "from" ? held?.to : held?.from;
      onChange();
    },
    onMove: (at) => {
      const caret = caretAt(fromWindow, at);
      if (caret && fixed) show(fixed, caret);
    },
    onEnd: onRest,
  });

  followHold(target, frame, {
    onHold: (at) => {
      const caret = caretAt(fromTarget, at);
      const word = caret && wordAround(caret);
      if (word === undefined || word.from.offset === word.to.offset) return undefined;
      frame.getSelection()?.removeAllRanges(); // what a mouse has selected before
      onChange();
      show(word.from, word.to);
      return (next) => {
        const nextCaret = caretAt(fromTarget, next);
        if (nextCaret) show(...stretch(word, wordAround(nextCaret)));
      };
    },
    onRest,
  });

  const end = (): void => {
    if (held === undefined) return;
    held = undefined;
    fixed = undefined;
    frame.defaultView?.CSS.highlights.delete(HELD_WORDS);
    handles.hide();
    staysWhile.end();
  };
  // In a window of another size every letter goes to another place.
  const staysWhile = watchSize(pages, () => {
    end();
    onRest();
  });
  return { range: () => held && lettersBetween(held.from, held.to), end };
}

/** Returns both ends of all from one word to another. The first stays selected, whichever way the finger goes on. */
function stretch(word: Word, other: Word): readonly [from: Caret, to: Caret] {
  if (compareCarets(other.from, word.from) < 0) return [other.from, word.to];
  return [word.from, compareCarets(other.to, word.to) > 0 ? other.to : word.to];
}

function colourOf({ documentElement, defaultView }: Document): string {
  return defaultView?.getComputedStyle(documentElement).getPropertyValue(COLOUR).trim() ?? "";
}

/** Returns the root of the paginator, in which the frame stands. What we put there goes with it. */
function rootAround({ defaultView }: Document): ShadowRoot {
  const root = defaultView?.frameElement?.getRootNode();
  if (root instanceof ShadowRoot) return root;
  throw new Error("The frame of the pages is gone. Listen in it on `load`.");
}

/** Tells once when an element gets another size after `begin`. */
function watchSize(
  element: HTMLElement,
  onResize: () => void,
): { readonly begin: () => void; readonly end: () => void } {
  let size = "";
  const read = (): string => `${String(element.clientWidth)} ${String(element.clientHeight)}`;
  const observer = new ResizeObserver(() => {
    if (read() !== size) onResize();
  });
  return {
    begin: () => {
      size = read();
      observer.observe(element);
    },
    end: () => {
      observer.disconnect();
    },
  };
}

function paint({ defaultView }: Document, range: Range): void {
  if (defaultView === null) return;
  // Of its own window: it refuses one that was made in ours.
  const highlight = new defaultView.Highlight(range);
  highlight.priority = 1_000_000; // over every mark
  defaultView.CSS.highlights.set(HELD_WORDS, highlight);
}
