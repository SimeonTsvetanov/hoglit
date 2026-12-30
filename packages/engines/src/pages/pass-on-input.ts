// What the reader does with his hands, handed from the pages to the app. The frame is a page of its own: a tap or a key in it
// is not heard outside, and it may run no script. So we listen in it from here, or on the veil over it where a browser does not
// call us in there. A tap is told the same either way. A key reaches the window either way, but the host only from the frame.
import type { PagesOptions, TappedLink } from "@app/core/contracts";
import type { Paginator } from "../vendor/foliate-js/paginator.js";
import { followFinger } from "./follow-finger.ts";
import { followFocus } from "./follow-focus.ts";
import type { PageSlide } from "./page-slide.ts";
import { selectThroughVeil } from "./select-through-veil.ts";
import type { ToFrame } from "./frame-point.ts";
import { canHoldWords, type HeldWords, holdWords } from "./held-words.ts";
import { followSelection, type SelectionFollower } from "./selected-text.ts";
import type { OpenPictureAt } from "./picture-glasses.ts";
import { linkOf, noteMarkNear } from "./tapped-link.ts";
import { isDeaf, layVeil, type Veil } from "./veil.ts";

/** Where the reader's hands are, and who wants to know. */
interface InputPath extends Pick<
  PagesOptions<HTMLElement>,
  "host" | "onTap" | "onSwipe" | "onMark" | "onLink"
> {
  /** The element around the frame: a tap on the margin beside the text lands on it. */
  readonly around: HTMLElement;
  /** What a finger pushes aside. Missing on a roll, which the browser moves by itself. */
  readonly turning?: { readonly paginator: Paginator; readonly slide: PageSlide };
  /** Hears which letters of the frame are selected, and that none are any more. */
  readonly onSelect: (selected: Range | undefined) => void;
  /** Finds the mark at a point of the frame. */
  readonly findMark: (x: number, y: number) => string | undefined;
  /** Opens the picture under a tap, when it can be looked at closely. */
  readonly openPicture: OpenPictureAt;
}

/** The hands of the reader, once somebody listens to them. */
interface InputListener {
  /** Listens over the text too, once its frame is there. */
  readonly listenIn: (frame: Document) => void;
  /** Ends the selection. */
  readonly deselect: () => void;
  readonly hasSelection: () => boolean;
}

/** Where a tap was in the window. */
interface Point {
  readonly x: number;
  readonly y: number;
}

/** Answers a tap on an element of the book, or beside the text, whichever way it was heard. */
type AnswerTap = (target: Element | null, at: Point) => void;

/** What answers a tap, Enter and Space by itself, so that they are not meant for the reading screen. */
const ANSWERS_ITSELF = "summary";

/** How far a pressed mouse may move, in CSS pixels, and still be a tap. The copied engine gives a finger as much. */
const STILL_A_TAP = 10;

/** Tells the app of each tap, swipe, key and selection, for as long as the element around the frame is there. */
export function passOnInput(path: InputPath): InputListener {
  const { around, host, onTap, onMark, onLink, onSelect } = path;
  let selection: SelectionFollower | undefined;
  let text: Document | undefined;
  const answerTap: AnswerTap = (target, at) => {
    if (selection?.takesTap() === true || findAnswering(target) !== null) return;
    const { left, width, top, height } = host.getBoundingClientRect();
    // Beside the text lies no mark and no link: a point there can be over the text of a page that is not shown.
    const { link, mark } = target && text ? findTouched(text, target, at, path) : {};
    if (link !== undefined) onLink?.(link);
    else if (mark !== undefined) onMark?.(mark, (at.y - top) / height);
    else {
      const across = Math.min(1, Math.max(0, (at.x - left) / width));
      if (target === null || !path.openPicture(target, across)) onTap(across);
    }
  };
  around.addEventListener("click", ({ clientX: x, clientY: y }) => {
    answerTap(null, { x, y });
  });
  const halfPress = followHalfPress(around);
  const listenIn = (frame: Document): void => {
    text = frame;
    let held: HeldWords | undefined;
    const following = followSelection(frame, around, () => held, onSelect);
    selection = following;
    const hold = (target: Document | HTMLElement, fromTarget: ToFrame): void => {
      if (!canHoldWords(frame)) return;
      held = holdWords({
        ...{ frame, target, fromTarget },
        onChange: following.startMaking,
        onRest: following.tellMade,
      });
    };
    if (isDeaf(frame)) {
      const veil = layVeil(frame);
      listenOnVeil(veil, answerTap);
      selectThroughVeil(veil, frame, following.tellMade);
      hold(veil.element, veil.toFrame);
      turnByHand(path, [veil.element], following.has);
      if (path.turning) followFocus(path.turning.paginator, frame);
      return; // because all the rest arrives in our page: a drag meets the veil, and a tap on it leaves the focus here for the keys
    }
    listenInFrame(frame, answerTap);
    halfPress.endIn(frame, answerTap);
    hold(frame, (x, y) => ({ x, y }));
    turnByHand(path, [frame, around], following.has); // also on the margins around the text
    passOnKeys(frame, host);
    passOnDrags(frame, around);
  };
  return {
    listenIn,
    deselect: () => selection?.end(),
    hasSelection: () => selection?.has() ?? false,
  };
}

/** Lets a finger push the page aside, wherever it touches one of these. */
function turnByHand(
  { turning, onSwipe }: Pick<InputPath, "turning" | "onSwipe">,
  targets: readonly (Document | HTMLElement)[],
  hasSelection: () => boolean,
): void {
  if (turning === undefined) return;
  for (const target of targets) followFinger(target, { ...turning, onSwipe }, hasSelection);
}

/**
 * Finds what of the text a tap means, for whoever listens: a link under the finger first, then a mark of the reader, and only
 * then the mark of a note beside the finger.
 *
 * @param at - In the window. A frame counts from its own edge, which lies far outside while a later page is shown.
 */
function findTouched(
  frame: Document,
  target: Element,
  at: Point,
  { onMark, onLink, findMark }: Pick<InputPath, "onMark" | "onLink" | "findMark">,
): { readonly link?: TappedLink | undefined; readonly mark?: string | undefined } {
  const box = frameOf(frame)?.getBoundingClientRect();
  if (box === undefined) return {};
  const [x, y] = [at.x - box.left, at.y - box.top];
  const mark = onMark && findMark(x, y);
  if (!onLink) return { mark };
  return {
    mark,
    link: linkOf(target) ?? (mark === undefined ? noteMarkNear(frame, x, y) : undefined),
  };
}

/**
 * Lets Tab stop in the frame only while something there answers a key by itself. Else the focus would go into the frame, where
 * nobody can see it. A tap still brings it there, and the keys go on to the app from there too.
 */
export function chooseTabStop(frame: Document): void {
  const element = frameOf(frame);
  if (element === undefined) return;
  element.tabIndex = frame.querySelector(ANSWERS_ITSELF) === null ? -1 : 0;
}

/** Returns the element of the app in which a frame stands. */
function frameOf({ defaultView }: Document): HTMLElement | undefined {
  return (defaultView?.frameElement as HTMLElement | null | undefined) ?? undefined; // because it is an <iframe>
}

/** Hears taps in the frame itself. */
function listenInFrame(frame: Document, answerTap: AnswerTap): void {
  // On the root element and not on the document: by its source, Playwright's WebKit makes a click of a finger only over an
  // element that listens for one.
  frame.documentElement.addEventListener("click", ({ clientX, clientY, target }) => {
    // The frame is as wide as all pages together and moves under the window, so its own left edge is far outside.
    const { left = 0, top = 0 } = frameOf(frame)?.getBoundingClientRect() ?? {};
    answerTap(target as Element, { x: left + clientX, y: top + clientY }); // because a click always lands on an element
  });
}

/**
 * Hears a press of the mouse that begins beside the text and ends in it. While a new chapter comes into the frame, a press meets
 * the paginator, and a moment later the release meets the chapter. The browser makes no click of these two halves.
 */
function followHalfPress(around: HTMLElement): {
  readonly endIn: (frame: Document, answerTap: AnswerTap) => void;
} {
  let pressed: { readonly x: number; readonly y: number } | undefined;
  around.addEventListener("mousedown", ({ clientX: x, clientY: y }) => {
    pressed = { x, y };
  });
  around.addEventListener("mouseup", () => (pressed = undefined)); // a whole press, which gives a click of its own
  return {
    endIn: (frame, answerTap) => {
      frame.addEventListener("mousedown", () => (pressed = undefined));
      frame.addEventListener("mouseup", ({ clientX, clientY, target }) => {
        const from = pressed;
        pressed = undefined;
        const box = frameOf(frame)?.getBoundingClientRect();
        if (from === undefined || box === undefined) return;
        const at = { x: box.left + clientX, y: box.top + clientY };
        if (Math.hypot(at.x - from.x, at.y - from.y) > STILL_A_TAP) return;
        answerTap(target as Element, at); // because a release always lands on an element
      });
    },
  };
}

/** Hears taps over the frame, and opens the `<summary>` below, which the browser cannot do through the veil. */
function listenOnVeil({ element, findGlass, findUnder }: Veil, answerTap: AnswerTap): void {
  let pressed: { readonly x: number; readonly y: number } | undefined;
  element.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
    pressed = { x, y };
  });
  element.addEventListener("click", (event) => {
    event.stopPropagation(); // because we listen on the paginator around it too, and would tell this one twice
    const { clientX: x, clientY: y, detail: clicks } = event;
    // A click that comes without a finger or a mouse counts 0. `pressed` is then still that of a press which gave no click.
    const from = clicks === 0 ? undefined : pressed;
    pressed = undefined;
    if (from !== undefined && Math.hypot(x - from.x, y - from.y) > STILL_A_TAP) return;
    const glass = findGlass(x, y);
    if (glass !== undefined) {
      glass.click();
      return;
    }
    const target = findUnder(x, y);
    findAnswering(target)?.click();
    answerTap(target, { x, y });
  });
}

/** Sends each key on from the host, as if it had been pressed there. */
function passOnKeys(frame: Document, host: HTMLElement): void {
  frame.addEventListener("keydown", (event) => {
    const { key, target } = event;
    if ((key === "Enter" || key === " ") && findAnswering(target as Element) !== null) return; // because a key always lands on an element
    passOn(event, new KeyboardEvent(event.type, event), host);
  });
}

/** Sends the four events of a drag on, so that a file can be dropped on an open book. The frame would keep them to itself. */
function passOnDrags(frame: Document, around: HTMLElement): void {
  const passOnDrag = (event: DragEvent): void => {
    passOn(event, new DragEvent(event.type, event), around);
  };
  let entered: EventTarget | null = null;
  frame.addEventListener("dragenter", (event) => {
    entered = event.target;
    passOnDrag(event);
  });
  frame.addEventListener("dragover", passOnDrag);
  frame.addEventListener("drop", passOnDrag);
  frame.addEventListener("dragleave", (event) => {
    // The next element is entered before the last one is left. So any other one is left for its neighbour in the book.
    if (event.target === entered) passOnDrag(event);
  });
}

/**
 * Tells our page of an event in the frame, with a copy, because an event cannot move to another page. Whoever takes the copy with
 * `preventDefault` keeps the event from the browser too.
 */
function passOn(event: Event, copy: Event, target: HTMLElement): void {
  const isTaken = !target.dispatchEvent(copy);
  if (isTaken) event.preventDefault();
}

/** Returns the one of {@link ANSWERS_ITSELF} in which an element stands, or `null`. */
function findAnswering(target: Element | null): HTMLElement | null {
  return target?.closest<HTMLElement>(ANSWERS_ITSELF) ?? null;
}
