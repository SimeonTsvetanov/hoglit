// Gives letters of a chapter an id, so that the contents and the links of the new file can lead to them.
import { countCharacters, offsetAfter } from "@app/core/text";
import { EMPTY } from "./element-names.ts";
import { type BookElement, type BookNode, element, firstLetterOf } from "./node.ts";

/** Returns the id that stands at a letter of a chapter, named by how many characters stand before it. */
export const anchorAt = (charactersBefore: number): string => `at-${String(charactersBefore)}`;

/**
 * Places the ids. One at the beginning of an element is its own id where it has none, so a line of the contents leads to a heading
 * and not into it.
 *
 * @param points - How many characters stand before each letter, by the counting rule of `core.text`.
 */
export function placeAnchors(chapter: BookElement, points: Iterable<number>): BookElement {
  const waiting = [...new Set(points)].sort((one, other) => one - other);
  if (waiting.length === 0) return chapter;
  const begins = findBegins(chapter);
  let count = 0;
  const placeInText = (text: string): readonly BookNode[] => {
    const end = count + countCharacters(text);
    const parts: BookNode[] = [];
    let from = 0;
    while (waiting[0] !== undefined && waiting[0] < end) {
      const point = waiting.shift() ?? 0;
      const at = offsetAfter(text, { count: point - count });
      parts.push(text.slice(from, at), makeAnchor(point));
      from = at;
    }
    count = end;
    return [...parts, text.slice(from)].filter((part) => part !== "");
  };
  const place = (node: BookElement, isRoot = false): BookElement => {
    const isHere = !isRoot && !EMPTY.has(node.name) && begins.get(node) === waiting[0];
    const point = isHere ? waiting.shift() : undefined;
    const content = node.content.flatMap((inside) =>
      typeof inside === "string" ? placeInText(inside) : place(inside),
    );
    if (point === undefined) return { ...node, content };
    if (node.attributes.has("id")) return { ...node, content: [makeAnchor(point), ...content] };
    const attributes = new Map([...node.attributes, ["id", anchorAt(point)]]);
    return { ...node, attributes, content };
  };
  const placed = place(chapter, true);
  // A line of the contents can lead behind the last letter, to a picture at the end.
  return { ...placed, content: [...placed.content, ...waiting.map(makeAnchor)] };
}

const makeAnchor = (point: number): BookElement =>
  element("a", [], new Map([["id", anchorAt(point)]]));

/** Counts the characters before the first letter in each element. One without a letter is not in the answer. */
function findBegins(chapter: BookElement): ReadonlyMap<BookElement, number> {
  const begins = new Map<BookElement, number>();
  let open: BookElement[] = [];
  let count = 0;
  const walk = (node: BookElement): void => {
    open.push(node);
    for (const inside of node.content) {
      if (typeof inside !== "string") {
        walk(inside);
        continue;
      }
      const letter = firstLetterOf(inside);
      if (letter !== -1) {
        const at = count + countCharacters(inside.slice(0, letter));
        for (const one of open) begins.set(one, at);
        open = [];
      }
      count += countCharacters(inside);
    }
    if (open.at(-1) === node) open.pop();
  };
  walk(chapter);
  return begins;
}
