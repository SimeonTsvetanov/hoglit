// Keeps a double tap on the screen or the note where it began. Its first tap can open or close one, and the second would
// then press whatever has come under the finger: a button that the reader has not even seen.
//
// It does not hear what is pressed inside the frame of a book, which is a document of its own. Whoever takes those taps
// leaves out the ones that come within LONGEST_PAUSE_MS after the screen of the book has opened.
import { type MouseEvent, useRef, useState } from "react";

/** One tap of a finger, or one click of a mouse. */
export interface Tap {
  /** In milliseconds, by any clock that only goes forward. */
  readonly at: number;
  readonly x: number;
  readonly y: number;
  /** The screen or the note it met. Only asked whether it is the same one, so a test can give anything. */
  readonly met: unknown;
}

/**
 * Two taps with a longer pause are two wishes. Ours: long enough for a slow double click, and shorter than it takes to read
 * a new screen, find a button on it and press.
 */
export const LONGEST_PAUSE_MS = 500;
/** A finger does not hit the same spot twice. Further away than the height of a button (--size-target), it means another. */
const FARTHEST_PX = 44;

const continues = (first: Tap, second: Tap): boolean =>
  second.at - first.at < LONGEST_PAUSE_MS &&
  Math.hypot(second.x - first.x, second.y - first.y) < FARTHEST_PX;

/**
 * Creates the memory of the last tap.
 *
 * @returns A function that takes each tap in turn. It answers `true` for a tap that must press nothing: it continues a
 * double tap, but meets another screen or note than the one where that began.
 */
export function createDoubleTapGuard(): (tap: Tap) => boolean {
  let last: Tap | undefined;
  return (tap) => {
    const begunOn = last !== undefined && continues(last, tap) ? last.met : tap.met;
    // Where it began is kept: the third of three quick taps is no more meant for the new screen than the second.
    last = { ...tap, met: begunOn };
    return begunOn !== tap.met;
  };
}

/** What the element around all screens needs, so that every press in the window passes the guard first. */
interface GuardedPresses {
  readonly onMouseDownCapture: (event: MouseEvent) => void;
  readonly onClickCapture: (event: MouseEvent) => void;
}

/** Stops the stray taps. A browser tells of a tap as of a press of the mouse: `mousedown`, then `click`. */
export function useDoubleTapGuard(): GuardedPresses {
  const [isStray] = useState(createDoubleTapGuard);
  const isStopped = useRef(false);
  return {
    onMouseDownCapture: (event) => {
      // The element and not the name of the screen: for another book the same screen is drawn anew, as a new element.
      const met =
        event.target instanceof Element
          ? event.target.closest("[data-screen], [data-note], [data-step]")
          : null;
      const tap = { at: event.timeStamp, x: event.clientX, y: event.clientY, met };
      isStopped.current = isStray(tap);
      // Here already, because the browser now moves the focus to what is pressed, and the new screen has it.
      if (isStopped.current) event.preventDefault();
    },
    onClickCapture: (event) => {
      // `detail` is 0 when a key or a script presses. That has no place in the window and cannot miss.
      if (event.detail === 0 || !isStopped.current) return;
      event.stopPropagation(); // so that no button hears of it
      event.preventDefault(); // so that no link is followed
    },
  };
}
