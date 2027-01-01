// Which picture in an EPUB is the cover.
import { attributeOf, elementsIn, type FilePictures } from "@app/engines/books";
import type { PackageDocument } from "./package-document.ts";

/** An id or a path by which programs mean the cover when they say nothing else: `cover-image`, `images/Cover.jpg`. */
const NAMED_COVER = /(?:^|\/)cover[-_.]?(?:ima?ge?)?(?:\.\w+)?$/i;

/**
 * Finds the picture on the cover: as EPUB 3 says it, as EPUB 2 and calibre do, or by its name in the list.
 *
 * @returns Its name, for {@link FilePictures.load}. `undefined` when no picture of the book fits.
 */
export function findCover(
  pictures: FilePictures,
  { metadata, items }: PackageDocument,
): string | undefined {
  const meta = elementsIn(metadata, "meta").find((one) => attributeOf(one, "name") === "cover");
  const named = items.get((meta && attributeOf(meta, "content")) ?? "");
  const all = [...items.values()];
  const candidates = [
    ...all.filter(({ properties }) => properties.includes("cover-image")),
    ...(named === undefined ? [] : [named]),
    ...all.filter(({ id, path }) => NAMED_COVER.test(id) || NAMED_COVER.test(path)),
  ];
  return candidates.map(({ path }) => pictures.nameOf(path)).find((name) => name !== undefined);
}
