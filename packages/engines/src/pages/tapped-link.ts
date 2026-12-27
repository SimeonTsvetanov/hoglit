// Which link of the book a tap means. A link keeps no address through the cleaning, only the name that its publication gave
// it in `data-link`, so nothing here can lead out of the book.
import type { TappedLink } from "@app/core/contracts";

/** The links of a chapter that lead to another place of the book. */
const LINK = "a[data-link]";

/** How far beside the mark of a note a tap still means it, in CSS pixels: the mark is smaller than any finger. */
const REACH = 14;

/** A chapter with more links than this is a list of them. Nobody looks beside each for a tap. */
const MOST_LINKS = 2000;

/** What a book calls the mark of a note, in `role` or in `class`. */
const NOTE_NAME = /(?:^|[\s_-])(?:doc-noteref|noteref|footnote|endnote|note)s?(?:$|[\s_-])/i;

/** A mark as it is written: a number, some signs or one letter, alone or in brackets. */
const MARK = /^[[(]?\s*(?:\d{1,4}|[*†‡§¶#]{1,4}|\p{L})\s*[\])]?\.?$/u;

/** A raised link with no more letters is a mark, whatever they are: "12a", "iv". */
const MOST_RAISED = 6;

/** Returns the link in which an element stands, or `undefined`. */
export function linkOf(target: Element | null): TappedLink | undefined {
  const link = target?.closest(LINK);
  return link ? describe(link) : undefined;
}

/**
 * Returns the mark of a note that lies nearest to a point, no farther than a finger misses it.
 *
 * @param x - In CSS pixels from the left edge of the window of the frame, as `clientX` of an event in it.
 */
export function noteMarkNear(frame: Document, x: number, y: number): TappedLink | undefined {
  const links = frame.querySelectorAll(LINK);
  if (links.length > MOST_LINKS) return undefined;
  let nearest: { readonly link: TappedLink; readonly distance: number } | undefined;
  for (const element of links) {
    const link = describe(element);
    if (!link.isNoteMark) continue;
    const distance = distanceTo(element, x, y);
    const isNearer = distance <= REACH && distance < (nearest?.distance ?? Infinity);
    if (isNearer) nearest = { link, distance };
  }
  return nearest?.link;
}

/** Says what a link is, by what stands in it and around it. */
function describe(link: Element): TappedLink {
  const isNoteMark = looksLikeNoteMark({
    names: `${link.getAttribute("role") ?? ""} ${link.getAttribute("class") ?? ""}`,
    text: link.textContent,
    isRaised: link.closest("sup") !== null || link.querySelector("sup") !== null,
  });
  return { name: link.getAttribute("data-link") ?? "", isNoteMark };
}

/** What tells the mark of a note from any other link. */
export interface LinkLook {
  /** Its `role` and its `class`. */
  readonly names: string;
  readonly text: string;
  /** Whether it stands above the line, in a `sup`. */
  readonly isRaised: boolean;
}

/** Tells whether a link looks like the mark of a note. */
export function looksLikeNoteMark({ names, text, isRaised }: LinkLook): boolean {
  if (NOTE_NAME.test(names)) return true;
  const written = text.trim();
  // A raised link with many words is a line that a publisher has raised, and no mark.
  return MARK.test(written) || (isRaised && written.length <= MOST_RAISED);
}

/** Returns how far a point lies from the nearest box of an element, 0 inside one. A link can break over two lines. */
function distanceTo(element: Element, x: number, y: number): number {
  let least = Infinity;
  for (const { left, right, top, bottom } of element.getClientRects()) {
    const across = Math.max(left - x, 0, x - right);
    const down = Math.max(top - y, 0, y - bottom);
    least = Math.min(least, Math.hypot(across, down));
  }
  return least;
}
