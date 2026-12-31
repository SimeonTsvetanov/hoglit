// What stands on a cover that the app draws itself: how much of the title and of the names, in which size, on which colour.

/** What a cover says. */
export interface CoverText {
  readonly title: string;
  readonly authors: readonly string[];
}

/** The words of a drawn cover, so short and so small that they fit on it. */
export interface CoverWords {
  readonly title: string;
  /** How high the letters of the title are, in hundredths of the width of the cover (`cqi`). */
  readonly letters: number;
  /** `false` when a word is too long even for small letters, and has to be divided. */
  readonly keepsWords: boolean;
  /** Empty when the book names nobody. */
  readonly authors: string;
  /** `false` when an end is missing. The screen then has to show the whole somewhere else. */
  readonly isWhole: boolean;
}

/** What is shown of a title and of the names, in letters. More would be too small to read. */
const TITLE_ROOM = 56;
const AUTHORS_ROOM = 26;

/** The room of the title in `ui/drawn-cover.css`, in `cqi`: every cover is 150 high, and on the shelf its lower third has the dots. */
const BOX = { width: 78, height: 80 } as const;
/** What a sign in the upper corner takes of that width, and how far down it reaches. The style file has the same numbers. */
const SIGN_WIDTH = 31;
const SIGN_HEIGHT = { headphones: 24, ribbon: 38 } as const;

/** What can stand in the upper corner of a cover. */
export type CoverSign = keyof typeof SIGN_HEIGHT;
/** How high a line is, for letters of 1. */
const LINE = 1.1;

/** The sizes of a title, from the one that is tried first. In the smallest every title fits. The style file has a rule for each. */
const SIZES = { whole: [18, 16, 14, 13, 12, 11, 10], divided: [12, 11, 10, 9] } as const;
const SMALLEST = 9;

/**
 * Chooses the largest letters with which all of the title stands on the cover, and cuts what is too long even for the smallest.
 * The cover never grows for its words: on a shelf all are of one size.
 *
 * @param sign - What stands in the upper corner. The title goes around it.
 */
export function fitWords({ title, authors }: CoverText, sign?: CoverSign): CoverWords {
  const signHeight = sign === undefined ? 0 : SIGN_HEIGHT[sign];
  const names = authors.join(", ");
  const shownTitle = cutTo(TITLE_ROOM, title);
  const shownNames = cutTo(AUTHORS_ROOM, names);
  const fits = (letters: number, may: Pick<Setting, "mayDivide" | "mayGap">): boolean =>
    countLines(shownTitle, { letters, signHeight, ...may }) * LINE * letters <= BOX.height;
  const whole =
    SIZES.whole.find((letters) => fits(letters, { mayDivide: false, mayGap: false })) ??
    SIZES.whole.find((letters) => fits(letters, { mayDivide: false, mayGap: true }));
  const divided = SIZES.divided.find((letters) => fits(letters, { mayDivide: true, mayGap: true }));
  return {
    title: shownTitle,
    letters: whole ?? divided ?? SMALLEST,
    keepsWords: whole !== undefined,
    authors: shownNames,
    isWhole: shownTitle === title && shownNames === names,
  };
}

/** The wide letters of our font at its boldest, and all that it does not have, such as Chinese. */
const WIDE = /[жтфшщюЖМНФЦШЩЮmwMNHW]|[\u0500-\u{10ffff}]/u;

/** How wide a word is, for letters of 1. Measured in Sofia Sans 900: 0.53 on average, and up to 0.9 for one letter. */
const widthOf = (word: string): number =>
  Array.from(word).reduce((sum, letter) => sum + (WIDE.test(letter) ? 0.85 : 0.54), 0);

interface Setting {
  readonly letters: number;
  readonly signHeight: number;
  /** Whether a word that finds no line may run over into the next one. */
  readonly mayDivide: boolean;
  /** Whether a word that is too wide beside the sign may go below it when others stand beside it: a hole in the title. */
  readonly mayGap: boolean;
}

/** Sets the title as a browser does, line by line, and counts them. `Infinity` when a word finds no line. */
function countLines(title: string, { letters, signHeight, mayDivide, mayGap }: Setting): number {
  const roomOf = (line: number): number =>
    (BOX.width - (line * LINE * letters < signHeight ? SIGN_WIDTH : 0)) / letters;
  let line = 0;
  let used = 0;
  for (const word of title.split(/\s+/)) {
    let width = widthOf(word);
    if (!mayDivide && width > BOX.width / letters) return Infinity;
    const gap = used === 0 ? 0 : 0.2;
    if (used + gap + width <= roomOf(line)) {
      used += gap + width;
      continue;
    }
    if (used > 0) line += 1;
    if (!mayGap && line > 0 && width > roomOf(line)) return Infinity;
    while (width > roomOf(line)) {
      if (mayDivide) width -= roomOf(line) - 1; // the hyphen, and a syllable that does not fill the line
      line += 1;
    }
    used = width;
  }
  return line + 1;
}

/**
 * Returns a text as it is when there is room for it, else its beginning and "…". It ends between two words, but where the
 * last one alone fills half of the room, inside that one: "Die…" would say less than there is room for.
 */
function cutTo(room: number, text: string): string {
  if (text.length <= room) return text;
  const space = text.lastIndexOf(" ", room - 1);
  // Inside a word, half a character, such as one of an emoji, must not be left at the end.
  const kept =
    space > room / 2 ? text.slice(0, space) : text.slice(0, room - 1).replace(/\p{Cs}$/u, "");
  // A title made of signs alone keeps them, or nothing of it would be left.
  return `${kept.replace(/[\s\p{P}]+$/u, "") || kept}…`;
}

/** How many colours a drawn cover can have: `--look-cover-1` and so on, in every look. */
export const FIELD_COUNT = 6;

/** Returns the number of the colour of a drawn cover, from 1. A book has the same one at every start and on every device. */
export function chooseField(bookId: string): number {
  const sum = Array.from(bookId).reduce(
    (so, letter) => (so * 31 + letter.charCodeAt(0)) % 65_521,
    0,
  );
  return (sum % FIELD_COUNT) + 1;
}
