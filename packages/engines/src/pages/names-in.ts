// Writes a list of names as a text, which is easier to read and to extend than a hundred quotes.

/** Turns a list with spaces between its names into a set. */
export const namesIn = (list: string): ReadonlySet<string> => new Set(list.trim().split(/\s+/));
