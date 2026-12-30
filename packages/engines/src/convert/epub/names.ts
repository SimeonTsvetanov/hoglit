// Where each file stands in an EPUB. All names are short and in plain letters: some readers find no "Глава 1.xhtml", and others take
// "a b" and "a%20b" for two files.

/** The folder that holds the book. */
export const FOLDER = "OEBPS";
/** Says what is in the book and in which order. */
export const PACKAGE_FILE = "content.opf";
/** The contents, as EPUB 3 has them. */
export const NAV_FILE = "nav.xhtml";
/** The contents once more, for readers that know only EPUB 2. */
export const NCX_FILE = "toc.ncx";
/** The page with the cover. */
export const COVER_FILE = "cover.xhtml";

/** Four digits, so that a list of files has them in their order. */
const numbered = (number: number): string => String(number + 1).padStart(4, "0");

/** Names a chapter, counted from 0. */
export const chapterFile = (chapter: number): string => `ch-${numbered(chapter)}.xhtml`;
/** Names a style sheet, counted from 0. */
export const styleFile = (number: number): string => `styles/s-${numbered(number)}.css`;
/** Says where a picture lies. */
export const pictureFile = (file: string): string => `images/${file}`;
