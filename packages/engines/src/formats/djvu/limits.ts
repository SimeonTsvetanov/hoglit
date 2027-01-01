// How far this engine follows a file before it says that the book is too large, or the page broken. Each limit is far above any real
// book, and a broken or hostile file ends at one of them instead of in the memory of a phone.

/** The most pages. Each is a chapter. */
export const MOST_PAGES = 20_000;

/** The most bytes that the list of the parts, the contents or the text of one page have when they are unpacked. */
export const MOST_BYTES_OF_LIST = 32 * 1024 * 1024;

/** The most bytes of one page, and of everything that it has in common with others. */
export const MOST_BYTES_OF_PAGE = 128 * 1024 * 1024;

/** The most points of a page: a large map, scanned for print, has 80 million. */
export const MOST_POINTS = 120_000_000;

/** The most shapes on one page. A dense page of small print has 10,000. */
export const MOST_LETTERS = 2_000_000;

/** The most points of all shapes of one page, read and drawn. */
export const MOST_POINTS_OF_LETTERS = 400_000_000;

/** The most points that a page is drawn with: as many as a page of a PDF. */
export const MOST_POINTS_OF_PICTURE = 16_777_216;

/** The most lines that the contents take from a file. */
export const MOST_CONTENTS = 5_000;

/** So deep a line of the contents may stand under others. */
export const MOST_DEPTH = 8;

/** The most points of a photo. It takes up to nine bytes for each while it is unpacked. */
export const MOST_POINTS_OF_PHOTO = 40_000_000;

/** In so many parts at the most comes a picture. Programs write three or four. */
export const MOST_PARTS_OF_PICTURE = 64;
