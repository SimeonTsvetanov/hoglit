// What the two ways to pack sound have in common: a recording is a row of short packets, and a chapter is a stretch of that row.
import type { BookFile, Picture, RecordingChapter } from "@app/core/contracts";
import type { Piece } from "./pieces.ts";

/** The sound of one file, as a row of packets. An MP3 calls them frames; each has about 26 milliseconds. */
export interface Track {
  readonly count: number;
  /** Returns the packet that is heard at a time. It is `count` at the end. */
  readonly packetAt: (seconds: number) => number;
  /** Returns how long the packets from the first to before the second number sound. */
  readonly secondsOf: (from: number, to: number) => number;
}

/** A stretch of the packets of one file. */
export interface Span<Of extends Track = Track> {
  readonly track: Of;
  readonly from: number;
  /** The packet behind the last one. */
  readonly to: number;
}

/** What a new file says about itself. */
export interface AboutSound {
  readonly title: string;
  /** The title of the book, which is another one than that of a chapter. */
  readonly album: string;
  readonly authors: readonly string[];
  readonly cover: Picture | undefined;
  /** Which of how many files it is. Missing for a whole book. */
  readonly place: { readonly number: number; readonly count: number } | undefined;
  /** The chapters in it. Fewer than two are none. */
  readonly chapters: readonly RecordingChapter[];
}

/** One sound in the file that is converted. */
export interface SoundPart {
  readonly from: number;
  readonly to: number;
}

/** A way to pack sound, with all that has to be known about it. */
export interface Packing<Of extends Track> {
  readonly name: "mp3" | "mp4";
  /** How the name of a file with one chapter ends. */
  readonly ending: string;
  /**
   * Says of which kind a sound is: its rate, its channels and whatever else a player learns once for a whole file. Sounds of one kind
   * can stand in one file. `undefined`: it cannot be cut.
   */
  readonly findKind: (file: BookFile, part: SoundPart) => Promise<string | undefined>;
  /** Finds all packets. `onRead` hears how many bytes were read. */
  readonly read: (file: BookFile, part: SoundPart, onRead: (bytes: number) => void) => Promise<Of>;
  /** Writes a file with the packets of the spans, one behind the other. Only the first one may begin in the middle of a track. */
  readonly write: (
    file: BookFile,
    spans: readonly Span<Of>[],
    about: AboutSound,
  ) => Promise<readonly Piece[]>;
}
