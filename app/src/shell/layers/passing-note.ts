// A note that passes: "Removed" with "Undo", or "3 books added". It stays a few seconds, fades by itself, and a touch anywhere
// else takes it away at once. Its time is a timer of the script and no time of a style file: a style can be held for ever by a
// phone that says it has a pointer (`hover`), or by a button that got the focus from a script (docs/DECISIONS.md, 2026-12-28).
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { isStill } from "../look/index.ts";
import { LONGEST_PAUSE_MS } from "./double-tap.ts";
import { actsWithoutPointer } from "./last-input.ts";

/** How long such a note stays: long enough to read one line and to reach its button. */
const STAYS_MS = 5000;
/** How long it takes to fade and blur. */
const FADES_MS = 260;
const BLURRED = "blur(0.375rem)";
/** Lets it fade. Resolved at once when nothing may move, or where nothing can. */
function fade(note: HTMLElement): { readonly gone: Promise<unknown>; readonly undo: () => void } {
  if (isStill() || !("animate" in note)) return { gone: Promise.resolve(), undo: () => undefined };
  const fading = note.animate(
    { opacity: ["1", "0"], filter: ["blur(0)", BLURRED] },
    { duration: FADES_MS, easing: "ease-in", fill: "forwards" },
  );
  return {
    gone: fading.finished,
    undo: () => {
      fading.cancel();
    },
  };
}

const isIn = (note: HTMLElement, what: EventTarget | null): boolean =>
  what instanceof Node && note.contains(what);

/** Whether a reader without a pointer stands in it: nobody takes a note from under them. */
const isStoodIn = (note: HTMLElement): boolean =>
  actsWithoutPointer() && isIn(note, document.activeElement);

/** What holds a note although its time is over. */
interface Holds {
  /** A mouse rests on it. No finger does: a phone says that for ever. */
  isUnderMouse: boolean;
  isTimeOver: boolean;
}

/** Hears what holds the note and what lets it go, and calls `go` when its time is over and nothing holds it. */
function hearHolds(note: HTMLElement, go: () => void, signal: AbortSignal): Holds {
  const holds: Holds = { isUnderMouse: false, isTimeOver: false };
  const heard = { passive: true, signal };
  note.addEventListener(
    "pointerenter",
    ({ pointerType }) => {
      holds.isUnderMouse = pointerType === "mouse";
    },
    heard,
  );
  note.addEventListener(
    "pointerleave",
    () => {
      holds.isUnderMouse = false;
      if (holds.isTimeOver && !isStoodIn(note)) go();
    },
    heard,
  );
  note.addEventListener(
    "focusout",
    ({ relatedTarget }) => {
      // The focus that goes on to another button of the note has not left it.
      if (holds.isTimeOver && !holds.isUnderMouse && !isIn(note, relatedTarget)) go();
    },
    heard,
  );
  return holds;
}

/**
 * Lets a note pass that is in the page already. After `staysMs` it fades and `onGone` is called once: whoever drew the note takes
 * it out then. A touch outside it does the same at once, and that touch still counts where it lands; only in the first half
 * second it does not, so that the second tap of a double tap takes nothing away. Nobody has to be quick who cannot be: the note
 * stays while a mouse rests on it, and while a reader who uses keys or a screen reader stands in it.
 *
 * @returns The function that ends this without `onGone`: the note was taken out for another reason, such as "Undo".
 * @example
 * const end = letNotePass(note, () => void endRemoval());
 */
export function letNotePass(
  note: HTMLElement,
  onGone: () => void,
  staysMs: number = STAYS_MS,
): () => void {
  const ending = new AbortController();
  const { signal } = ending;
  let fading: ReturnType<typeof fade> | undefined;
  let isNew = true;
  const go = (): void => {
    if (fading !== undefined || signal.aborted) return;
    stopTimers();
    fading = fade(note);
    void fading.gone.then(
      () => {
        if (!signal.aborted) onGone();
      },
      () => undefined, // cancelled: this was ended meanwhile
    );
  };
  const holds = hearHolds(note, go, signal);
  const timers = [
    window.setTimeout(() => (isNew = false), LONGEST_PAUSE_MS),
    window.setTimeout(() => {
      holds.isTimeOver = true;
      if (!holds.isUnderMouse && !isStoodIn(note)) go();
    }, staysMs),
  ];
  function stopTimers(): void {
    for (const timer of timers) window.clearTimeout(timer);
  }
  window.addEventListener(
    "pointerdown",
    ({ target }) => {
      if (!isNew && !isIn(note, target)) go();
    },
    { capture: true, passive: true, signal },
  );
  return () => {
    ending.abort();
    stopTimers();
    // A note that leaves with its sheet goes on fading in it; one that stays in the page is whole again.
    if (note.isConnected) fading?.undo();
  };
}

/**
 * The same for a component: give the returned `ref` to the element of the note. `onGone` may change from drawing to drawing; the
 * time does not begin anew for it. A new `key` on the component begins it anew.
 *
 * @param isKept - The note does not pass, or no longer: the reader has pressed its button and waits for what comes of it.
 * @example
 * const note = usePassingNote<HTMLDivElement>(() => void endRemoval());
 * return <div ref={note}>…</div>;
 */
export function usePassingNote<Note extends HTMLElement>(
  onGone: () => void,
  staysMs: number = STAYS_MS,
  isKept = false,
): RefObject<Note | null> {
  const note = useRef<Note>(null);
  const tellGone = useEffectEvent(onGone);
  useEffect(
    () =>
      note.current === null || isKept
        ? undefined
        : letNotePass(
            note.current,
            () => {
              tellGone();
            },
            staysMs,
          ),
    [staysMs, isKept],
  );
  return note;
}
