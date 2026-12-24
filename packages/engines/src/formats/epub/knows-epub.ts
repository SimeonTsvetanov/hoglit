// Tells an EPUB by its first bytes. It stands in the manifest, so every reader loads it with the first screen: it is small
// on purpose, and imports nothing of the engine.
import type { Bytes } from "@app/core/contracts";

/** How each file in a ZIP begins: "PK", 3 and 4, read as one number with its lowest byte first. */
const FILE_SIGN = 0x04_03_4b_50;
/** The length of what stands before the name of a file. */
const HEADER_LENGTH = 30;

const MEDIA_TYPE = "application/epub+zip";
/** The checksum (CRC-32) of these letters. It stands in front of a file also when the file is packed. */
const MEDIA_TYPE_CHECKSUM = 0x2c_ab_61_6f;
/** The bit in the flags of a file that says: its size and checksum stand behind it. */
const SIZE_BEHIND = 0b1000;

/**
 * Says whether a file is an EPUB, whatever its name.
 *
 * @remarks
 * An EPUB is a ZIP that says so in its first file, `mimetype`. Programs that pack by hand often put that file elsewhere or
 * pack it, so the file that every EPUB needs, `META-INF/container.xml`, is a mark too. The files are visited one after
 * another, and nothing in them is looked into: an EPUB inside another ZIP does not make that one a book.
 *
 * @param firstBytes - The beginning of the file. What begins later is not seen.
 */
export function knowsEpub(firstBytes: Bytes): boolean {
  const view = new DataView(firstBytes.buffer, firstBytes.byteOffset, firstBytes.byteLength);
  const textAt = (from: number, length: number): string =>
    String.fromCharCode(...firstBytes.subarray(from, from + length));
  let file = 0;
  while (file + HEADER_LENGTH <= firstBytes.length && view.getUint32(file, true) === FILE_SIGN) {
    const nameLength = view.getUint16(file + 26, true);
    const content = file + HEADER_LENGTH + nameLength + view.getUint16(file + 28, true);
    const name = textAt(file + HEADER_LENGTH, nameLength);
    if (name === "META-INF/container.xml") return true;
    const isMediaType =
      textAt(content, MEDIA_TYPE.length) === MEDIA_TYPE ||
      view.getUint32(file + 14, true) === MEDIA_TYPE_CHECKSUM;
    if (name === "mimetype" && isMediaType) return true;
    const packedSize = view.getUint32(file + 18, true);
    const isSizeBehind = packedSize === 0 && (view.getUint16(file + 6, true) & SIZE_BEHIND) !== 0;
    file = isSizeBehind ? findNextFile(view, content) : content + packedSize;
  }
  return false;
}

/**
 * Finds the file behind one whose size is not known yet. Between the two stand its checksum and its two sizes, 12 bytes,
 * and in front of them often a sign of 4 more.
 *
 * @param content - Where the content of the first one begins. A sign inside it, as in a ZIP in this ZIP, is passed over,
 * because the size in front of that sign does not fit.
 * @returns Where the next file begins, or the end when none does.
 */
function findNextFile(view: DataView, content: number): number {
  for (let place = content + 12; place + 4 <= view.byteLength; place += 1) {
    if (view.getUint32(place, true) !== FILE_SIGN) continue;
    const behind = place - content - view.getUint32(place - 8, true);
    if (behind === 12 || behind === 16) return place;
  }
  return view.byteLength;
}
