// What a comic says of itself, in the file "ComicInfo.xml" that most programs write (https://anansi-project.github.io). Few comics have
// one, and everything in it may be missing.
import type { Publication } from "@app/core/contracts";
import { attributeOf, elementsIn, type MarkupElement, textOf } from "@app/engines/books";
import type { ComicChapter } from "./list-pages.ts";

/** What is known of a comic beside its pages. */
export interface ComicInfo extends Pick<Publication, "title" | "authors" | "language" | "series"> {
  /** Whether the pages follow one another from right to left, as in a manga. */
  readonly isRightToLeft: boolean;
  /** The number of the page on the cover, from 0, when the file names one. */
  readonly coverPage: number | undefined;
  readonly chapters: readonly ComicChapter[];
}

/** For a comic that says nothing: the shelf then takes the name of its file. */
export const NO_INFO: ComicInfo = {
  title: "",
  authors: [],
  isRightToLeft: false,
  coverPage: undefined,
  chapters: [],
};

/** Reads the note. */
export function readComicInfo(root: MarkupElement): ComicInfo {
  const wordOf = (name: string): string => {
    const [element] = elementsIn(root, name);
    return element === undefined ? "" : textOf(element).trim();
  };
  const [name, number] = [wordOf("Series"), wordOf("Number")];
  const issue = Number.parseFloat(number);
  const pages = elementsIn(root, "Page").map((page) => ({
    page: Number(attributeOf(page, "Image") ?? Number.NaN),
    isCover: attributeOf(page, "Type") === "FrontCover",
    title: attributeOf(page, "Bookmark")?.trim() ?? "",
  }));
  const isRead = ({ page }: { readonly page: number }): boolean =>
    Number.isInteger(page) && page >= 0;
  return {
    title: wordOf("Title") || [name, number].filter(Boolean).join(" "),
    authors: listNames(wordOf("Writer") || wordOf("Penciller")),
    language: wordOf("LanguageISO") || undefined,
    series: name === "" ? undefined : { name, ...(Number.isFinite(issue) && { number: issue }) },
    isRightToLeft: wordOf("Manga") === "YesAndRightToLeft",
    coverPage: pages.find((one) => one.isCover && isRead(one))?.page,
    chapters: pages.filter((one) => one.title !== "" && isRead(one)),
  };
}

const listNames = (names: string): readonly string[] =>
  names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
