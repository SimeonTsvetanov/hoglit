/**
 * Writes the cover of a made-up book as text: the first bytes of a GIF of one point, and then the title, so that no two covers
 * are alike. The import looks at these first bytes and refuses what is no picture.
 */
export const coverOf = (title: string): string => `GIF89a\u0001\0\u0001\0Cover of ${title}`;
