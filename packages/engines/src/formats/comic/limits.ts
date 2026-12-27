// How much a comic may hold. More than a book, because every page of it is a picture; but only one of them is unpacked at a time.
import type { ArchiveLimits } from "@app/engines/books";

const MEGABYTE = 1024 * 1024;

/** The limits of a comic. They may grow later, but never shrink: one that is on the shelf has to stay open. */
export const COMIC_LIMITS: ArchiveLimits = {
  fileBytes: 2048 * MEGABYTE,
  fileCount: 10_000,
  unpackedBytesOfOne: 60 * MEGABYTE,
  unpackedBytes: 4096 * MEGABYTE,
  listBytes: 5 * MEGABYTE,
};

/**
 * The most bytes of a comic in a RAR or a 7z, which has to lie in the memory as a whole. A tab in the browser of a phone gets about twice
 * that.
 */
export const PACKED_BYTES: number = 512 * MEGABYTE;

/**
 * As much of what was unpacked on the way to another page is kept. Pictures are packed already, so a whole comic of that size fits in;
 * a file that is made to grow without end does not, and the device stays usable.
 */
export const KEPT_BYTES: number = 2 * PACKED_BYTES;

/**
 * The most points of a page. The browser takes four bytes of memory for each, whatever the file weighs. A page scanned for print
 * has 35 million.
 */
export const MOST_POINTS = 80_000_000;
