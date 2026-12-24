// The focus in a frame that calls no listener of ours (see veil.ts).
import type { Paginator } from "../vendor/foliate-js/paginator.js";

/**
 * Shows the page of an element of the book that gets the focus, such as a `<summary>` that is reached with Tab.
 *
 * The browser moves the pages by itself until the element can be seen, and stops between two of them. Elsewhere the copied
 * engine hears of the focus and puts that right. Here only the movement is heard, so whoever moves the pages is led back once
 * when the focus itself has moved nothing.
 */
export function followFocus(paginator: Paginator, frame: Document): void {
  /** What had the focus when the pages last moved. It is followed once, or nobody could read on while it keeps the focus. */
  let known: Element | null = null;
  paginator.addEventListener("relocate", ({ detail: { reason } }) => {
    // A turn or a jump of ours leaves the focus behind on purpose. A new layout ("anchor") does not: it can fall between the
    // focus and the movement that tells of it.
    if (reason !== "anchor") known = frame.activeElement;
  });
  paginator.addEventListener("scroll", () => {
    const { activeElement: focused, body } = frame; // the body for as long as nothing in the book has the focus
    if (focused === known) return;
    known = focused;
    if (focused !== null && focused !== body) void paginator.scrollToAnchor(focused);
  });
}
