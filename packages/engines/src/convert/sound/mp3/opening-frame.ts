// The first frame of an MP3 holds no sound: it says how many frames follow, where each hundredth of them begins, and how much silence the
// encoder has put before and behind the sound. Written after the "Xing" and "LAME" tags, as ffmpeg reads and writes them.
import { type Bytes, charactersOf } from "@app/core/contracts";
import { type Frame, makeSilentFrame, readFrame } from "./frame.ts";

/** How many samples a player leaves out, so that what was one sound before is one again. */
export interface Trim {
  readonly start: number;
  readonly end: number;
}

/** Every decoder is late by so many samples, and leaves them out besides. */
export const DECODER_DELAY = 529;
/** In the tag, from its name on, when all four fields are there. */
const PLACE = { flags: 4, frames: 8, bytes: 12, table: 16, encoder: 120, end: 156 };
/** The number of frames, the number of bytes, the table and the quality: how many bytes each has, by the bits of the flags. */
const FIELDS = [4, 4, 100, 4];
const HAS_ALL = 15;
const TABLE_ENTRIES = 100;
/** Behind the name of the encoder. */
const TRIM_AT = 21;
const ENCODER = "LAME3.100";

/** Says whether a frame is such a one, and what it says of the silence. */
export function readOpening(
  bytes: Bytes,
  { soundAt }: Frame,
): { readonly trim: Trim | undefined } | undefined {
  const name = charactersOf(bytes.subarray(soundAt, soundAt + 4));
  if (name === "VBRI" || charactersOf(bytes.subarray(36, 40)) === "VBRI") {
    return { trim: undefined };
  }
  if (name !== "Xing" && name !== "Info") return undefined;
  const flags = bytes[soundAt + PLACE.frames - 1] ?? 0;
  const fields = FIELDS.reduce((sum, size, bit) => sum + ((flags >> bit) & 1) * size, 0);
  const encoder = bytes.subarray(soundAt + PLACE.frames + fields);
  if (!/^(?:LAME|Lav[cf])/.test(charactersOf(encoder.subarray(0, 4)))) return { trim: undefined };
  const [first = 0, both = 0, last = 0] = encoder.subarray(TRIM_AT, TRIM_AT + 3);
  return { trim: { start: (first << 4) | (both >> 4), end: ((both & 15) << 8) | last } };
}

/** What the new first frame has to say. */
interface Opening {
  /** The head of any frame that follows. */
  readonly head: Bytes;
  readonly frames: number;
  /** The size of all that follows. */
  readonly bytes: number;
  readonly trim: Trim | undefined;
  /** Returns how many bytes stand before a frame that follows. */
  readonly bytesBefore: (frame: number) => number;
}

/** Writes the first frame. */
export function writeOpening({ head, frames, bytes, trim, bytesBefore }: Opening): Bytes {
  const frame = makeSilentFrame(head, PLACE.end);
  const at = readFrame(frame, 0)?.soundAt ?? 0;
  const view = new DataView(frame.buffer);
  writeCharacters(frame, at, "Info");
  view.setUint32(at + PLACE.flags, HAS_ALL);
  view.setUint32(at + PLACE.frames, frames);
  const all = bytes + frame.length;
  view.setUint32(at + PLACE.bytes, all);
  for (let part = 0; part < TABLE_ENTRIES; part += 1) {
    const before = frame.length + bytesBefore(Math.floor((part * frames) / TABLE_ENTRIES));
    frame[at + PLACE.table + part] = Math.min(255, Math.floor((256 * before) / all));
  }
  if (trim !== undefined) {
    writeCharacters(frame, at + PLACE.encoder, ENCODER);
    const [start, end] = [trim.start, trim.end];
    const bytesOfTrim = [start >> 4, ((start & 15) << 4) | (end >> 8), end & 255];
    frame.set(bytesOfTrim, at + PLACE.encoder + TRIM_AT);
  }
  return frame;
}

function writeCharacters(bytes: Bytes, at: number, text: string): void {
  bytes.set(
    Array.from(text, (letter) => letter.charCodeAt(0)),
    at,
  );
}
