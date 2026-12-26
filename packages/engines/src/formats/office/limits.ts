// How large an office document may be.

/** An RTF has to be read in one piece, with its pictures, of which each byte takes two letters. */
export const RTF_BYTES: number = 64 * 1024 * 1024;
