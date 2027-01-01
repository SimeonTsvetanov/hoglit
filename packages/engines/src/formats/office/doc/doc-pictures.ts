// The pictures of a DOC. Those in a line stand in the stream "Data", and floating ones behind the text.
import type { Bytes, Picture, Result } from "@app/core/contracts";
import { failDamaged, findPictureType, type WrittenPictures } from "@app/engines/books";
import type { CompoundFile } from "./compound-file.ts";
import { findPicture, type PicturePlace } from "./drawings.ts";
import { u16, u32, u8 } from "./numbers.ts";

/** The streams in which pictures stand. */
export const [TEXT_STREAM, DATA_STREAM] = ["WordDocument", "Data"] as const;

/** A picture that a browser can show. */
export interface DocPicture extends PicturePlace {
  readonly stream: typeof TEXT_STREAM | typeof DATA_STREAM;
}

/** In front of a picture stands what it is called and how it is cut. The picture itself begins within so many bytes. */
const BEGINNING = 64 * 1024;
/** This kind of a picture has the name of its file between the head and the picture. */
const WITH_NAME = 0x66;

/** Finds the pictures in a line by their places in "Data". What no browser can show is not among them. */
export async function findLinePictures(
  file: CompoundFile,
  places: Iterable<number>,
): Promise<Result<ReadonlyMap<number, DocPicture>>> {
  const found = new Map<number, DocPicture>();
  const size = file.sizeOf(DATA_STREAM) ?? 0;
  for (const place of new Set(places)) {
    if (place >= size) continue;
    const beginning = await file.read(DATA_STREAM, place, place + BEGINNING);
    if (!beginning.ok) return beginning;
    const inside = findInside(beginning.value);
    if (inside === undefined) continue;
    const [from, to] = [place + inside.from, Math.min(size, place + inside.to)];
    found.set(place, { stream: DATA_STREAM, from, to });
  }
  return { ok: true, value: found };
}

function findInside(bytes: Bytes): PicturePlace | undefined {
  const head = u16(bytes, 4);
  const name = u16(bytes, 6) === WITH_NAME ? 1 + u8(bytes, head) : 0;
  return findPicture(bytes, head + name, u32(bytes, 0));
}

/** The pictures of a text, and what gives an address to one. */
export interface DocPictures extends WrittenPictures {
  /** Notes a picture that stands in the text, and returns its address. */
  readonly add: (picture: DocPicture) => string;
}

/** Begins to collect the pictures that the text asks for. */
export function createDocPictures(file: CompoundFile): DocPictures {
  const asked: DocPicture[] = [];
  return {
    add: (picture) => String(asked.push(picture) - 1),
    nameOf: (address) => (asked[Number(address)] === undefined ? undefined : `p${address}`),
    load: async (name): Promise<Result<Picture>> => {
      const picture = asked[Number(/^p(\d+)$/.exec(name)?.[1])];
      if (picture === undefined) throw new Error(`No picture has the name "${name}".`);
      const bytes = await file.read(picture.stream, picture.from, picture.to);
      if (!bytes.ok) return bytes;
      const mediaType = findPictureType(bytes.value);
      if (mediaType === undefined) return failDamaged("It is no picture.");
      return { ok: true, value: { bytes: bytes.value, mediaType } };
    },
  };
}
