// How a compound file begins. It stands alone, because every reader loads what knows the files, and only few the rest.

/** The first bytes of every compound file, each as the character with its number. */
export const COMPOUND_MARK = "\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1";
