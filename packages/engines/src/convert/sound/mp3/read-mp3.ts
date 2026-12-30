// Finds every frame of an MP3. Nothing in the file lists them, so all of it is read once.
import type { BookFile, Bytes } from "@app/core/contracts";
import { readPart, UnreadableSound } from "../pieces.ts";
import type { SoundPart, Track } from "../track.ts";
import { type Frame, HEAD_BYTES, isSameKind, readFrame } from "./frame.ts";
import { DECODER_DELAY, readOpening, type Trim } from "./opening-frame.ts";

/** The frames of one file. */
export interface Mp3Track extends Track {
  /** Where each frame begins in the file. */
  readonly starts: readonly number[];
  /** Where the last one ends. */
  readonly end: number;
  /** The first four bytes of a frame, from which others of its kind are made. */
  readonly head: Bytes;
  readonly kind: Frame;
  readonly trim: Trim | undefined;
  /** The whole file, with its tags. */
  readonly part: SoundPart;
}

const WINDOW = 1_048_576;
const TAG_HEAD = 10;
/** Enough for a few frames of any size. */
const FIRST_LOOK = 8192;

/** Returns where the tags at the beginning end. A file that was tagged twice has two. */
export async function skipTags(file: BookFile, { from, to }: SoundPart): Promise<number> {
  let at = from;
  while (at + TAG_HEAD < to) {
    const [i, d, three, , , flags = 0, ...size] = await readPart(file, at, at + TAG_HEAD);
    if (i !== 0x49 || d !== 0x44 || three !== 0x33) break;
    const footer = flags & 0x10 ? TAG_HEAD : 0;
    at += TAG_HEAD + readSevenBits(size) + footer;
  }
  return at;
}

/** Reads a number of four bytes, each with seven bits: the way of ID3 to never look like the head of a frame. */
export const readSevenBits = (bytes: Iterable<number>): number =>
  Array.from(bytes).reduce((sum, byte) => sum * 128 + (byte & 127), 0);

/** What was found so far. */
interface Found {
  readonly starts: number[];
  kind: Frame | undefined;
  end: number;
  /** Whether the last frame ended where we stand. After a gap a head has to be proven by the one behind it. */
  isInStep: boolean;
}

/** Finds the first frame, or says that there is none that we know. */
export async function findFirstFrame(file: BookFile, part: SoundPart): Promise<Frame | undefined> {
  const from = await skipTags(file, part);
  const bytes = await readPart(file, from, Math.min(from + FIRST_LOOK, part.to));
  const found: Found = { starts: [], kind: undefined, end: from, isInStep: false };
  walk(bytes, { start: from, end: part.to }, found);
  return found.kind;
}

/** Finds all frames. */
export async function readMp3(
  file: BookFile,
  part: SoundPart,
  onRead: (bytes: number) => void,
): Promise<Mp3Track> {
  let at = await skipTags(file, part);
  const found: Found = { starts: [], kind: undefined, end: at, isInStep: false };
  while (at + HEAD_BYTES <= part.to) {
    const bytes = await readPart(file, at, Math.min(at + WINDOW, part.to));
    const next = at + walk(bytes, { start: at, end: part.to }, found);
    if (next <= at) break;
    onRead(Math.min(next, part.to) - at);
    at = next;
  }
  const { starts, kind, end } = found;
  const [first] = starts;
  if (kind === undefined || first === undefined) throw new UnreadableSound(NO_FRAMES);
  const opening = await readPart(file, first, starts[1] ?? end);
  const head = opening.slice(0, HEAD_BYTES);
  const said = readOpening(opening, kind);
  if (said !== undefined) starts.shift();
  return {
    ...timesOf(starts.length, kind, said?.trim),
    starts,
    end,
    head,
    kind,
    trim: said?.trim,
    part,
  };
}

const NO_FRAMES = {
  code: "READER_FILE_DAMAGED",
  cause: "There is no frame of an MP3 in it.",
} as const;

function timesOf(count: number, { rate, samples }: Frame, trim: Trim | undefined): Track {
  // A player leaves these out, so what is heard at a time stands a little later in the file.
  const before = trim === undefined ? 0 : trim.start + DECODER_DELAY;
  return {
    count,
    packetAt: (seconds) =>
      seconds <= 0 ? 0 : Math.min(count, Math.round((seconds * rate + before) / samples)),
    secondsOf: (from, to) => ((to - from) * samples) / rate,
  };
}

/** Where the window lies that is looked through, and where the sound ends. */
interface Window {
  readonly start: number;
  readonly end: number;
}

/** Goes from frame to frame through a window, and returns how far it came. That can be behind the window. */
function walk(bytes: Bytes, { start, end }: Window, found: Found): number {
  let at = 0;
  while (at + HEAD_BYTES <= bytes.length) {
    const frame = readFrame(bytes, at);
    if (frame === undefined || (found.kind && !isSameKind(frame, found.kind))) {
      found.isInStep = false;
      at += 1;
      continue;
    }
    const next = at + frame.size;
    if (start + next > end) return end - start; // cut off in the middle
    if (!found.isInStep) {
      const isNextHere = next + HEAD_BYTES <= bytes.length;
      // Looked at again from the beginning of the next window, where there is room for both.
      if (!isNextHere && at > 0 && start + next + HEAD_BYTES <= end) return at;
      const follower = isNextHere ? readFrame(bytes, next) : frame;
      if (follower === undefined || !isSameKind(frame, follower)) {
        at += 1;
        continue;
      }
    }
    found.kind ??= frame;
    found.starts.push(start + at);
    found.end = start + next;
    found.isInStep = true;
    at = next;
  }
  return at;
}
