// Which kind of sound a file is, by its first bytes. The manifest uses it, so every reader loads it with the first screen: it
// is small on purpose, and imports nothing of the engine.
import type { Bytes } from "@app/core/contracts";

/** A kind of sound file. */
export interface SoundType {
  /** The format as the records name it, which is also the usual ending of such a file. */
  readonly format: string;
  /** What a browser needs to play it. */
  readonly mediaType: string;
}

/** Returns bytes as text, each as the character with its number. */
export function plainTextOf(bytes: Bytes): string {
  // In pieces, because a browser takes only so many arguments at once.
  let text = "";
  for (let at = 0; at < bytes.length; at += 1024) {
    text += String.fromCharCode(...bytes.subarray(at, at + 1024));
  }
  return text;
}

const MP3: SoundType = { format: "mp3", mediaType: "audio/mpeg" };

/**
 * A picture (AVIF, HEIC) and a locked Audible file begin with `ftyp` too, so only the names that hold sound are listed. A film
 * is among them: a talk or a concert can be listened to.
 */
const KINDS: readonly (readonly [RegExp, SoundType])[] = [
  [/^.{4}ftypM4B /s, { format: "m4b", mediaType: "audio/mp4" }],
  [
    /^.{4}ftyp(?:M4[AP] |mp4[12]|isom|iso[2-9]|F4A |MSNV|dash)/s,
    { format: "m4a", mediaType: "audio/mp4" },
  ],
  // With tags, whose version is a small number and no letter, or at once with the sound.
  [/^ID3[^ -\xff]/, MP3],
  [/^\xff[\xf2\xf3\xfa\xfb]/, MP3],
  [/^OggS.*OpusHead/s, { format: "opus", mediaType: "audio/ogg" }],
  [/^OggS/, { format: "ogg", mediaType: "audio/ogg" }],
  [/^fLaC/, { format: "flac", mediaType: "audio/flac" }],
  [/^RIFF.{4}WAVE/s, { format: "wav", mediaType: "audio/wav" }],
];

/** Returns what kind of sound a file is, or `undefined` when it is none. */
export function soundTypeOf(firstBytes: Bytes): SoundType | undefined {
  const beginning = plainTextOf(firstBytes.subarray(0, 128));
  return KINDS.find(([mark]) => mark.test(beginning))?.[1];
}
