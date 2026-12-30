// What stands on a cover that the app draws itself: how much of the title and of the names, in which size, on which colour.

/** What a cover says. */
export interface CoverText {
  readonly title: string;
  readonly authors: readonly string[];
}

/** The words of a drawn cover, so short that they fit on it. */
export interface CoverWords {
  readonly title: string;
  /** The name of the letters of the title in `ui/drawn-cover.css`. */
  readonly size: "large" | "medium" | "small";
  /** Empty when the book names nobody. */
  readonly authors: string;
  /** `false` when an end is missing. The screen then has to show the whole somewhere else. */
  readonly isWhole: boolean;
}

/**
 * How many letters there is room for on the narrowest cover, 5.5rem. `word`: the longest word that stays in one line; a longer
 * one is divided, which is ugly but whole. Tried with Bulgarian, whose letters are the wider ones.
 */
const TITLE_ROOM = {
  large: { all: 16, word: 7 },
  medium: { all: 36, word: 9 },
  small: { all: 56 },
} as const;
const AUTHORS_ROOM = 26;

/** Chooses the size of the title, and cuts what is too long even for the smallest. */
export function fitWords({ title, authors }: CoverText): CoverWords {
  const names = authors.join(", ");
  const shownTitle = cutTo(TITLE_ROOM.small.all, title);
  const shownNames = cutTo(AUTHORS_ROOM, names);
  return {
    title: shownTitle,
    size: chooseSize(title),
    authors: shownNames,
    isWhole: shownTitle === title && shownNames === names,
  };
}

function chooseSize(title: string): CoverWords["size"] {
  const longestWord = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
  const sizes = ["large", "medium"] as const;
  const fits = (size: (typeof sizes)[number]): boolean =>
    title.length <= TITLE_ROOM[size].all && longestWord <= TITLE_ROOM[size].word;
  return sizes.find(fits) ?? "small";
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
