// Finds the files of a book although its own lists are wrong: a chapter that is missing, a path in other capitals, no
// reading order. Books are packed by many programs, and a reader forgives what a reader can still read.
import type { Archive } from "@app/engines/books";
import type { PackageDocument, PackageItem } from "./package-document.ts";

/**
 * Returns what is true of a package document: the files that the archive holds, each with its path as the archive writes it.
 * The rest of the engine asks only for these.
 */
export function keepHeld(
  archive: Archive,
  { metadata, items, spine }: PackageDocument,
): PackageDocument {
  const held = new Map<string, PackageItem>();
  for (const [id, item] of items) {
    const path = archive.find(item.path);
    if (path !== undefined) held.set(id, { ...item, path });
  }
  const inOrder = spine.flatMap(({ id }) => held.get(id) ?? []);
  // Without a reading order the order of the list is the best that is left.
  const chapters = inOrder.length > 0 ? inOrder : [...held.values()].filter(isChapter);
  // By path and once, as the standard asks: a hostile book could name one long chapter a million times.
  const once = new Map(chapters.map((item) => [item.path, item]));
  return { metadata, items: held, spine: [...once.values()] };
}

/** Says whether an item can only be a chapter. The contents of EPUB 3 have the same type. */
function isChapter({ mediaType, properties }: PackageItem): boolean {
  return /^(?:application\/xhtml\+xml|text\/html)$/.test(mediaType) && !properties.includes("nav");
}
