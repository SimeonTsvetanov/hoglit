import { describe, expect, it } from "vitest";
import { choosePlace } from "./choose-place.ts";

/** A page of the piece: its text, where `[…]` is hidden by the book, and whether a picture stands at its top. */
interface MadeUpPage {
  readonly text: string;
  readonly hasPicture?: boolean;
}

/** A letter of the made-up pages, without a page when it is hidden. */
interface MadeUpLetter {
  readonly letter: string;
  readonly page: number | undefined;
}

/** Chooses the place on the last of these pages. A sentence ends with a full stop and a space. */
const chooseOnLast = (pages: readonly MadeUpPage[]): string => {
  const letters = pages.flatMap(({ text }, page) =>
    // Each part in brackets, and each part between two of them.
    [...text.matchAll(/\[([^\]]*)\]|[^[]+/g)].flatMap(([seen, hidden]) =>
      Array.from(hidden ?? seen, (letter): MadeUpLetter => ({
        letter,
        page: hidden === undefined ? page : undefined,
      })),
    ),
  );
  const text = letters.map(({ letter }) => letter).join("");
  const lastPage = pages.length - 1;
  const first = letters.findIndex(({ page }) => page === lastPage);
  const offset = choosePlace(
    { text, findSentenceStart: (from) => text.lastIndexOf(". ", from - 1) + 1 },
    {
      first: { offset: first, page: lastPage },
      pageOf: (letter) => letters[letter]?.page,
      // A picture at the top of a page stands before every letter of it.
      pageOfPictureBefore: (letter) => {
        const page = letters[letter]?.page ?? lastPage;
        return pages.findLastIndex((one, index) => index <= page && one.hasPicture === true);
      },
    },
  );
  return text.slice(offset);
};

/** A sentence without an end, whose beginning can be told from the rest. */
const long = (length: number): string => "A".padEnd(length, "a");

describe("the place on a page", () => {
  it.each([
    [
      "the beginning of the sentence",
      [{ text: "One. Two t" }, { text: "wo. Three." }],
      "Two two. ",
    ],
    ["its first letter when it begins one", [{ text: "One. " }, { text: "Two." }], "Two."],
    [
      "its first letter when the sentence fills the page before",
      [{ text: "Two " }, { text: "two." }],
      "two.",
    ],
    [
      "its first letter when the sentence began two pages before",
      [{ text: "One. T" }, { text: "wo" }, { text: "two." }],
      "two.",
    ],
    [
      "the beginning of a sentence below a picture, which does not fill its page",
      [{ text: "One. " }, { text: "Two ", hasPicture: true }, { text: "two." }],
      "Two two.",
    ],
    [
      "its first letter when the picture stands on an earlier page",
      [{ text: "One. ", hasPicture: true }, { text: "Two " }, { text: "two." }],
      "two.",
    ],
    [
      "the first letter that is seen, when the book hides the head of a sentence",
      [{ text: "One. [12]Two t" }, { text: "wo." }],
      "Two two.",
    ],
    [
      "the beginning of the sentence behind a hidden one",
      [{ text: "One. [Page 12. ]Two t" }, { text: "wo." }],
      "Two two.",
    ],
    [
      "its first letter when the sentence fills the page before, but for what is hidden",
      [{ text: "One. " }, { text: "[12. ]Two " }, { text: "two." }],
      "two.",
    ],
  ] as const)("is %s", (_, pages, expected) => {
    expect(chooseOnLast(pages).startsWith(expected)).toBe(true);
  });

  it.each([
    { back: 700, place: "A" },
    { back: 701, place: "b" },
  ])("is $place when the sentence began $back letters before", ({ back, place }) => {
    const pages = [{ text: `One. ${long(back)}` }, { text: "b." }];
    expect(chooseOnLast(pages).charAt(0)).toBe(place);
  });
});
