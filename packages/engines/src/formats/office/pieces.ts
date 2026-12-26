// The inside of a paragraph. An office program cuts it into runs, often in the middle of a word, each with its whole look; HTML has one
// element around everything that looks the same. This makes the one from the other, so that no word is cut without a reason.
import { type Content, makeElement } from "@app/engines/books";

/** The looks that a reader keeps, by the element that shows each. The order says which one stands around the others. */
const MARKS = ["b", "i", "u", "s", "sup", "sub"] as const;

/** One look of a letter. */
export type Mark = (typeof MARKS)[number];

/** A part of a paragraph that looks the same from its beginning to its end. */
export interface Piece {
  /** A text, or an element such as a picture. */
  readonly node: Content[number];
  readonly marks: ReadonlySet<Mark>;
  /** The id to which it leads, if it is a link inside the document. */
  readonly goal?: string | undefined;
}

/** Makes the content of a paragraph. */
export function joinPieces(pieces: readonly Piece[]): Content {
  return groupBy(pieces, ({ goal }) => goal ?? "").flatMap(({ key, group }) => {
    // A page shows by itself what is a link, and a line under it as well would say it twice.
    const plain = group.map((piece) => ({ ...piece, marks: withoutMark(piece.marks, "u") }));
    const inside = wrap(key === "" ? group : plain, 0);
    return key === "" ? inside : [makeElement("a", { href: `#${key}` }, inside)];
  });
}

/** Returns the other looks. */
export function withoutMark(marks: ReadonlySet<Mark>, mark: Mark): ReadonlySet<Mark> {
  return new Set([...marks].filter((one) => one !== mark));
}

/** It calls itself once for each mark. */
function wrap(pieces: readonly Piece[], depth: number): Content {
  const mark = MARKS[depth];
  if (mark === undefined) return joinTexts(pieces.map(({ node }) => node));
  return groupBy(pieces, ({ marks }) => marks.has(mark)).flatMap(({ key, group }) => {
    const inside = wrap(group, depth + 1);
    return key ? [makeElement(mark, {}, inside)] : inside;
  });
}

function groupBy<Key>(
  pieces: readonly Piece[],
  keyOf: (piece: Piece) => Key,
): readonly { readonly key: Key; readonly group: readonly Piece[] }[] {
  const groups: { key: Key; group: Piece[] }[] = [];
  for (const piece of pieces) {
    const key = keyOf(piece);
    const last = groups.at(-1);
    if (last?.key === key) last.group.push(piece);
    else groups.push({ key, group: [piece] });
  }
  return groups;
}

function joinTexts(nodes: Content): Content {
  const joined: Content[number][] = [];
  for (const node of nodes) {
    const last = joined.at(-1);
    if (typeof node === "string" && typeof last === "string") joined.splice(-1, 1, last + node);
    else joined.push(node);
  }
  return joined;
}
