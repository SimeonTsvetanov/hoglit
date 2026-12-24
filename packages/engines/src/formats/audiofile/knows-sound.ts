// Tells a recording by its first bytes: one sound file, our own bundle of several, or a ZIP of sound files. It stands in the
// manifest, like sound-types.ts.
import type { Bytes } from "@app/core/contracts";
import { plainTextOf, soundTypeOf } from "./sound-types.ts";

/** What a bundle begins with (bundle.ts). */
export const BUNDLE_MARK = "HOGLIT-SOUNDS-1\n";

/** The endings of the sound files that are taken out of a ZIP. There the name has to do: nothing is unpacked for it. */
export const SOUND_ENDING = /\.(?:mp3|m4[ab]|mp4|ogg|oga|opus|flac|wav)$/i;

const ZIP_MARK = "PK\x03\x04";
/** The length of what stands before the name of a file in a ZIP. */
const ZIP_HEADER = 30;

/** Says whether the first file in a ZIP, folders aside, is a sound. An EPUB names one of its own two files there. */
function isZipOfSounds(beginning: string): boolean {
  let at = 0;
  while (beginning.startsWith(ZIP_MARK, at)) {
    const lengthAt = (place: number): number =>
      beginning.charCodeAt(at + place) + 256 * beginning.charCodeAt(at + place + 1);
    const name = beginning.slice(at + ZIP_HEADER, at + ZIP_HEADER + lengthAt(26));
    if (!name.endsWith("/")) {
      return SOUND_ENDING.test(name) && !/mimetype|META-INF\/container\.xml/.test(beginning);
    }
    // A folder has no bytes of its own, so the next file begins right behind its name.
    at += ZIP_HEADER + lengthAt(26) + lengthAt(28);
  }
  return false;
}

/** Says whether a file is a recording, whatever its name. */
export function knowsSound(firstBytes: Bytes): boolean {
  if (soundTypeOf(firstBytes) !== undefined) return true;
  const beginning = plainTextOf(firstBytes);
  return beginning.startsWith(BUNDLE_MARK) || isZipOfSounds(beginning);
}

/** Says whether a file is a ZIP, for one that {@link knowsSound} knows. */
export function isZip(firstBytes: Bytes): boolean {
  return plainTextOf(firstBytes.subarray(0, 4)) === ZIP_MARK;
}
