// Which kind of picture some bytes are. What the file of a book says about it is often wrong, or is not said at all.
import type { Bytes } from "@app/core/contracts";

/** How the pictures begin that every browser draws, each byte as the character with its number. */
const BEGINNINGS: readonly (readonly [RegExp, string])[] = [
  [/^\xff\xd8\xff/, "image/jpeg"],
  [/^\x89PNG\r\n/, "image/png"],
  [/^GIF8[79]a/, "image/gif"],
  [/^RIFF.{4}WEBP/s, "image/webp"],
  [/^.{4}ftypavi[fs]/s, "image/avif"],
  [/^BM.{4}\0{4}/s, "image/bmp"],
  [
    /^(?:\xef\xbb\xbf)?\s*(?:<\?xml[^>]*>\s*)?(?:<!--.*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/s,
    "image/svg+xml",
  ],
];
/** So many bytes are looked at. Before a drawing there can stand a few lines of a program. */
const LOOKED_AT = 1024;

/** Returns the media type of a picture, or `undefined` when no browser is known to draw it. */
export function findPictureType(bytes: Bytes): string | undefined {
  const beginning = String.fromCharCode(...bytes.subarray(0, LOOKED_AT));
  return BEGINNINGS.find(([start]) => start.test(beginning))?.[1];
}
