// Everything about MP3, as `make-sound.ts` asks for it.
import type { BookFile, Bytes } from "@app/core/contracts";
import { type Piece, sizeOfAll } from "../pieces.ts";
import type { AboutSound, Packing, Span } from "../track.ts";
import { cutInto } from "./cut-in.ts";
import { DECODER_DELAY, type Trim, writeOpening } from "./opening-frame.ts";
import { readKeptTexts } from "./read-id3.ts";
import { findFirstFrame, type Mp3Track, readMp3 } from "./read-mp3.ts";
import { writeId3 } from "./write-id3.ts";

/** Cuts and joins MP3 frames as they are. */
export const mp3Packing: Packing<Mp3Track> = {
  name: "mp3",
  ending: ".mp3",
  findKind: async (file, part) => {
    const frame = await findFirstFrame(file, part);
    return frame && `${String(frame.rate)} ${frame.isMono ? "mono" : "stereo"}`;
  },
  read: readMp3,
  write: writeMp3,
};

async function writeMp3(
  file: BookFile,
  spans: readonly Span<Mp3Track>[],
  about: AboutSound,
): Promise<readonly Piece[]> {
  const [first] = spans;
  if (first === undefined) return [];
  const { track } = first;
  const { carriers, early, start } = await openFirst(file, first);
  const stretches = spans.map((span, at) => framesOf(span, at === 0 ? early : 0));
  const sound = [...carriers, ...stretches];
  const opening = writeOpening({
    head: track.head,
    frames: carriers.length + early + spans.reduce((sum, { from, to }) => sum + to - from, 0),
    bytes: sizeOfAll(sound),
    trim: start === undefined ? undefined : { start, end: endOf(spans) },
    bytesBefore: (frame) => sizeOfAll(carriers) + bytesTo(spans, early, frame - carriers.length),
  });
  const seconds = spans.reduce((sum, span) => sum + span.track.secondsOf(span.from, span.to), 0);
  const tag = writeId3(about, await readKeptTexts(file, track.part), seconds);
  return [tag, opening, ...sound];
}

/** What stands before the first frame, and how many samples of it are left out again. */
interface Beginning {
  readonly carriers: readonly Bytes[];
  readonly early: number;
  readonly start: Trim["start"] | undefined;
}

async function openFirst(file: BookFile, { track, from }: Span<Mp3Track>): Promise<Beginning> {
  if (from === 0) return { carriers: [], early: 0, start: track.trim?.start };
  const { carrier, early } = await cutInto(file, track, from);
  const start = (1 + early) * track.kind.samples - DECODER_DELAY;
  return { carriers: [carrier], early, start };
}

/** Of the last file its own silence is left out at the end; behind a cut there is none. */
function endOf(spans: readonly Span<Mp3Track>[]): number {
  const last = spans.at(-1);
  const isWhole = last !== undefined && last.to === last.track.count;
  return (isWhole ? last.track.trim?.end : undefined) ?? DECODER_DELAY;
}

function framesOf({ track, from, to }: Span<Mp3Track>, early: number): Piece {
  return { from: track.starts[from - early] ?? track.end, to: track.starts[to] ?? track.end };
}

/** Returns how many bytes of the spans stand before a frame, counted from the first one that comes along. */
function bytesTo(spans: readonly Span<Mp3Track>[], early: number, frame: number): number {
  let [bytes, left] = [0, Math.max(0, frame)];
  for (const [at, span] of spans.entries()) {
    const { track, from, to } = span;
    const first = from - (at === 0 ? early : 0);
    const place = (index: number): number => track.starts[index] ?? track.end;
    if (left <= to - first) return bytes + place(first + left) - place(first);
    left -= to - first;
    bytes += place(to) - place(first);
  }
  return bytes;
}
