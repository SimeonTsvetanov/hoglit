// The pictures on their way into the new file: each is read and repaired once, however often it stands in the text, and then
// remembered only by its name.
import type { Bytes, Failure, Picture, Publication, Result } from "@app/core/contracts";
import { type PageTarget, PICTURE_RULES, type Screen } from "@app/core/convert";
import { findPictureType } from "@app/engines/books";
import type { PlacedPicture, Report } from "../wishes.ts";
import { drawCover } from "./draw-cover.ts";
import { readJpegForm } from "./jpeg-form.ts";
import { repairPicture } from "./repair-picture.ts";

/** What is remembered of a picture that is in the new file. */
export type KnownPicture = Omit<PlacedPicture, "bytes">;

/** The pictures of the new file. */
export interface PictureShelf {
  /**
   * Prepares the pictures of these names, and gives each new one to `keep`, once in all. Those that nothing can show are left out.
   *
   * @returns Why the book cannot be read, or nothing.
   */
  readonly prepare: (
    names: Iterable<string>,
    keep: (picture: PlacedPicture) => void,
  ) => Promise<Failure | undefined>;
  /** Returns a prepared picture, or `undefined` when it is left out. */
  readonly find: (name: string) => KnownPicture | undefined;
  readonly report: () => Report;
}

const ENDINGS: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/bmp": "bmp",
};

/** The name of the cover that is drawn for a book without one. A book gives its pictures no name with a dot. */
export const DRAWN_COVER = "drawn.cover";

/** Loads a picture of the book by its name. */
export type PictureSource = (name: string) => Promise<Result<Picture>>;

/**
 * Pictures that every program for this format can show. Others are drawn anew even when nobody asked for a repair. A drawing (SVG)
 * always is: it can hold a script and addresses on the web.
 */
const OF_BOOKS = ["image/jpeg", "image/png", "image/gif"];
const ALLOWED: Readonly<Record<PageTarget, readonly string[]>> = {
  epub: [...OF_BOOKS, "image/webp"],
  kepub: OF_BOOKS,
  fb2: ["image/jpeg", "image/png"],
  docx: OF_BOOKS,
  cbz: [...OF_BOOKS, "image/webp"],
  html: [...OF_BOOKS, "image/webp", "image/avif", "image/bmp"],
  txt: [],
  md: [],
};

/** Which book it is, and how its pictures are made. */
interface ShelfOptions {
  readonly source: PictureSource;
  /** What a cover says that has to be drawn. */
  readonly about: Pick<Publication, "title" | "authors">;
  /** The name of the cover. Missing when the book has none. */
  readonly cover: string | undefined;
  readonly repairFor: Screen | undefined;
  readonly target: PageTarget;
}

/** Creates the shelf of one book. */
export function createPictureShelf({
  source,
  about,
  cover,
  repairFor,
  target,
}: ShelfOptions): PictureShelf {
  const known = new Map<string, KnownPicture | undefined>();
  const rules = repairFor && PICTURE_RULES[repairFor];
  let repaired = 0;
  const load = async (name: string): Promise<Result<Placeable | undefined>> => {
    if (name === DRAWN_COVER) {
      // Whoever wants the pictures as they are gets no new one either.
      const drawn = rules && (await drawCover(about, rules));
      return { ok: true, value: drawn && { ...drawn, isChanged: false } };
    }
    const read = await source(name);
    if (!read.ok) return read;
    const { value: picture } = read;
    const type = findPictureType(picture.bytes);
    if (rules === undefined && type !== undefined && ALLOWED[target].includes(type)) {
      return { ok: true, value: await asItIs(picture, type) };
    }
    return { ok: true, value: await repairPicture(picture, rules ?? PICTURE_RULES.large) };
  };
  return {
    prepare: async (names, keep) => {
      for (const name of names) {
        if (known.has(name)) continue;
        const loaded = await load(name);
        if (!loaded.ok) return loaded.error;
        const { value: picture } = loaded;
        if (picture?.isChanged === true) repaired += 1;
        const placed = picture && { ...picture, file: nameOf(known.size + 1, picture) };
        known.set(name, placed && withoutBytes(placed));
        if (placed) keep(placed);
      }
      return undefined;
    },
    find: (name) => known.get(name),
    report: () => {
      const pictures = [...known.values()].filter((picture) => picture !== undefined).length;
      // A cover that nobody has drawn was never there, so it is not lost.
      const wanted = known.size - (known.has(DRAWN_COVER) && !known.get(DRAWN_COVER) ? 1 : 0);
      return { pictures, repaired, lost: wanted - pictures, cover: coverOf(known, cover) };
    },
  };
}

type Placeable = Omit<PlacedPicture, "file"> & { readonly isChanged: boolean };

const withoutBytes = ({ file, mediaType, size }: PlacedPicture): KnownPicture => ({
  file,
  mediaType,
  size,
});

/** Four digits, so that a list of files has them in their order. */
const nameOf = (number: number, { mediaType }: Pick<PlacedPicture, "mediaType">): string =>
  `img-${String(number).padStart(4, "0")}.${ENDINGS[mediaType] ?? "bin"}`;

/** Only its type is set right: that of the file of the book is often wrong. */
async function asItIs({ bytes }: Picture, mediaType: string): Promise<Placeable> {
  return { bytes, mediaType, size: await sizeOf(bytes, mediaType), isChanged: false };
}

async function sizeOf(bytes: Bytes, type: string): Promise<PlacedPicture["size"]> {
  const form = readJpegForm(bytes);
  if (form !== undefined) return { width: form.width, height: form.height };
  try {
    const bitmap = await createImageBitmap(new Blob([bytes], { type }));
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return undefined; // because a drawing has no size of its own, and a format that asks for one takes a usual one
  }
}

function coverOf(
  known: ReadonlyMap<string, KnownPicture | undefined>,
  cover: string | undefined,
): Report["cover"] {
  if (known.get(DRAWN_COVER) !== undefined) return "drawn";
  return cover !== undefined && known.get(cover) !== undefined ? "kept" : "none";
}
