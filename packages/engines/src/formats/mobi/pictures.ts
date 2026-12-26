// The pictures of a book. Each is a record of its own behind the text, among fonts and other things that no page shows.
import type { Picture, Result } from "@app/core/contracts";
import { failDamaged, findPictureType } from "@app/engines/books";
import { NONE } from "./numbers.ts";
import { DETAIL, type MobiHeader, numberOf } from "./read-header.ts";
import type { Records } from "./records.ts";

/** The pictures of one book. A name is given to each record that can be one, without looking into it. */
export interface Pictures {
  /** Returns the name of a picture, counted from the first one, or `undefined` when the file ends before it. */
  readonly nameOf: (index: number | undefined) => string | undefined;
  /** The name of the picture on the cover. */
  readonly cover: string | undefined;
  /** Reads a picture anew each time. A name that the book did not give rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

/**
 * Makes the pictures of a book.
 *
 * @param records - All of the file, also when the book is the second one in it: both show the same pictures.
 * @param header - The first header of the file, which says where they begin.
 */
export function createPictures(records: Records, header: MobiHeader): Pictures {
  const count = header.firstPicture === NONE ? 0 : records.count - header.firstPicture;
  const nameOf: Pictures["nameOf"] = (index) =>
    index !== undefined && index >= 0 && index < count ? `p${String(index)}` : undefined;
  return {
    nameOf,
    cover: nameOf(numberOf(header, DETAIL.cover)) ?? nameOf(numberOf(header, DETAIL.smallCover)),
    load: async (name) => {
      const index = Number(/^p(\d{1,6})$/.exec(name)?.[1]);
      if (nameOf(index) !== name) throw new Error(`The book gave no picture the name "${name}".`);
      const bytes = await records.read(header.firstPicture + index);
      if (!bytes.ok) return bytes;
      const mediaType = findPictureType(bytes.value);
      return mediaType === undefined
        ? failDamaged(`Its record ${name} is no picture.`)
        : { ok: true, value: { bytes: bytes.value, mediaType } };
    },
  };
}
