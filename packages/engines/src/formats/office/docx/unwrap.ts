// Word puts paragraphs, rows and letters into boxes that say how they came there: a form, a change that somebody made, a place on a map. A
// reader sees the text as it is after all changes, and no box.
import { attributeOf, elementsIn, type MarkupElement } from "@app/engines/books";
import { childAt, childrenOf } from "../look-inside.ts";

/** Boxes of which only the content counts. */
const BOXES: ReadonlySet<string> = new Set([
  "sdtContent",
  "customXml",
  "smartTag",
  "ins",
  "moveTo",
  "Choice",
  "Fallback",
  "dir",
  "bdo",
  // Signs of Japanese with small letters above them that say how to read them. A reader who needs those is rare, and they would stand in the
  // middle of the line.
  "ruby",
  "rubyBase",
]);
/** What somebody has taken out, or moved to another place, and the small letters. */
const GONE: ReadonlySet<string> = new Set(["del", "moveFrom", "rubyPr", "rt"]);

/** Returns what stands in an element, without the boxes. It calls itself, and no tree is deeper than a hundred. */
export function unwrap(element: MarkupElement): readonly MarkupElement[] {
  return childrenOf(element).flatMap((child) => {
    if (GONE.has(child.name)) return [];
    if (BOXES.has(child.name)) return unwrap(child);
    if (child.name === "sdt") return isContents(child) ? [] : unwrapNamed(child, "sdtContent");
    if (child.name !== "AlternateContent") return [child];
    // The same thing twice, for new programs and for old ones.
    return childAt(child, "Choice") === undefined
      ? unwrapNamed(child, "Fallback")
      : unwrapNamed(child, "Choice");
  });
}

function unwrapNamed(element: MarkupElement, name: string): readonly MarkupElement[] {
  const found = childAt(element, name);
  return found === undefined ? [] : unwrap(found);
}

/** The list of contents that Word has made, with the numbers of its own pages. */
function isContents(form: MarkupElement): boolean {
  const facts = childAt(form, "sdtPr");
  return (
    facts !== undefined &&
    elementsIn(facts, "docPartGallery").some(
      (part) => attributeOf(part, "val") === "Table of Contents",
    )
  );
}
