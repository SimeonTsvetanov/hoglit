// Finds the blocks of a long chapter before which it is cut. The cutting itself is in cut-chapter.ts.

/** About how many characters a piece has. A chapter that is not longer stays whole. */
const PIECE_LENGTH = 15_000;

const namesIn = (list: string): ReadonlySet<string> => new Set(list.trim().split(/\s+/));

/** What may begin a piece: a block of its own. Not `dd`, which explains the `dt` before it. */
const BLOCKS = namesIn(`
  address article aside blockquote center details div dl dt figure footer h1 h2 h3 h4 h5 h6 header hgroup hr li main menu nav
  ol p pre section table ul
`);
/** What only holds other blocks. A long one is cut inside. */
const HOLDERS = namesIn("article aside blockquote center div footer main nav section");
/** Kept whole, unless the list alone is longer than a piece. A table is always kept whole: its columns belong together. */
const LISTS = namesIn("dl menu ol ul");

const HEADINGS = "h1, h2, h3, h4, h5, h6, hgroup";
const DRAWN = "[data-picture], svg";

/** The gap between two blocks, where a piece may begin. */
interface Border {
  /** What stands behind it. */
  readonly block: Element;
  readonly charactersBefore: number;
}

/**
 * Returns the blocks with which the second piece of a chapter and all later ones begin, in the order of the text. None when
 * the chapter is not longer than a piece.
 */
export function findBorders(body: Element): readonly Element[] {
  const { length } = body.textContent;
  const pieces = Math.ceil(length / PIECE_LENGTH);
  if (pieces <= 1) return [];
  const share = length / pieces;
  const borders = listBorders(body);
  if (borders.length === 0) return [];
  const chosen: Element[] = [];
  // Near an even share, and not as late as possible: so no piece of three lines is left over at the end.
  for (let wanted = share; wanted < length - share / 2; wanted += share) {
    const distance = ({ charactersBefore }: Border): number => Math.abs(charactersBefore - wanted);
    const nearest = borders.reduce((best, one) => (distance(one) < distance(best) ? one : best));
    // Farther away is the business of the neighbouring shares: a very long table stands here.
    if (distance(nearest) < share / 2) chosen.push(nearest.block);
  }
  return chosen;
}

/** Lists every border in a chapter. */
function listBorders(body: Element): readonly Border[] {
  const borders: Border[] = [];
  let charactersBefore = 0;
  let isAllowed = false; // not before there is something to see, or a piece would be empty
  // A list and no recursion: a hostile chapter can be nested very deep.
  const waiting: Node[] = [...body.childNodes].reverse();
  for (let node = waiting.pop(); node !== undefined; node = waiting.pop()) {
    const element = node instanceof Element ? node : undefined;
    if (element !== undefined && isCutInside(element)) {
      // One by one: a call takes only so many arguments, and a chapter can have more paragraphs.
      for (const child of [...element.childNodes].reverse()) waiting.push(child);
      continue;
    }
    if (node instanceof Comment) continue; // what stands in it is no text of the chapter
    if (canBeSeen(node)) {
      if (isAllowed && element !== undefined && BLOCKS.has(element.localName)) {
        borders.push({ block: element, charactersBefore });
      }
      isAllowed = element === undefined || !endsWithHeading(element);
    }
    charactersBefore += node.textContent?.length ?? 0;
  }
  return borders;
}

function isCutInside({ localName, textContent, children }: Element): boolean {
  const isLongEnough =
    // A short holder is not worth it: a border before it is nearly as good as one inside.
    (HOLDERS.has(localName) && textContent.length > PIECE_LENGTH / 4) ||
    (LISTS.has(localName) && textContent.length > PIECE_LENGTH);
  return isLongEnough && [...children].some((child) => BLOCKS.has(child.localName));
}

/** Tells whether there is a letter or a picture in it. */
export function canBeSeen(node: Node): boolean {
  if (node instanceof Comment) return false;
  if (/\S/.test(node.textContent ?? "")) return true;
  return node instanceof Element && (node.matches(DRAWN) || node.querySelector(DRAWN) !== null);
}

/** Tells whether the last thing in a block is a heading, also one in a box of its own. */
function endsWithHeading(block: Element): boolean {
  for (let last: Element | null = block; last !== null; last = last.lastElementChild) {
    if (last.matches(HEADINGS)) return true;
  }
  return false;
}
