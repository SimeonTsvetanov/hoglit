// The package document of an EPUB, the file that ends in ".opf": the list of its files, their reading order, and what the
// book says about itself.
import { attributeOf, elementsIn, type MarkupElement } from "./markup/markup.ts";
import { resolvePath } from "./paths.ts";

/** One file of the book, as the package document lists it. */
export interface PackageItem {
  /** The name by which other parts of the document speak of it. */
  readonly id: string;
  /** Its path in the archive, which may hold no such file. */
  readonly path: string;
  /** In small letters, such as "image/jpeg". Empty when it is not said. */
  readonly mediaType: string;
  /** What EPUB 3 says of it: "cover-image", "nav". */
  readonly properties: readonly string[];
}

/** What a package document lists. */
export interface PackageDocument {
  /** The part about the book itself, for `describeEpub` and `findCover`. */
  readonly metadata: MarkupElement;
  /** Every listed file that lies in the book, by its id. */
  readonly items: ReadonlyMap<string, PackageItem>;
  /** The files of the chapters in their reading order, each once. */
  readonly spine: readonly PackageItem[];
}

const NOTHING: MarkupElement = { name: "", attributes: "", content: [] };

/** Returns the path of the package document, which `META-INF/container.xml` names, or `undefined` when it names none. */
export function findPackagePath(container: MarkupElement): string | undefined {
  // A book may offer several versions of itself. The first is the one that every program can read.
  const [first] = elementsIn(container, "rootfile");
  const path = first === undefined ? undefined : attributeOf(first, "full-path");
  return path === undefined ? undefined : resolvePath("", path);
}

/**
 * Reads what a package document lists.
 *
 * @param document - The whole document.
 * @param path - Its own path in the archive, because its addresses begin there.
 */
export function readPackage(document: MarkupElement, path: string): PackageDocument {
  const partOf = (name: string): MarkupElement => elementsIn(document, name)[0] ?? NOTHING;
  const items = new Map(
    elementsIn(partOf("manifest"), "item")
      .flatMap((element) => readItem(element, path) ?? [])
      .map((item) => [item.id, item]),
  );
  const chapters = elementsIn(partOf("spine"), "itemref").flatMap(
    (element) => items.get(attributeOf(element, "idref") ?? "") ?? [],
  );
  // By path and once, as the standard asks: a hostile book could name one long chapter a million times.
  const spine = [...new Map(chapters.map((item) => [item.path, item])).values()];
  return { metadata: partOf("metadata"), items, spine };
}

/** Returns nothing for an item without an id or an address, and for one outside the book: no address there is ever asked. */
function readItem(element: MarkupElement, from: string): PackageItem | undefined {
  const id = attributeOf(element, "id");
  const address = attributeOf(element, "href");
  const path = address === undefined ? undefined : resolvePath(from, address);
  if (id === undefined || path === undefined) return undefined;
  return {
    id,
    path,
    mediaType: (attributeOf(element, "media-type") ?? "").trim().toLowerCase(),
    properties: (attributeOf(element, "properties") ?? "").split(/\s+/),
  };
}
