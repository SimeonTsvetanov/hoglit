// Recordings whose every packet can be told from the others, so that a test sees where each of them went. Nothing in them can be heard:
// that a decoder gives the same sound was proven with real ones, see docs/adr/004-how-a-book-is-converted.md.
import type { Bytes, RecordingChapter } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { joinBytes } from "@app/engines/books";
import { fileOf } from "@app/engines/books/kit";
import { bytesBefore, makeSilentFrame, readFrame } from "../mp3/frame.ts";
import { writeId3 } from "../mp3/write-id3.ts";
import { mp4Packing } from "../mp4/packing.ts";
import type { Mp4Track } from "../mp4/read-mp4.ts";
import { asciiOf, uint16, uint32 } from "../numbers.ts";
import { fileOfPieces } from "../pieces.ts";
import type { AboutSound } from "../track.ts";

/** The heads of MPEG-1 with 44,100 samples a second in joint stereo, and of MPEG-2 with 22,050 in mono. */
const HEADS = { fast: [0xff, 0xfb, 0x90, 0x64], slow: [0xff, 0xf3, 0x40, 0xc4] };
/** Each frame says that so many bytes of its sound stand in those before it. */
export const BORROWED = 100;

/** What a made recording says about itself. */
export const aboutWith = (chapters: readonly RecordingChapter[]): AboutSound => ({
  title: "Горският път",
  album: "Горският път",
  authors: ["Иван Вазов"],
  cover: undefined,
  place: undefined,
  chapters,
});

/** Makes an MP3. The sound of its frame `n` is the number `n % 251`, again and again. */
export function makeMp3(
  frames: number,
  chapters: readonly RecordingChapter[] = [],
  kind: keyof typeof HEADS = "fast",
): Bytes {
  const head = Uint8Array.from(HEADS[kind]);
  const all = Array.from({ length: frames }, (_, number) => {
    const bytes = makeSilentFrame(head, 300);
    const frame = readFrame(bytes, 0);
    if (frame === undefined) throw new Error("The test makes no frame.");
    bytes.fill(number % 251, frame.soundAt);
    const borrowed = number === 0 ? 0 : BORROWED;
    bytes.set(frame.isMpeg1 ? [borrowed >> 1, (borrowed & 1) << 7] : [borrowed], frame.sideAt);
    return bytes;
  });
  const seconds = (frames * (kind === "fast" ? 1152 : 576)) / (kind === "fast" ? 44_100 : 22_050);
  return joinBytes([writeId3(aboutWith(chapters), new Map(), seconds), ...all]);
}

/** A frame in a file: how many bytes it borrows, and the bytes of its sound. */
export interface SeenFrame {
  readonly borrowed: number;
  readonly sound: Bytes;
}

/** Lists the frames of an MP3, the first one without sound among them. */
export function framesIn(bytes: Bytes): readonly SeenFrame[] {
  const seen: SeenFrame[] = [];
  let at = 0;
  while (readFrame(bytes, at) === undefined) at += 1;
  for (let frame = readFrame(bytes, at); frame; frame = readFrame(bytes, at)) {
    const sound = bytes.slice(at + frame.soundAt, at + frame.size);
    seen.push({ borrowed: bytesBefore(bytes, at, frame), sound });
    at += frame.size;
  }
  return seen;
}

/** So many samples are in a packet of AAC. */
const PACKET = 1024;

/** Makes an M4B. Its packet `n` has `20 + n % 7` bytes, all of the number `n % 251`. */
export async function makeM4b(
  packets: number,
  chapters: readonly RecordingChapter[] = [],
): Promise<Bytes> {
  const sizes = Uint32Array.from({ length: packets }, (_, number) => 20 + (number % 7));
  const sound = joinBytes(
    Array.from(sizes, (size, number) => new Uint8Array(size).fill(number % 251)),
  );
  const track: Mp4Track = {
    count: packets,
    rate: 44_100,
    table: { sizes, chunks: [{ first: 0, at: 0 }], runs: [{ count: packets, length: PACKET }] },
    kind: { key: "", early: 1 },
    entry: makeEntry(),
    silence: PACKET,
    base: 0,
    kept: [],
    packetAt: () => 0,
    secondsOf: () => 0,
  };
  const spans = [{ track, from: 0, to: packets }];
  const source = fileOf(sound);
  const file = fileOfPieces(source, await mp4Packing.write(source, spans, aboutWith(chapters)));
  return valueOf(await file.read(0, file.size));
}

/** What a decoder has to know of AAC with 44,100 samples a second in stereo. */
function makeEntry(): Bytes {
  const start = [5, 2, 0x12, 0x10];
  const config = [4, 13 + start.length, 0x40, 0x15, ...Array<number>(11).fill(0), ...start];
  const all = Uint8Array.of(3, 3 + config.length, 0, 0, 0, ...config);
  const esds = joinBytes([uint32(12 + all.length), asciiOf("esds"), uint32(0), all]);
  const sound = joinBytes([
    new Uint8Array(8),
    uint16(2),
    uint16(16),
    uint32(0),
    uint32(44_100 * 65_536),
  ]);
  const content = joinBytes([new Uint8Array(6), uint16(1), sound, esds]);
  return joinBytes([uint32(content.length + 8), asciiOf("mp4a"), content]);
}
