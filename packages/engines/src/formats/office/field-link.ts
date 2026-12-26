// Fields: places in a text where Word and its relatives put in what a program finds out. A link is one of them.

/** `HYPERLINK \l "place"` leads to a place in the document, and so does `HYPERLINK "#place"`, as some programs write it. */
const LINK = /^\s*HYPERLINK\s(?:.*?\\l\s+"|\s*"#)([^"]+)"/s;

/** Returns the place in the document to which the program of a field leads, or `undefined` when it leads to none. */
export const goalOfField = (program: string): string | undefined => LINK.exec(program)?.[1];
