// Cuts a text into chapters at its titles, whatever kind of text it was.
//
// The numbers of the chapters are in the records of every reader. Whoever cuts in another way moves the places in their books.
import { makeElement, walk } from "../markup/markup.ts";
import type { Content } from "./written-text.ts";

/** So many characters with their marks, some fifty pages, are cut once more: at smaller titles, or between two paragraphs. */
const LONG_CHAPTER = 100_000;

/** So deep the title of a chapter may lie in boxes. */
const MOST_BOXES = 4;

/** Cuts blocks into chapters. There is always one. */
export function cutBlocks(blocks: Content): readonly Content[] {
  const levels = [...new Set(blocks.map((block) => startOf(block)))]
    .filter((level) => level !== undefined)
    .toSorted();
  // The title of the book is often the only one of its size, and what comes after it are the chapters.
  const count = levels.findIndex(
    (level) => blocks.filter((block) => (startOf(block) ?? 7) <= level).length > 1,
  );
  const top = levels[Math.max(0, count)] ?? 0;
  const smaller = levels.filter((level) => level > top);
  return joinBareTitles(cutAt(blocks, top)).flatMap((chapter) => cutLong(chapter, smaller));
}

/** Returns the size of a title, from 1 to 6, or `undefined` for what is none. */
export function levelOf(block: Content[number]): number | undefined {
  if (typeof block === "string") return undefined;
  const level = /^h([1-6])$/.exec(block.name)?.[1];
  return level === undefined ? undefined : Number(level);
}

/** Returns the size of the title with which a block begins: itself, or the first thing in a box around a whole chapter. */
function startOf(block: Content[number], depth = 0): number | undefined {
  if (typeof block === "string" || depth > MOST_BOXES) return undefined;
  const first = block.content.find((node) => typeof node !== "string" || node.trim() !== "");
  return levelOf(block) ?? (first === undefined ? undefined : startOf(first, depth + 1));
}

function cutAt(blocks: Content, most: number): readonly Content[] {
  return cutWhere(blocks, (block) => (startOf(block) ?? 7) <= most);
}

/** Begins a new piece with each block for which that is so. */
function cutWhere(
  blocks: Content,
  isStart: (block: Content[number]) => boolean,
): readonly Content[] {
  const pieces: Content[number][][] = [];
  let piece: Content[number][] | undefined;
  for (const block of blocks) {
    const isNext = isStart(block); // each is asked, because one of them counts
    if (piece === undefined || isNext) pieces.push((piece = []));
    piece.push(block);
  }
  return pieces;
}

function cutLong(chapter: Content, levels: readonly number[]): readonly Content[] {
  if (sizeOf(chapter) <= LONG_CHAPTER) return [chapter];
  const [level, ...smaller] = levels;
  if (level !== undefined) {
    return joinBareTitles(cutAt(chapter, level)).flatMap((piece) => cutLong(piece, smaller));
  }
  let size = 0;
  return cutWhere(chapter, (block) => {
    size += sizeOf([block]);
    if (size <= LONG_CHAPTER) return false;
    size = sizeOf([block]);
    return true;
  });
}

/** Puts a title with nothing under it, such as "Part One", to the beginning of the next piece. */
function joinBareTitles(pieces: readonly Content[]): readonly Content[] {
  const joined: Content[] = [];
  let bare: Content = [];
  for (const piece of pieces) {
    const whole = [...bare, ...piece];
    const isBare = whole.every((block) =>
      typeof block === "string" ? block.trim() === "" : levelOf(block) !== undefined,
    );
    bare = isBare ? whole : [];
    if (!isBare) joined.push(whole);
  }
  // At the end nothing comes behind it.
  return bare.length > 0 || joined.length === 0 ? [...joined, bare] : joined;
}

function sizeOf(blocks: Content): number {
  let size = 0;
  for (const node of walk(makeElement("", {}, blocks))) {
    size += typeof node === "string" ? node.length : node.name.length + node.attributes.length;
  }
  return size;
}
