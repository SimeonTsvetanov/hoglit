// The pictures in an EPUB: which one is the cover, and each under a name that says nothing of the archive.
import type { Bytes, Picture, Result } from "@app/core/contracts";
import type { Archive } from "./archive.ts";
import { attributeOf, elementsIn } from "./markup/markup.ts";
import type { PackageDocument } from "./package-document.ts";

/** The form that a stored edition takes for the type of its cover. */
const PICTURE_TYPE = /^image\/[\w.+-]+$/;
/** An id or a path by which programs mean the cover when they say nothing else: `cover-image`, `images/Cover.jpg`. */
const NAMED_COVER = /(?:^|\/)cover[-_.]?(?:ima?ge?)?(?:\.\w+)?$/i;

/** The pictures of one book. */
export interface Pictures {
  /** Returns the name for the picture at a path in the archive, or `undefined` when none is there. */
  readonly nameOf: (path: string) => string | undefined;
  /** Unpacks a picture anew each time. A name that {@link Pictures.nameOf} did not give rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

/** Collects the pictures that the package document lists and the archive holds. */
export function collectPictures(archive: Archive, { items }: PackageDocument): Pictures {
  const pictures = [...items.values()].filter(
    ({ path, mediaType }) => PICTURE_TYPE.test(mediaType) && archive.has(path),
  );
  // The number, and not the path: a path may hold signs that a chapter would have to write in another way.
  const names = new Map(pictures.map(({ path }, index) => [path, `p${String(index)}`]));
  const byName = new Map(pictures.map((picture) => [names.get(picture.path), picture]));
  return {
    nameOf: (path) => names.get(path),
    load: async (name) => {
      const picture = byName.get(name);
      if (picture === undefined) throw new Error(`The book gave no picture the name "${name}".`);
      const bytes: Result<Bytes> = await archive.read(picture.path);
      if (!bytes.ok) return bytes;
      return { ok: true, value: { bytes: bytes.value, mediaType: picture.mediaType } };
    },
  };
}

/**
 * Finds the picture on the cover: as EPUB 3 says it, as EPUB 2 and calibre do, or by its name in the list.
 *
 * @returns Its name, for {@link Pictures.load}. `undefined` when no picture of the book fits.
 */
export function findCover(
  pictures: Pictures,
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
