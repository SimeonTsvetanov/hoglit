// Which pages are seen together. Only calculates.

/** The numbers of the pages that are seen together, in the order in which they are read: one or two. */
export type SpreadPages = readonly [number, ...number[]];

/**
 * Lays the pages of a book out. The first one stands alone, because it is the cover: so the two halves of a picture that goes over
 * the fold stand beside each other, as in the printed book.
 */
export function laySpreads(pageCount: number, columns: 1 | 2): readonly SpreadPages[] {
  const spreads: SpreadPages[] = [];
  for (let page = 0; page < pageCount;) {
    const isPair = columns === 2 && page > 0 && page + 1 < pageCount;
    spreads.push(isPair ? [page, page + 1] : [page]);
    page += isPair ? 2 : 1;
  }
  return spreads;
}

/** Returns the number of the spread that holds a page. One behind the end is taken for the last. */
export function findSpread(spreads: readonly SpreadPages[], page: number): number {
  const found = spreads.findIndex((pages) => pages.includes(page));
  return found === -1 ? spreads.length - 1 : found;
}
