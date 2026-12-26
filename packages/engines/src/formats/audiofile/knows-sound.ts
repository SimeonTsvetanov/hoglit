// Tells a recording by its first bytes: one sound file, our own bundle of several, or a ZIP of sound files. It stands in the
// manifest, like sound-types.ts.
import { type Bytes, charactersOf, firstNameInZip } from "@app/core/contracts";
import { soundTypeOf } from "./sound-types.ts";

/** What a bundle begins with (bundle.ts). */
export const BUNDLE_MARK = "HOGLIT-SOUNDS-1\n";

/** The endings of the sound files that are taken out of a ZIP. There the name has to do: nothing is unpacked for it. */
export const SOUND_ENDING = /\.(?:mp3|m4[ab]|mp4|ogg|oga|opus|flac|wav)$/i;

const ZIP_MARK = "PK\x03\x04";
/** Says whether the first file in a ZIP, folders aside, is a sound. An EPUB names one of its own two files there. */
function isZipOfSounds(beginning: string): boolean {
  const name = firstNameInZip(beginning);
  return SOUND_ENDING.test(name) && !/mimetype|META-INF\/container\.xml/.test(beginning);
}

/** Says whether a file is a recording, whatever its name. */
export function knowsSound(firstBytes: Bytes): boolean {
  if (soundTypeOf(firstBytes) !== undefined) return true;
  const beginning = charactersOf(firstBytes);
  return beginning.startsWith(BUNDLE_MARK) || isZipOfSounds(beginning);
}

/** Says whether a file is a ZIP, for one that {@link knowsSound} knows. */
export function isZip(firstBytes: Bytes): boolean {
  return charactersOf(firstBytes.subarray(0, 4)) === ZIP_MARK;
}
