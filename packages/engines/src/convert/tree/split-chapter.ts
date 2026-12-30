// Cuts a very long chapter into several, between two blocks of its text. The smallest e-ink readers have less memory than such a
// chapter needs, and every reader opens a shorter one sooner.
import { type BookElement, type BookNode } from "./node.ts";

/** About so many characters of markup may stand in one chapter. */
export const LONGEST_CHAPTER = 150_000;
/** What an element adds to its text: its name twice, and a class. */
const TAG_LENGTH = 40;

/** The boxes that can end in one chapter and go on in the next. Half a table or half a list means something else. */
const CAN_BE_CUT: ReadonlySet<string> = new Set(["body", "div", "section", "article"]);

/**
 * Cuts a chapter. Its parts one after another have all of its text, letter by letter.
 *
 * @returns At least one part, each an element `body`.
 */
export function splitChapter(body: BookElement, longest = LONGEST_CHAPTER): readonly BookElement[] {
  if (lengthOf(body) <= longest || !CAN_BE_CUT.has(body.name)) return [body];
  const parts: BookNode[][] = [[]];
  let length = 0;
  const begin = (): void => {
    if (parts.at(-1)?.length !== 0) parts.push([]);
    length = 0;
  };
  for (const node of body.content) {
    const own = lengthOf(node);
    if (length > 0 && length + own > longest) begin();
    const pieces = typeof node === "string" ? [node] : splitChapter(node, longest);
    for (const [index, piece] of pieces.entries()) {
      if (index > 0) begin();
      parts.at(-1)?.push(piece);
      length += lengthOf(piece);
    }
  }
  return parts.map((content, index) => ({
    ...body,
    // An id is there once.
    attributes: index === 0 ? body.attributes : withoutId(body.attributes),
    content,
  }));
}

function lengthOf(node: BookNode): number {
  if (typeof node === "string") return node.length;
  return node.content.reduce((sum, inside) => sum + lengthOf(inside), TAG_LENGTH);
}

const withoutId = (attributes: ReadonlyMap<string, string>): ReadonlyMap<string, string> =>
  new Map([...attributes].filter(([name]) => name !== "id"));
