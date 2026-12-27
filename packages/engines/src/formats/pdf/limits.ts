// How far this engine follows a file before it says that the book is too large. Each limit is far above any real book.

/** The most pages. A file can claim any number in a few bytes, and each page is a chapter. */
export const MOST_PAGES = 20_000;

/**
 * The most points that one page is drawn with: what Safari allows for one canvas (4096 by 4096). A larger room gets a
 * page that is a little less sharp.
 */
export const MOST_POINTS = 16_777_216;

/**
 * The most points of a picture in a page: the browser takes four bytes of memory for each, whatever the file weighs. A page scanned
 * for print has 35 million. A larger picture is left out, and the rest of its page is there.
 */
export const MOST_POINTS_OF_PICTURE = 80_000_000;

/** The most lines that the contents take from a file. */
export const MOST_CONTENTS = 5_000;
