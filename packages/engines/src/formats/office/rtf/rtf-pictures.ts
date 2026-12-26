// The pictures of an RTF. They stand in the text, mostly as two letters for each byte, so only their places are kept.
import type { BookFile, Bytes, Picture, Result } from "@app/core/contracts";
import { failDamaged, findPictureType, type WrittenPictures } from "@app/engines/books";

/** Where a picture stands in the file. */
export interface RtfPicture {
  readonly from: number;
  readonly to: number;
  /** Whether its bytes are written as they are. */
  readonly isBinary: boolean;
}

/** Makes the pictures of a document. The address of one is its number. */
export function createRtfPictures(
  file: BookFile,
  pictures: readonly RtfPicture[],
): WrittenPictures {
  return {
    nameOf: (address) => (pictures[Number(address)] === undefined ? undefined : `p${address}`),
    load: async (name): Promise<Result<Picture>> => {
      const picture = pictures[Number(/^p(\d+)$/.exec(name)?.[1])];
      if (picture === undefined) throw new Error(`No picture has the name "${name}".`);
      const written = await file.read(picture.from, picture.to);
      if (!written.ok) return written;
      const bytes = picture.isBinary ? written.value : readPairs(written.value);
      const mediaType = findPictureType(bytes);
      if (mediaType === undefined) return failDamaged("It is no picture.");
      return { ok: true, value: { bytes, mediaType } };
    },
  };
}

/** Reads two letters for each byte, and passes over the ends of lines between them. */
function readPairs(letters: Bytes): Bytes {
  const bytes = new Uint8Array(Math.ceil(letters.length / 2));
  let count = 0;
  for (const letter of letters) {
    const value = valueOf(letter);
    if (value === undefined) continue;
    const at = count >> 1;
    bytes[at] = (bytes[at] ?? 0) * 16 + value;
    count += 1;
  }
  return bytes.slice(0, count >> 1);
}

function valueOf(letter: number): number | undefined {
  if (letter >= 0x30 && letter <= 0x39) return letter - 0x30;
  const small = letter | 0x20;
  return small >= 0x61 && small <= 0x66 ? small - 0x61 + 10 : undefined;
}
