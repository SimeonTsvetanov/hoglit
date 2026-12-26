// The pictures of an FB2. They stand behind the text, written as letters (base64), and are most of the file. So they are looked for only
// when a chapter shows one, and their bytes are read one at a time.
import type { BookFile, Picture, Result } from "@app/core/contracts";
import {
  attributeOf,
  decodeText,
  failDamaged,
  failTooLarge,
  findPictureType,
  makeElement,
} from "@app/engines/books";
import type { Span } from "./find-sections.ts";
import { FB2_LIMITS } from "./limits.ts";

/** The pictures of one book. */
export interface Pictures {
  /** Finds all pictures, once. Every later call has the same answer, unless the file could not be read. */
  readonly list: () => Promise<Result<PictureNames>>;
  /** Reads a picture anew each time. A name that the book did not give rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

/** Returns the name for the picture with this id, or `undefined` when the book has none. */
export type PictureNames = (id: string) => string | undefined;

/** Where the letters of a picture stand, and what the file says of it. */
interface FoundPicture extends Span {
  readonly id: string;
  readonly mediaType: string;
}

/** The name of the picture on the cover. It is given out before anybody has looked whether that picture is there. */
export const COVER = "cover";

const BLOCK = 1024 * 1024;
const TAG = /<(\/?)(?:[\w-]{1,40}:)?binary(\s[^>]{0,2000})?>/g;
/** A tag that begins at the end of one block and ends in the next one is found in this many bytes more. */
const OVERLAP = 2100;

/** What the pictures are read from. */
interface PictureSource {
  readonly file: BookFile;
  /** Where the text ends. */
  readonly from: number;
  readonly encoding: string;
  /** The id of the cover. */
  readonly cover: string | undefined;
}

/** Makes the pictures of a book. */
export function createPictures(source: PictureSource): Pictures {
  let listed: ReadonlyMap<string, FoundPicture> | undefined;
  const list = async (): Promise<Result<ReadonlyMap<string, FoundPicture>>> => {
    if (listed !== undefined) return { ok: true, value: listed };
    const found = await findPictures(source);
    if (!found.ok) return found;
    const names = found.value.map(
      (picture, index) =>
        [picture.id === source.cover ? COVER : `p${String(index)}`, picture] as const,
    );
    listed = new Map(names);
    return { ok: true, value: listed };
  };
  return {
    list: async () => {
      const found = await list();
      if (!found.ok) return found;
      const names = new Map([...found.value].map(([name, { id }]) => [id, name]));
      return { ok: true, value: (id) => names.get(id) };
    },
    load: async (name) => {
      const found = await list();
      if (!found.ok) return found;
      const picture = found.value.get(name);
      if (picture !== undefined) return readPicture(picture, source.file);
      if (name === COVER && source.cover !== undefined) {
        return failDamaged(`It names the cover "${source.cover}" and has none.`);
      }
      throw new Error(`The book gave no picture the name "${name}".`);
    },
  };
}

/** Walks over the end of the file, where each picture stands between two tags. Of two with one id the first counts. */
async function findPictures({
  file,
  from,
  encoding,
}: PictureSource): Promise<Result<readonly FoundPicture[]>> {
  const found = new Map<string, FoundPicture>();
  let open: Omit<FoundPicture, "to"> | undefined;
  let place = from;
  while (place < file.size) {
    const end = Math.min(place + BLOCK, file.size);
    const block = await file.read(place, end);
    if (!block.ok) return block;
    const characters = new TextDecoder("windows-1252").decode(block.value);
    let behind = 0;
    for (const { index, 0: tag, 1: slash, 2: attributes = "" } of characters.matchAll(TAG)) {
      behind = index + tag.length;
      if (slash === "/" && open !== undefined && !found.has(open.id)) {
        found.set(open.id, { ...open, to: place + index });
      }
      const start = block.value.subarray(behind - attributes.length - 1, behind - 1);
      const element = { ...makeElement("binary"), attributes: decodeText(start, encoding) };
      const id = attributeOf(element, "id");
      const mediaType = attributeOf(element, "content-type") ?? "";
      open = slash === "" && id !== undefined ? { id, mediaType, from: place + behind } : undefined;
    }
    place = end === file.size ? end : place + Math.max(behind, block.value.length - OVERLAP);
  }
  return { ok: true, value: [...found.values()] };
}

async function readPicture(
  { id, mediaType, from, to }: FoundPicture,
  file: BookFile,
): Promise<Result<Picture>> {
  if (to - from > FB2_LIMITS.pictureBytes) return failTooLarge(`The picture ${id} is too large.`);
  const letters = await file.read(from, to);
  if (!letters.ok) return letters;
  const bytes = decodeBase64(new TextDecoder("windows-1252").decode(letters.value));
  const type = bytes && (findPictureType(bytes) ?? (isPictureType(mediaType) ? mediaType : ""));
  if (bytes === undefined || type === undefined || type === "") {
    return failDamaged(`The picture ${id} is none.`);
  }
  return { ok: true, value: { bytes, mediaType: type } };
}

const isPictureType = (mediaType: string): boolean => /^image\/[\w.+-]+$/.test(mediaType);

/** Returns the bytes that stand there as letters, or `undefined` when they are no base64 or nothing. */
function decodeBase64(letters: string): Uint8Array<ArrayBuffer> | undefined {
  try {
    // The lines of the file, and what a program has put between them, are no part of it.
    const binary = atob(letters.replaceAll(/[^A-Za-z\d+/]+/g, ""));
    if (binary === "") return undefined;
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return undefined; // because it throws when the last letters are cut off
  }
}
