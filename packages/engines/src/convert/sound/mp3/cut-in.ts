// What has to stand before a frame in the middle of an MP3 so that it sounds as before, to the last bit. Two things of a frame lie in those before it:
// a part of its bytes, and the half of the wave that it fades out of. So a silent frame brings the bytes along, and one or two frames
// from before are played and left out again. Proven against a decoder: docs/adr/004-how-a-book-is-converted.md.
import type { BookFile, Bytes } from "@app/core/contracts";
import { readPart } from "../pieces.ts";
import { bytesBefore, makeSilentFrame, readFrame } from "./frame.ts";
import type { Mp3Track } from "./read-mp3.ts";

/** What stands before the first frame that shall be heard. */
export interface CutIn {
  /** The silent frame that brings the bytes. */
  readonly carrier: Bytes;
  /** So many frames before the cut come along. */
  readonly early: number;
}

/** So many frames at most can hold bytes of a later one: 511 bytes, and the smallest frame has room for about 13. */
const LOOK_BACK = 40;

/** Prepares the cut before the frame `at`. */
export async function cutInto(file: BookFile, track: Mp3Track, at: number): Promise<CutIn> {
  const { starts, end, kind } = track;
  // The frames of MPEG-2 are half as long, so the wave of one reaches over two.
  const early = Math.min(at, kind.isMpeg1 ? 1 : 2);
  const first = at - early;
  const from = Math.max(0, first - LOOK_BACK);
  const base = starts[from] ?? 0;
  const bytes = await readPart(file, base, starts[first + 1] ?? end);
  const place = (starts[first] ?? 0) - base;
  const frame = readFrame(bytes, place);
  const wanted = frame === undefined ? 0 : bytesBefore(bytes, place, frame);
  const before = soundOf(
    bytes,
    starts.slice(from, first).map((start) => start - base),
  );
  // Of the very frame it stands before: programs take a first frame with another head than the second for rubbish.
  const carrier = makeSilentFrame(bytes.subarray(place), wanted);
  const brought = before.slice(Math.max(0, before.length - wanted));
  carrier.set(brought, carrier.length - brought.length);
  return { carrier, early };
}

/** Returns the bytes of the sound of some frames, one behind the other, without their heads. */
function soundOf(bytes: Bytes, places: readonly number[]): readonly number[] {
  return places.flatMap((place) => {
    const frame = readFrame(bytes, place);
    return frame ? [...bytes.subarray(place + frame.soundAt, place + frame.size)] : [];
  });
}
